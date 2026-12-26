import {
  CERT_TYPE_LABEL,
  DOC_LABEL,
  LEVEL_LABEL,
  PERSON_CERT_LABEL,
  RANK_LABEL,
} from "./constants";
import { applyFixToState } from "./fixes";
import {
  DEMO_NOW_ISO,
  addDays,
  addYears,
  daysBetween,
  daysFromNow,
  fmtDate,
  fmtTY,
  isStillValid,
  norm,
} from "./format";
import type {
  Advisory,
  BidPilotState,
  Certificate,
  EvidenceRef,
  FixAction,
  Gap,
  Partner,
  Personnel,
  Project,
  Recommendation,
  Requirement,
  RequirementResult,
  Rule,
  Status,
  Tender,
  TenderAnalysis,
  Verdict,
} from "./types";

/* ------------------------------------------------------------------ */
/* Shared types                                                       */
/* ------------------------------------------------------------------ */

interface Owned<T> {
  item: T;
  owner: string;
  partner?: string;
}

interface Resources {
  companyName: string;
  projects: Owned<Project>[];
  certificates: Owned<Certificate>[];
  personnel: Owned<Personnel>[];
  partners: Partner[];
}

interface RawEvaluation {
  status: Status;
  confidence: number;
  evidence: string;
  explanation: string;
  refs: EvidenceRef[];
  gapTitle?: string;
  gapCause?: string;
  scoreEstimate?: { value: number; max: number };
}

const LEVEL_WEIGHT: Record<string, number> = {
  loai_truc_tiep: 3,
  bat_buoc: 2,
  cham_diem: 1,
};

const SEVERITY_ORDER: Record<Gap["severity"], number> = {
  nghiem_trong: 0,
  cao: 1,
  trung_binh: 2,
};

const EFFORT_ORDER: Record<Recommendation["effort"], number> = {
  Thấp: 0,
  "Trung bình": 1,
  Cao: 2,
};

function ownerPrefix(owner: string, companyName: string): string {
  return owner === companyName ? "" : `Thành viên liên danh ${owner}: `;
}

function dueDateFor(tender: Tender): string {
  return addDays(tender.deadline, -3).toISOString();
}

/* ------------------------------------------------------------------ */
/* Resource collection (company + joint-venture partners)             */
/* ------------------------------------------------------------------ */

function collectResources(tender: Tender, state: BidPilotState): Resources {
  const { company } = state;
  const jvs = state.jointVentures.filter((j) => j.tenderId === tender.id);
  const partners = jvs
    .map((j) => company.partners.find((p) => p.id === j.partnerId))
    .filter((p): p is Partner => Boolean(p));

  const projects: Owned<Project>[] = company.projects.map((item) => ({
    item,
    owner: company.name,
  }));
  const certificates: Owned<Certificate>[] = company.certificates.map((item) => ({
    item,
    owner: company.name,
  }));
  const personnel: Owned<Personnel>[] = company.personnel.map((item) => ({
    item,
    owner: company.name,
  }));

  for (const partner of partners) {
    projects.push(
      ...partner.projects.map((item) => ({ item, owner: partner.name, partner: partner.name })),
    );
    certificates.push(
      ...partner.certificates.map((item) => ({
        item,
        owner: partner.name,
        partner: partner.name,
      })),
    );
    personnel.push(
      ...partner.personnel.map((item) => ({
        item,
        owner: partner.name,
        partner: partner.name,
      })),
    );
  }

  return { companyName: company.name, projects, certificates, personnel, partners };
}

/* ------------------------------------------------------------------ */
/* Rule evaluation                                                    */
/* ------------------------------------------------------------------ */

function evalProject(
  rule: Extract<Rule, { kind: "project" }>,
  tender: Tender,
  res: Resources,
): RawEvaluation {
  const deadlineYear = new Date(tender.deadline).getFullYear();
  const inSector = res.projects.filter((p) => !rule.sector || p.item.sector === rule.sector);
  const inWindow = inSector.filter(
    (p) => deadlineYear - (p.item.endYear ?? p.item.startYear) <= rule.withinYears,
  );
  const passing = inWindow.filter((p) => p.item.value >= rule.minValue);

  const sectorText = rule.sector ? `công trình ${rule.sector.toLowerCase()}` : "công trình";

  if (passing.length >= rule.minCount) {
    const lines = passing
      .slice(0, 2)
      .map((p) => {
        const item = p.item;
        const years = item.endYear ? `${item.startYear}–${item.endYear}` : `${item.startYear}–nay`;
        const doc = item.documents[0] ? `; ${item.documents[0]}` : "";
        return `${ownerPrefix(p.owner, res.companyName)}“${item.name}” – ${fmtTY(item.value)}, ${years}, vai trò ${item.role}${doc}`;
      })
      .join(" | ");
    return {
      status: "dat",
      confidence: 0.94,
      evidence: lines,
      explanation: `${passing.length} hợp đồng tương tự đạt ngưỡng ≥ ${fmtTY(rule.minValue)} trong ${rule.withinYears} năm gần nhất (yêu cầu tối thiểu ${rule.minCount}).`,
      refs: passing.slice(0, 2).map((p) => ({
        kind: "project",
        label: p.item.name,
        detail: `${fmtTY(p.item.value)} · ${p.item.startYear}${p.item.endYear ? `–${p.item.endYear}` : "–nay"} · ${p.item.role}${p.item.grade ? ` · ${p.item.grade}` : ""}`,
        partner: p.partner,
      })),
    };
  }

  const best = [...inWindow].sort((a, b) => b.item.value - a.item.value)[0];
  const shortfall = best ? rule.minValue - best.item.value : null;
  const missing = rule.minCount - passing.length;

  let evidence: string;
  if (passing.length > 0 && best) {
    evidence = `Chỉ có ${passing.length}/${rule.minCount} hợp đồng đạt ngưỡng: ${passing
      .map((p) => `“${p.item.name}” – ${fmtTY(p.item.value)}`)
      .join("; ")}.`;
  } else if (best && shortfall !== null) {
    evidence = `Hợp đồng gần ngưỡng nhất: ${ownerPrefix(best.owner, res.companyName)}“${best.item.name}” – ${fmtTY(best.item.value)} (${best.item.startYear}${best.item.endYear ? `–${best.item.endYear}` : "–nay"}), thiếu ${fmtTY(shortfall)} so với ngưỡng ${fmtTY(rule.minValue)}.`;
  } else {
    evidence = `Không có hợp đồng ${sectorText} nào trong ${rule.withinYears} năm gần nhất.`;
  }

  return {
    status: "khong_dat",
    confidence: 0.9,
    evidence,
    explanation: `Yêu cầu tối thiểu ${rule.minCount} hợp đồng ${sectorText} giá trị ≥ ${fmtTY(rule.minValue)} trong ${rule.withinYears} năm gần nhất; hồ sơ hiện đáp ứng ${passing.length}/${rule.minCount}.`,
    gapTitle:
      passing.length === 0
        ? `Thiếu hợp đồng tương tự ${rule.sector ? rule.sector.toLowerCase() : ""} ≥ ${fmtTY(rule.minValue)}`
        : `Thiếu ${missing} hợp đồng tương tự ≥ ${fmtTY(rule.minValue)}`,
    refs: best
      ? [
          {
            kind: "project",
            label: best.item.name,
            detail: `${fmtTY(best.item.value)} · ${best.item.startYear}${best.item.endYear ? `–${best.item.endYear}` : "–nay"} · ${best.item.role}`,
            partner: best.partner,
          },
        ]
      : [],
  };
}

function evalCertificate(
  rule: Extract<Rule, { kind: "certificate" }>,
  tender: Tender,
  res: Resources,
): RawEvaluation {
  const typed = res.certificates.filter(
    (c) =>
      c.item.type === rule.certType &&
      (rule.minRank === undefined || (c.item.rank ?? 9) <= rule.minRank),
  );
  const valid = typed.filter((c) => isStillValid(c.item.expiryDate, tender.deadline));

  if (valid.length > 0) {
    const c = valid[0].item;
    const rank = c.rank ? RANK_LABEL[c.rank] : "";
    const remaining = daysBetween(tender.deadline, c.expiryDate);
    return {
      status: "dat",
      confidence: 0.96,
      evidence: `${ownerPrefix(valid[0].owner, res.companyName)}${c.name}${rank ? ` – ${rank}` : ""}, số ${c.number}, hiệu lực đến ${fmtDate(c.expiryDate)} (còn ${remaining} ngày sau ngày đóng thầu).`,
      explanation: `Chứng chỉ phù hợp về loại công trình${rank ? " và hạng" : ""}, còn hiệu lực tại thời điểm đóng thầu ${fmtDate(tender.deadline)}.`,
      refs: [
        {
          kind: "certificate",
          label: c.name,
          detail: `${rank ? `${rank} · ` : ""}Số ${c.number} · Hiệu lực đến ${fmtDate(c.expiryDate)}`,
          partner: valid[0].partner,
        },
      ],
    };
  }

  if (typed.length > 0) {
    const expired = [...typed].sort((a, b) =>
      a.item.expiryDate.localeCompare(b.item.expiryDate),
    )[0];
    const c = expired.item;
    const rank = c.rank ? RANK_LABEL[c.rank] : "";
    const daysBeforeDeadline = daysBetween(c.expiryDate, tender.deadline);
    return {
      status: "khong_dat",
      confidence: 0.93,
      evidence: `${ownerPrefix(expired.owner, res.companyName)}${c.name}${rank ? ` – ${rank}` : ""}, số ${c.number}, hết hạn ngày ${fmtDate(c.expiryDate)} – trước ngày đóng thầu ${fmtDate(tender.deadline)} đúng ${daysBeforeDeadline} ngày.`,
      explanation:
        "Yêu cầu “còn hiệu lực tại thời điểm đóng thầu” không được đáp ứng. Cần hoàn tất gia hạn trước ngày hết hạn, hoặc liên danh với đơn vị có chứng chỉ còn hiệu lực đến sau ngày đóng thầu.",
      gapTitle: `${rule.shortLabel} hết hạn trước ngày đóng thầu`,
      refs: [
        {
          kind: "certificate",
          label: c.name,
          detail: `${rank ? `${rank} · ` : ""}Số ${c.number} · Hết hạn ${fmtDate(c.expiryDate)}`,
          partner: expired.partner,
        },
      ],
    };
  }

  const existing = res.certificates
    .filter((c) => c.owner === res.companyName && !c.partner)
    .map(
      (c) =>
        `${CERT_TYPE_LABEL[c.item.type]}${c.item.rank ? ` ${RANK_LABEL[c.item.rank]}` : ""} (hết hạn ${fmtDate(c.item.expiryDate)})`,
    );

  return {
    status: "khong_dat",
    confidence: 0.9,
    evidence: `Không tìm thấy trong hồ sơ năng lực: ${rule.label}. Hiện có: ${existing.join("; ") || "chưa có chứng chỉ nào"}.`,
    explanation:
      "Chứng chỉ năng lực theo đúng loại công trình là điều kiện tiên quyết; hồ sơ chưa có chứng chỉ phù hợp nên chưa thể tham gia.",
    gapTitle: `Chưa có ${rule.shortLabel.toLowerCase()}`,
    refs: [],
  };
}

function findPersonnelMatches(
  rule: Extract<Rule, { kind: "personnel" }>,
  res: Resources,
): { byRole: Owned<Personnel>[]; qualified: Owned<Personnel>[] } {
  const role = norm(rule.role);
  const byRole = res.personnel.filter((p) => norm(p.item.role).includes(role));
  const qualified = byRole.filter(
    (p) => p.item.yearsExperience >= (rule.minYears ?? 0),
  );
  return { byRole, qualified };
}

function personCertStatus(
  person: Personnel,
  requiredCert: NonNullable<Extract<Rule, { kind: "personnel" }>["requiredCert"]>,
  deadline: string,
): "valid" | "expired" | "unverified" | "missing" {
  const cert = person.certificate;
  if (!cert || cert.type !== requiredCert) return "missing";
  if (!cert.verified) return "unverified";
  if (!isStillValid(cert.expiryDate, deadline)) return "expired";
  return "valid";
}

function evalPersonnel(
  rule: Extract<Rule, { kind: "personnel" }>,
  tender: Tender,
  res: Resources,
): RawEvaluation {
  const { byRole, qualified } = findPersonnelMatches(rule, res);
  const yearsText = rule.minYears ? ` ≥ ${rule.minYears} năm` : "";

  if (qualified.length < rule.minCount) {
    const names = qualified
      .map((p) => `${ownerPrefix(p.owner, res.companyName)}${p.item.name} (${p.item.yearsExperience} năm)`)
      .join("; ");
    const under = byRole.filter((p) => p.item.yearsExperience < (rule.minYears ?? 0));
    const evidence =
      qualified.length === 0 && under.length > 0
        ? `Có nhân sự đảm nhiệm vai trò ${rule.role} nhưng chưa đủ kinh nghiệm: ${under
            .map((p) => `${p.item.name} – ${p.item.yearsExperience} năm (yêu cầu ${rule.minYears} năm)`)
            .join("; ")}.`
        : qualified.length === 0
          ? `Không có nhân sự nào đảm nhiệm vị trí ${rule.role} trong hồ sơ năng lực.`
          : `Mới có ${qualified.length}/${rule.minCount} nhân sự đạt yêu cầu: ${names}.`;
    const missing = rule.minCount - qualified.length;
    return {
      status: "khong_dat",
      confidence: 0.92,
      evidence,
      explanation: `Yêu cầu tối thiểu ${rule.minCount} nhân sự ${rule.role}${yearsText}${rule.requiredCert ? ", có chứng chỉ hành nghề" : ""}; hồ sơ hiện đáp ứng ${qualified.length}/${rule.minCount}.`,
      gapTitle:
        qualified.length === 0
          ? `Thiếu nhân sự chủ chốt: ${rule.role}`
          : `Thiếu ${missing} nhân sự ${rule.role}${yearsText}`,
      refs: qualified.map((p) => ({
        kind: "personnel",
        label: p.item.name,
        detail: `${p.item.role} · ${p.item.yearsExperience} năm kinh nghiệm`,
        partner: p.partner,
      })),
    };
  }

  const shortlist = qualified.slice(0, rule.minCount);

  if (!rule.requiredCert) {
    return {
      status: "dat",
      confidence: 0.93,
      evidence: shortlist
        .map(
          (p) =>
            `${ownerPrefix(p.owner, res.companyName)}${p.item.name} – ${p.item.role}, ${p.item.yearsExperience} năm kinh nghiệm.`,
        )
        .join(" | "),
      explanation: `Bố trí đủ ${shortlist.length} nhân sự ${rule.role} với kinh nghiệm${yearsText || " theo yêu cầu"}.`,
      refs: shortlist.map((p) => ({
        kind: "personnel",
        label: p.item.name,
        detail: `${p.item.role} · ${p.item.yearsExperience} năm kinh nghiệm`,
        partner: p.partner,
      })),
    };
  }

  const certOrder = { valid: 0, unverified: 1, missing: 2, expired: 3 } as const;
  const states = qualified
    .map((p) => ({
      ...p,
      certStatus: personCertStatus(p.item, rule.requiredCert!, tender.deadline),
    }))
    .sort((a, b) => certOrder[a.certStatus] - certOrder[b.certStatus])
    .slice(0, rule.minCount);
  const validOnes = states.filter((s) => s.certStatus === "valid");

  if (validOnes.length >= rule.minCount) {
    return {
      status: "dat",
      confidence: 0.93,
      evidence: validOnes
        .map(
          (p) =>
            `${ownerPrefix(p.owner, res.companyName)}${p.item.name} – ${p.item.role}, ${p.item.yearsExperience} năm kinh nghiệm; ${p.item.certificate?.name ?? ""}, hiệu lực đến ${fmtDate(p.item.certificate?.expiryDate ?? "")}.`,
        )
        .join(" | "),
      explanation: `Nhân sự đáp ứng về vai trò, kinh nghiệm và có chứng chỉ hành nghề còn hiệu lực tại thời điểm đóng thầu.`,
      refs: validOnes.map((p) => ({
        kind: "personnel",
        label: p.item.name,
        detail: `${p.item.role} · ${p.item.yearsExperience} năm · ${p.item.certificate?.name ?? ""} (hiệu lực đến ${fmtDate(p.item.certificate?.expiryDate ?? "")})`,
        partner: p.partner,
      })),
    };
  }

  const first = states[0];
  const certLabel = rule.certLabel ?? PERSON_CERT_LABEL[rule.requiredCert];
  const personLine = `${ownerPrefix(first.owner, res.companyName)}${first.item.name} – ${first.item.role}, ${first.item.yearsExperience} năm kinh nghiệm`;

  if (first.certStatus === "expired" && first.item.certificate) {
    return {
      status: "khong_dat",
      confidence: 0.9,
      evidence: `${personLine}; ${first.item.certificate.name} hết hạn ngày ${fmtDate(first.item.certificate.expiryDate ?? "")}, trước ngày đóng thầu.`,
      explanation:
        "Nhân sự đúng vai trò và kinh nghiệm nhưng chứng chỉ hành nghề đã hết hạn tại thời điểm đóng thầu. Cần gia hạn chứng chỉ hoặc bổ sung nhân sự khác.",
      gapTitle: `Chứng chỉ hành nghề của ${first.item.name} hết hạn trước ngày đóng thầu`,
      refs: [
        {
          kind: "personnel",
          label: first.item.name,
          detail: `${first.item.role} · ${first.item.yearsExperience} năm · ${first.item.certificate.name}`,
        },
      ],
    };
  }

  return {
    status: "chua_chac",
    confidence: 0.72,
    evidence: `${personLine}; ${first.certStatus === "unverified" ? "chứng chỉ hành nghề đã nộp nhưng chưa được xác minh" : "không tìm thấy chứng chỉ hành nghề trong hồ sơ"}.`,
    explanation: `Nhân sự đáp ứng về vai trò và kinh nghiệm (${first.item.yearsExperience} năm ≥ ${rule.minYears ?? 0} năm), nhưng hồ sơ chưa có bằng chứng chứng chỉ hành nghề còn hiệu lực nên chưa thể kết luận Đạt. Cần xác minh và bổ sung bản scan chứng chỉ (${certLabel}).`,
    gapTitle: `Thiếu bằng chứng chứng chỉ hành nghề của ${first.item.name}`,
    refs: [
      {
        kind: "personnel",
        label: first.item.name,
        detail: `${first.item.role} · ${first.item.yearsExperience} năm kinh nghiệm · chưa có chứng chỉ hành nghề trong hồ sơ`,
        partner: first.partner,
      },
    ],
  };
}

function evalFinancial(
  rule: Extract<Rule, { kind: "financial" }>,
  state: BidPilotState,
): RawEvaluation {
  const fins = [...state.company.financials].sort((a, b) => a.year - b.year);
  let value = 0;
  let evidence = "";
  const label = rule.label;

  if (rule.metric === "revenue_year") {
    const target =
      fins.find((f) => f.year === rule.year) ?? fins[fins.length - 1];
    value = target.revenue;
    evidence = `Doanh thu thuần ${target.year}: ${fmtTY(value)} (Báo cáo tài chính ${target.year} đã kiểm toán).`;
  } else if (rule.metric === "revenue_avg") {
    const years = rule.years ?? 3;
    const slice = fins.slice(-years);
    value = slice.reduce((sum, f) => sum + f.revenue, 0) / Math.max(slice.length, 1);
    evidence = `Doanh thu thuần bình quân ${slice[0].year}–${slice[slice.length - 1].year}: ${fmtTY(value)} (${slice.map((f) => fmtTY(f.revenue)).join(" / ")}).`;
  } else if (rule.metric === "quick_ratio") {
    const last = fins[fins.length - 1];
    value = last.quickRatio;
    evidence = `Hệ số khả năng thanh toán nhanh năm ${last.year}: ${value.toFixed(2)}.`;
  } else {
    const last = fins[fins.length - 1];
    value = last.equity;
    evidence = `Vốn chủ sở hữu năm ${last.year}: ${fmtTY(value)}.`;
  }

  if (value >= rule.minValue) {
    return {
      status: "dat",
      confidence: 0.95,
      evidence,
      explanation: `${label} đạt ngưỡng tối thiểu ${fmtTY(rule.minValue)}.`,
      refs: [
        { kind: "financial", label: `Báo cáo tài chính ${fins[fins.length - 1].year}`, detail: evidence },
      ],
    };
  }

  return {
    status: "khong_dat",
    confidence: 0.93,
    evidence,
    explanation: `${label} hiện ở mức ${fmtTY(value)}, dưới ngưỡng yêu cầu ${fmtTY(rule.minValue)}.`,
    gapTitle: `Không đạt yêu cầu tài chính: ${label.toLowerCase()}`,
    refs: [
      { kind: "financial", label: `Báo cáo tài chính ${fins[fins.length - 1].year}`, detail: evidence },
    ],
  };
}

function evalDocument(
  rule: Extract<Rule, { kind: "document" }>,
  tender: Tender,
  state: BidPilotState,
): RawEvaluation {
  const cl = tender.checklist?.[rule.docKey];
  const doc = state.company.documents.find((d) => d.key === rule.docKey);
  const status = cl ? cl.status : doc?.status ?? "missing";
  const label = DOC_LABEL[rule.docKey] ?? rule.label;

  if (status === "ready" || status === "valid") {
    return {
      status: "dat",
      confidence: 0.94,
      evidence: cl
        ? `${cl.note}${cl.evidence ? ` ${cl.evidence}` : ""}`
        : `${doc?.name ?? label}${doc?.number ? ` – số ${doc.number}` : ""}. ${doc?.note ?? ""}`,
      explanation: `Hồ sơ đã có ${label.toLowerCase()} hợp lệ theo yêu cầu của HSMT.`,
      refs: doc
        ? [{ kind: "document", label: doc.name, detail: `${doc.number ? `Số ${doc.number} · ` : ""}${doc.note}` }]
        : [],
    };
  }

  if (status === "expired") {
    return {
      status: "khong_dat",
      confidence: 0.9,
      evidence: cl?.note ?? doc?.note ?? `${label} đã hết hạn.`,
      explanation: `${label} đã hết hạn tại thời điểm đóng thầu, cần gia hạn hoặc phát hành lại trước hạn nộp.`,
      gapTitle: `${label} đã hết hạn`,
      refs: doc
        ? [{ kind: "document", label: doc.name, detail: `${doc.number ? `Số ${doc.number} · ` : ""}${doc.note}` }]
        : [],
    };
  }

  const evidence = cl
    ? `${cl.note}${cl.evidence ? ` ${cl.evidence}` : ""}`
    : doc
      ? `${doc.name}${doc.number ? ` – số ${doc.number}` : ""}. ${doc.note}`
      : `Chưa có ${label.toLowerCase()} trong danh mục hồ sơ của doanh nghiệp.`;

  return {
    status: "chua_chac",
    confidence: 0.78,
    evidence,
    explanation:
      status === "pending"
        ? `Thủ tục phát hành ${label.toLowerCase()} chưa hoàn tất. Có thể hoàn thành trong 2–3 ngày làm việc và cần được xác nhận trước khi chốt hồ sơ.`
        : `Chưa có bản ${label.toLowerCase()} trong hồ sơ nên AI chưa thể xác nhận. Cần bổ sung và xác nhận.`,
    gapTitle:
      rule.docKey === "bid_bond"
        ? status === "pending"
          ? "Chưa phát hành thư bảo lãnh bảo đảm dự thầu"
          : "Thiếu bảo đảm dự thầu"
        : `Chưa có ${label.toLowerCase()}`,
    refs: doc
      ? [{ kind: "document", label: doc.name, detail: `${doc.number ? `Số ${doc.number} · ` : ""}${doc.note}` }]
      : [],
  };
}

function evalRule(req: Requirement, tender: Tender, state: BidPilotState): RawEvaluation {
  const rule = req.rule;
  const res = collectResources(tender, state);
  switch (rule.kind) {
    case "project":
      return evalProject(rule, tender, res);
    case "certificate":
      return evalCertificate(rule, tender, res);
    case "personnel":
      return evalPersonnel(rule, tender, res);
    case "financial":
      return evalFinancial(rule, state);
    case "document":
      return evalDocument(rule, tender, state);
    case "scoring": {
      const status: Status = rule.status ?? "dat";
      return {
        status,
        confidence: 0.82,
        evidence: rule.note,
        explanation:
          status === "chua_chac"
            ? "Tiêu chí chấm điểm chưa đủ thông tin để AI tự đánh giá; không ảnh hưởng phán quyết đủ điều kiện."
            : "Tiêu chí chấm điểm – AI ước tính điểm tự đánh giá, không ảnh hưởng phán quyết đủ điều kiện.",
        scoreEstimate: { value: rule.estimate, max: rule.maxPoints },
        refs: [],
      };
    }
    case "manual":
      return {
        status: rule.status,
        confidence: 0.6,
        evidence: rule.evidence,
        explanation: rule.explanation,
        gapTitle:
          rule.status === "chua_chac"
            ? `Chưa xác minh được nội dung trang ${req.page}`
            : undefined,
        refs: [],
      };
    default:
      return {
        status: "chua_chac",
        confidence: 0.5,
        evidence: "Chưa đủ dữ liệu để đối chiếu.",
        explanation: "Cần bổ sung dữ liệu để đối chiếu yêu cầu này.",
        refs: [],
      };
  }
}

/* ------------------------------------------------------------------ */
/* Core evaluation                                                    */
/* ------------------------------------------------------------------ */

export interface CoreAnalysis {
  results: RequirementResult[];
  verdict: Verdict;
  eligibilityScore: number;
  fitScore: number;
  fitComponents: TenderAnalysis["fitComponents"];
  counts: TenderAnalysis["counts"];
  daysToDeadline: number;
}

function sectorFit(tender: Tender, state: BidPilotState): number {
  const has = state.company.projects.some((p) => p.sector === tender.sector);
  if (has) return 100;
  const partnerHas = state.company.partners.some((pt) =>
    pt.projects.some((p) => p.sector === tender.sector),
  );
  return partnerHas ? 80 : 35;
}

function capacityFit(tender: Tender, state: BidPilotState): number {
  const fins = [...state.company.financials].sort((a, b) => a.year - b.year);
  const revenue = fins.length ? fins[fins.length - 1].revenue : 0;
  if (!revenue) return 40;
  const ratio = tender.value / revenue;
  if (ratio <= 0.5) return 100;
  if (ratio <= 0.75) return 88;
  if (ratio <= 1.0) return 72;
  if (ratio <= 1.3) return 52;
  return 30;
}

function timelineFit(daysToDeadline: number): number {
  if (daysToDeadline >= 45) return 100;
  if (daysToDeadline >= 21) return 88;
  if (daysToDeadline >= 14) return 75;
  if (daysToDeadline >= 7) return 55;
  return 30;
}

export function evaluateCore(tender: Tender, state: BidPilotState): CoreAnalysis {
  const results: RequirementResult[] = tender.requirements.map((req) => {
    const raw = evalRule(req, tender, state);
    const override = tender.overrides?.[req.id];
    if (override) {
      return {
        requirement: req,
        status: override.status,
        confidence: 1,
        evidence: `Kết quả AI ban đầu: ${raw.evidence} · Người dùng xác nhận: ${override.note}`,
        explanation: `Người dùng đã kiểm tra và xác nhận kết quả. AI chưa thể kết luận tự động: ${raw.explanation}`,
        refs: raw.refs,
        gapTitle: raw.gapTitle,
        gapCause: raw.gapCause,
        scoreEstimate: raw.scoreEstimate,
        humanVerified: true,
        overrideNote: override.note,
      };
    }
    return {
      requirement: req,
      status: raw.status,
      confidence: raw.confidence,
      evidence: raw.evidence,
      explanation: raw.explanation,
      refs: raw.refs,
      gapTitle: raw.gapTitle,
      gapCause: raw.gapCause,
      scoreEstimate: raw.scoreEstimate,
    };
  });

  const nonScoring = results.filter((r) => r.requirement.level !== "cham_diem");
  const dat = nonScoring.filter((r) => r.status === "dat").length;
  const khongDat = nonScoring.filter((r) => r.status === "khong_dat").length;
  const chuaChac = nonScoring.filter((r) => r.status === "chua_chac").length;

  const verdict: Verdict =
    khongDat > 0 ? "khong_dat" : chuaChac > 0 ? "chua_chac" : "dat";

  let weightSum = 0;
  let creditSum = 0;
  for (const r of nonScoring) {
    const w = LEVEL_WEIGHT[r.requirement.level] ?? 1;
    weightSum += w;
    creditSum += w * (r.status === "dat" ? 1 : r.status === "chua_chac" ? 0.25 : 0);
  }
  const eligibilityScore = weightSum > 0 ? Math.round((100 * creditSum) / weightSum) : 0;

  const confidenceAvg =
    nonScoring.length > 0
      ? nonScoring.reduce((s, r) => s + r.requirement.extractionConfidence, 0) /
        nonScoring.length
      : 0.9;

  const sector = sectorFit(tender, state);
  const capacity = capacityFit(tender, state);
  const daysToDeadline = daysFromNow(tender.deadline);
  const timeline = timelineFit(daysToDeadline);
  const contextAvg = (sector + capacity + timeline) / 3;

  const fitScore = Math.round(
    0.55 * eligibilityScore + 0.35 * contextAvg + 0.1 * confidenceAvg * 100,
  );

  return {
    results,
    verdict,
    eligibilityScore,
    fitScore,
    fitComponents: {
      eligibility: eligibilityScore,
      sector,
      capacity,
      timeline,
      dataConfidence: Math.round(confidenceAvg * 100),
    },
    counts: {
      total: results.length,
      dat,
      khongDat,
      chuaChac,
      scoring: results.length - nonScoring.length,
      eliminatingRisks: nonScoring.filter(
        (r) => r.requirement.level === "loai_truc_tiep" && r.status !== "dat",
      ).length,
    },
    daysToDeadline,
  };
}

/* ------------------------------------------------------------------ */
/* Gaps                                                               */
/* ------------------------------------------------------------------ */

function buildGaps(tender: Tender, core: CoreAnalysis): Gap[] {
  const gaps: Gap[] = [];
  for (const r of core.results) {
    const req = r.requirement;
    if (req.level === "cham_diem") continue;
    if (r.status === "dat") continue;

    const severity: Gap["severity"] =
      req.level === "loai_truc_tiep"
        ? r.status === "khong_dat"
          ? "nghiem_trong"
          : "cao"
        : r.status === "khong_dat"
          ? "cao"
          : "trung_binh";

    const impact =
      req.level === "loai_truc_tiep"
        ? "Bị loại ở bước kiểm tra tính hợp lệ của hồ sơ dự thầu, không được xem xét tiếp."
        : "Hồ sơ bị đánh giá không đáp ứng ở bước thẩm định năng lực; có thể bị loại hoặc phải làm rõ.";

    gaps.push({
      id: `gap-${req.id}`,
      requirementId: req.id,
      code: req.code,
      title: r.gapTitle ?? `${LEVEL_LABEL[req.level]}: ${req.title}`,
      severity,
      level: req.level,
      category: req.category,
      page: req.page,
      impact,
      cause: r.explanation,
      status: r.status,
      dueDate: dueDateFor(tender),
    });
  }
  return gaps.sort(
    (a, b) =>
      SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
      a.code.localeCompare(b.code),
  );
}

/* ------------------------------------------------------------------ */
/* Recommendations with what-if simulation                            */
/* ------------------------------------------------------------------ */

function simulateFix(
  tender: Tender,
  state: BidPilotState,
  gaps: Gap[],
  core: CoreAnalysis,
  fix: FixAction,
): { fit: number; verdict: Verdict; resolved: string[]; eligibility: number } {
  const next = applyFixToState(state, fix, { at: DEMO_NOW_ISO });
  const t2 = next.tenders.find((t) => t.id === tender.id) ?? tender;
  const core2 = evaluateCore(t2, next);
  const resolved = gaps
    .filter((g) => {
      const after = core2.results.find((r) => r.requirement.id === g.requirementId);
      return after?.status === "dat" && g.status !== "dat";
    })
    .map((g) => g.requirementId);
  return {
    fit: core2.fitScore,
    verdict: core2.verdict,
    resolved,
    eligibility: core2.eligibilityScore,
  };
}

function buildRecommendations(
  tender: Tender,
  state: BidPilotState,
  core: CoreAnalysis,
  gaps: Gap[],
): Recommendation[] {
  const recs: Recommendation[] = [];
  const due = dueDateFor(tender);
  const deadlineText = fmtDate(tender.deadline);

  const pushSim = (
    base: Omit<
      Recommendation,
      "estFit" | "estVerdict" | "estDelta" | "resolves" | "dueDate"
    >,
    fix: FixAction | null,
  ) => {
    if (!fix) {
      recs.push({ ...base, resolves: [], dueDate: due, estFit: null, estVerdict: null, estDelta: null });
      return;
    }
    const sim = simulateFix(tender, state, gaps, core, fix);
    recs.push({
      ...base,
      resolves: sim.resolved,
      dueDate: due,
      estFit: sim.fit,
      estVerdict: sim.verdict,
      estDelta: sim.fit - core.fitScore,
    });
  };

  /* Joint-venture options: simulate each partner once per tender */
  const jvRecs: Recommendation[] = [];
  const jvResolved = new Set<string>();
  const existingPartnerIds = new Set(
    state.jointVentures.filter((j) => j.tenderId === tender.id).map((j) => j.partnerId),
  );
  for (const partner of state.company.partners) {
    if (existingPartnerIds.has(partner.id)) continue;
    const fix: FixAction = {
      type: "add_joint_venture",
      tenderId: tender.id,
      partnerId: partner.id,
      note: `Liên danh với ${partner.name}`,
    };
    const sim = simulateFix(tender, state, gaps, core, fix);
    if (sim.resolved.length === 0) continue;
    const resolvedGaps = gaps.filter((g) => sim.resolved.includes(g.requirementId));
    sim.resolved.forEach((id) => jvResolved.add(id));
    jvRecs.push({
      id: `rec-${tender.id}-jv-${partner.id}`,
      gapId: resolvedGaps[0].id,
      requirementId: resolvedGaps[0].requirementId,
      resolves: sim.resolved,
      type: "joint_venture",
      title: `Đề xuất liên danh với ${partner.name}`,
      reason: `Bổ sung được ${resolvedGaps.length} điều kiện còn thiếu: ${resolvedGaps
        .map((g) => `${g.code} – ${g.title.toLowerCase()}`)
        .join("; ")}. ${partner.relationship}. ${partner.note}`,
      conditions: [
        "Thỏa thuận liên danh bằng văn bản theo Mẫu số 03 kèm phân công công việc và tỷ lệ %",
        "Đối tác cam kết không bị cấm tham gia đấu thầu tại thời điểm ký",
        "Bảo đảm dự thầu đứng tên từng thành viên liên danh theo hướng dẫn tại Mục 1.3",
      ],
      nextStep:
        "Liên hệ đầu mối của đối tác, thống nhất phạm vi công việc và tỷ lệ tham gia, ký thỏa thuận trước khi hoàn thiện hồ sơ.",
      ctaLabel: "Ghi nhận liên danh",
      action: fix,
      effort: "Trung bình",
      dueDate: due,
      estFit: sim.fit,
      estVerdict: sim.verdict,
      estDelta: sim.fit - core.fitScore,
      note: "Ước tính mô phỏng khi toàn bộ năng lực của đối tác được tính trong liên danh.",
    });
  }

  for (const gap of gaps) {
    const result = core.results.find((r) => r.requirement.id === gap.requirementId);
    if (!result) continue;
    const req = result.requirement;
    const rule = req.rule;

    if (rule.kind === "personnel") {
      const { qualified } = findPersonnelMatches(rule, collectResources(tender, state));
      const candidate = qualified[0];

      if (result.status === "chua_chac" && candidate && rule.requiredCert) {
        const expiry = addYears(new Date(tender.deadline).toISOString(), 1).slice(0, 10);
        const fix: FixAction = {
          type: "verify_person_cert",
          tenderId: tender.id,
          personId: candidate.item.id,
          certType: rule.requiredCert,
          certName: rule.certLabel ?? PERSON_CERT_LABEL[rule.requiredCert],
          expiryDate: expiry,
        };
        pushSim(
          {
            id: `rec-${gap.id}-verify`,
            gapId: gap.id,
            requirementId: req.id,
            type: "verify_cert",
            title: `Xác minh và bổ sung chứng chỉ hành nghề cho ${candidate.item.name}`,
            reason: `${candidate.item.name} đã có ${candidate.item.yearsExperience} năm kinh nghiệm ở vị trí ${candidate.item.role}. Hồ sơ chưa có chứng chỉ hành nghề còn hiệu lực nên AI chưa thể kết luận Đạt cho ${req.code} (trang ${req.page}).`,
            conditions: [
              "Bản scan chứng chỉ hành nghề còn hiệu lực sau ngày đóng thầu",
              "Tên, số hiệu và phạm vi hành nghề khớp với hồ sơ nhân sự",
            ],
            nextStep:
              "Đính kèm bản scan chứng chỉ vào mục Nhân sự chủ chốt, sau đó chạy Đánh giá lại.",
            ctaLabel: "Ghi nhận đã xác minh",
            action: fix,
            effort: "Thấp",
            note: "Ngày hết hạn mặc định được ước tính 12 tháng sau ngày đóng thầu – điều chỉnh lại theo chứng chỉ thực tế trong Hồ sơ năng lực.",
          },
          fix,
        );
      }

      if (rule.minCount > 0) {
        const missing = Math.max(rule.minCount - qualified.length, 0) || 1;
        const prefillYears = Math.max((rule.minYears ?? 5) + 2, 8);
        const prefillCert = rule.requiredCert
          ? {
              type: rule.requiredCert,
              name: rule.certLabel ?? PERSON_CERT_LABEL[rule.requiredCert],
              number: undefined,
              issuedDate: DEMO_NOW_ISO.slice(0, 10),
              expiryDate: addYears(new Date(tender.deadline).toISOString(), 1).slice(0, 10),
              verified: true,
            }
          : null;
        const synthetic: Personnel = {
          id: `sim-${tender.id}-${req.id}`,
          name: "Nhân sự bổ sung",
          role: rule.role,
          yearsExperience: prefillYears,
          certificate: prefillCert,
        };
        const sim = simulateFix(tender, state, gaps, core, {
          type: "add_personnel",
          tenderId: tender.id,
          person: synthetic,
        });
        recs.push({
          id: `rec-${gap.id}-add`,
          gapId: gap.id,
          requirementId: req.id,
          type: "add_personnel",
          title: `Bổ sung ${missing} nhân sự ${rule.role}${rule.minYears ? ` có kinh nghiệm ≥ ${rule.minYears} năm` : ""}`,
          reason: `Yêu cầu tối thiểu ${rule.minCount} nhân sự ${rule.role}${rule.minYears ? ` với kinh nghiệm ≥ ${rule.minYears} năm` : ""}${rule.requiredCert ? " và có chứng chỉ hành nghề" : ""}; hồ sơ hiện có ${qualified.length} nhân sự đạt yêu cầu.`,
          conditions: [
            rule.requiredCert
              ? `Có chứng chỉ hành nghề còn hiệu lực (${rule.certLabel ?? PERSON_CERT_LABEL[rule.requiredCert]})`
              : "Hợp đồng lao động và thông tin nhân sự được cập nhật",
            "Hồ sơ nhân sự kèm bản scan chứng chỉ và kinh nghiệm tương ứng",
          ],
          nextStep:
            "Tuyển dụng hoặc điều chuyển nhân sự, cập nhật vào Hồ sơ năng lực rồi chạy Đánh giá lại.",
          ctaLabel: "Thêm nhân sự",
          action: null,
          opensDialog: "add-personnel",
          personnelPrefill: {
            role: rule.role,
            yearsExperience: prefillYears,
            certificate: prefillCert,
          },
          effort: "Trung bình",
          resolves: sim.resolved,
          dueDate: due,
          estFit: sim.fit,
          estVerdict: sim.verdict,
          estDelta: sim.fit - core.fitScore,
          note: "Kết quả ước tính với một nhân sự đáp ứng đầy đủ kinh nghiệm và chứng chỉ hành nghề.",
        });
      }
      continue;
    }

    if (rule.kind === "certificate") {
      const matching = state.company.certificates
        .filter(
          (c) =>
            c.type === rule.certType &&
            (rule.minRank === undefined || (c.rank ?? 9) <= rule.minRank),
        )
        .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))[0];

      if (matching && result.status === "khong_dat" && !isStillValid(matching.expiryDate, tender.deadline)) {
        const newExpiry = addYears(matching.expiryDate, 5);
        const fix: FixAction = {
          type: "renew_certificate",
          tenderId: tender.id,
          certId: matching.id,
          newExpiry,
        };
        const label = matching.rank
          ? `${CERT_TYPE_LABEL[matching.type].toLowerCase()} ${RANK_LABEL[matching.rank]}`
          : "ISO 9001:2015";
        pushSim(
          {
            id: `rec-${gap.id}-renew`,
            gapId: gap.id,
            requirementId: req.id,
            type: "renew_certificate",
            title: `Gia hạn chứng chỉ ${label} trước ngày ${fmtDate(addDays(tender.deadline, -3))}`,
            reason: `Chứng chỉ hiện tại hết hạn ngày ${fmtDate(matching.expiryDate)}, trước ngày đóng thầu ${deadlineText}. HSMT yêu cầu chứng chỉ “còn hiệu lực tại thời điểm đóng thầu” (trang ${req.page}).`,
            conditions: [
              "Hoàn tất thủ tục gia hạn hoặc chứng nhận lại với cơ quan cấp",
              "Bản scan chứng chỉ mới được cập nhật vào Hồ sơ năng lực",
            ],
            nextStep:
              "Nộp hồ sơ gia hạn ngay trong tuần này; khi có kết quả, cập nhật ngày hết hạn trong mục Chứng chỉ & giấy phép.",
            ctaLabel: "Ghi nhận đã gia hạn",
            action: fix,
            effort: "Trung bình",
            note: `Ngày hết hạn mới được ước tính +5 năm (${fmtDate(newExpiry)}) – điều chỉnh theo chứng chỉ thực tế.`,
          },
          fix,
        );
      } else if (result.status === "khong_dat") {
        pushSim(
          {
            id: `rec-${gap.id}-advisory`,
            gapId: gap.id,
            requirementId: req.id,
            type: "advisory",
            title: `Chưa có ${rule.shortLabel.toLowerCase()} trong hồ sơ`,
            reason: `Đây là điều kiện ${LEVEL_LABEL[req.level].toLowerCase()} và cần thời gian chuẩn bị hồ sơ cấp mới. Hồ sơ hiện chưa có chứng chỉ phù hợp.`,
            conditions: ["Liên hệ cơ quan cấp chứng chỉ để chuẩn bị hồ sơ năng lực"],
            nextStep:
              "Cân nhắc liên danh với đối tác có chứng chỉ phù hợp nếu không kịp hoàn tất thủ tục trước ngày đóng thầu.",
            ctaLabel: "",
            action: null,
            effort: "Cao",
          },
          null,
        );
      }
      continue;
    }

    if (rule.kind === "document") {
      const cl = tender.checklist?.[rule.docKey];
      const amount = req.threshold?.split(" · ")[0] ?? "";
      const evidence = `Đã phát hành và đính kèm ${rule.label.toLowerCase()} cho gói ${tender.code}${amount ? ` (${amount})` : ""}; thời hạn hiệu lực theo yêu cầu tại trang ${req.page}.`;
      const fix: FixAction = {
        type: "set_checklist",
        tenderId: tender.id,
        docKey: rule.docKey,
        note: `Xác nhận ${rule.label.toLowerCase()} cho gói ${tender.code} ngày ${fmtDate(DEMO_NOW_ISO)}.`,
        evidence,
      };
      pushSim(
        {
          id: `rec-${gap.id}-doc`,
          gapId: gap.id,
          requirementId: req.id,
          type: "prepare_document",
          title:
            rule.docKey === "bid_bond"
              ? "Phát hành thư bảo lãnh bảo đảm dự thầu"
              : `Bổ sung ${(DOC_LABEL[rule.docKey] ?? rule.label).toLowerCase()}`,
          reason: `${cl?.note ?? result.evidence}${cl?.evidence ? ` ${cl.evidence}` : ""} HSMT yêu cầu tại trang ${req.page}.`,
          conditions: [
            "Thư bảo lãnh của tổ chức tín dụng hợp lệ",
            amount ? `Giá trị đúng ${amount}` : "Giá trị đúng theo yêu cầu HSMT",
            "Hiệu lực tối thiểu 30 ngày sau ngày đóng thầu",
          ],
          nextStep:
            "Ký hồ sơ với ngân hàng (thường 2–3 ngày làm việc), đính kèm bản scan và xác nhận tại đây.",
          ctaLabel: "Xác nhận đã có thư bảo lãnh",
          action: fix,
          effort: "Thấp",
        },
        fix,
      );
      continue;
    }

    if (rule.kind === "manual") {
      const fix: FixAction = {
        type: "confirm_requirement",
        tenderId: tender.id,
        requirementId: req.id,
        status: "dat",
        note: `Người dùng đã đối chiếu bản gốc trang ${req.page} và xác nhận đạt yêu cầu.`,
      };
      pushSim(
        {
          id: `rec-${gap.id}-manual`,
          gapId: gap.id,
          requirementId: req.id,
          type: "verify_document",
          title: `Xác minh nội dung trang ${req.page} trên bản gốc HSMT`,
          reason: rule.explanation,
          conditions: [
            "Đối chiếu bản scan với bản gốc hoặc văn bản làm rõ của bên mời thầu",
            "Ghi lại kết quả để lưu vết kiểm chứng",
          ],
          nextStep: `Mở trang ${req.page} trong HSMT, đối chiếu nội dung, sau đó xác nhận kết quả tại đây.`,
          ctaLabel: "Tôi đã đối chiếu bản gốc – Đạt",
          action: fix,
          effort: "Thấp",
        },
        fix,
      );
      continue;
    }

    if (rule.kind === "financial") {
      if (jvResolved.has(gap.requirementId)) continue;
      pushSim(
        {
          id: `rec-${gap.id}-advisory`,
          gapId: gap.id,
          requirementId: req.id,
          type: "advisory",
          title: "Cân nhắc liên danh để bổ sung năng lực tài chính",
          reason: result.explanation,
          conditions: ["Đối tác liên danh có năng lực tài chính đáp ứng đồng thời các điều kiện khác"],
          nextStep: "Rà soát đối tác trong mục Đối tác & liên danh hoặc điều chỉnh phạm vi gói thầu.",
          ctaLabel: "",
          action: null,
          effort: "Cao",
        },
        null,
      );
      continue;
    }

    if (rule.kind === "project") {
      if (jvResolved.has(gap.requirementId)) continue;
      pushSim(
        {
          id: `rec-${gap.id}-advisory`,
          gapId: gap.id,
          requirementId: req.id,
          type: "advisory",
          title: `Không thể tự bổ sung ${req.code} bằng nguồn lực hiện có`,
          reason: result.explanation,
          conditions: ["Hợp đồng tương tự đã ký và nghiệm thu trong 05–07 năm gần nhất"],
          nextStep:
            "Chỉ nên tiếp tục nếu tìm được đối tác liên danh có hợp đồng tương tự đáp ứng ngưỡng.",
          ctaLabel: "",
          action: null,
          effort: "Cao",
        },
        null,
      );
    }
  }

  return [...jvRecs, ...recs].sort(
    (a, b) =>
      (a.type === "advisory" ? 1 : 0) - (b.type === "advisory" ? 1 : 0) ||
      b.resolves.length - a.resolves.length ||
      (b.estDelta ?? -99) - (a.estDelta ?? -99) ||
      EFFORT_ORDER[a.effort] - EFFORT_ORDER[b.effort],
  );
}

/* ------------------------------------------------------------------ */
/* Full analysis                                                      */
/* ------------------------------------------------------------------ */

function buildAdvisory(
  tender: Tender,
  core: CoreAnalysis,
  gaps: Gap[],
): { advisory: Advisory; reason: string } {
  const hard = gaps.filter((g) => g.status === "khong_dat");
  const deadlineText = fmtDate(tender.deadline);
  const codes = gaps.map((g) => g.code).join(", ");

  if (core.verdict === "dat") {
    if (core.fitScore >= 60) {
      return {
        advisory: "bid",
        reason: `Toàn bộ ${core.counts.total - core.counts.scoring} điều kiện bắt buộc đã được đối chiếu và đáp ứng. Fit Score ${core.fitScore}/100 – đủ cơ sở để chuyển sang bước chuẩn bị hồ sơ dự thầu trước hạn ${deadlineText}.`,
      };
    }
    return {
      advisory: "conditional",
      reason: `Điều kiện đã đáp ứng nhưng Fit Score chỉ đạt ${core.fitScore}/100 do hạn nộp gần hoặc giá trị gói vượt quá năng lực tài chính thông thường. Cân nhắc nguồn lực trước khi tham gia.`,
    };
  }

  if (core.verdict === "khong_dat") {
    if (hard.length >= 2) {
      return {
        advisory: "no_bid",
        reason: `Còn ${hard.length} điều kiện chưa đáp ứng (${hard.map((g) => g.code).join(", ")}), trong đó có ${hard.filter((g) => g.level === "loai_truc_tiep").length} điều kiện loại trực tiếp. Cần huy động nguồn lực mới hoặc liên danh cho nhiều điều kiện cùng lúc trước hạn ${deadlineText} – rủi ro bị loại cao.`,
      };
    }
    return {
      advisory: "conditional",
      reason: `Còn 1 điều kiện chưa đáp ứng (${hard[0].code} – ${hard[0].title.toLowerCase()}). Có phương án xử lý khả thi trước hạn ${deadlineText}: chỉ nên tham gia nếu hoàn tất điều kiện này.`,
    };
  }

  return {
    advisory: "conditional",
    reason: `Còn ${gaps.length} nội dung cần xác minh hoặc bổ sung (${codes}) trước khi kết luận. Nên xử lý các nội dung này rồi chạy Đánh giá lại trước khi quyết định.`,
  };
}

export function analyzeTender(tender: Tender, state: BidPilotState): TenderAnalysis {
  const core = evaluateCore(tender, state);
  const gaps = buildGaps(tender, core);
  const recommendations = buildRecommendations(tender, state, core, gaps);
  const { advisory, reason } = buildAdvisory(tender, core, gaps);

  const nonScoring = core.results.filter((r) => r.requirement.level !== "cham_diem");
  const strengths = nonScoring
    .filter((r) => r.status === "dat")
    .sort(
      (a, b) =>
        (LEVEL_WEIGHT[b.requirement.level] ?? 0) - (LEVEL_WEIGHT[a.requirement.level] ?? 0),
    )
    .slice(0, 5)
    .map((r) => `${r.requirement.code} · ${r.requirement.title}`);

  const risks = gaps
    .slice(0, 4)
    .map(
      (g) =>
        `${g.title}${g.level === "loai_truc_tiep" ? " (loại trực tiếp)" : ""}`,
    );

  const jvNames = state.jointVentures
    .filter((j) => j.tenderId === tender.id)
    .map((j) => state.company.partners.find((p) => p.id === j.partnerId)?.name ?? "")
    .filter(Boolean);

  const totalNonScoring = core.counts.total - core.counts.scoring;
  const verdictSentence =
    core.verdict === "dat"
      ? "Toàn bộ điều kiện đã được đáp ứng."
      : core.verdict === "khong_dat"
        ? `Còn ${core.counts.khongDat} điều kiện chưa đáp ứng, cần xử lý trước ${fmtDate(tender.deadline)}.`
        : `Còn ${core.counts.chuaChac} điều kiện cần xác minh trước khi kết luận.`;

  const summary = `AI đã bóc tách ${core.counts.total} yêu cầu từ HSMT (${core.results.filter((r) => r.requirement.level === "loai_truc_tiep").length} điều kiện loại trực tiếp). Đối chiếu với hồ sơ năng lực: ${core.counts.dat}/${totalNonScoring} đạt, ${core.counts.chuaChac} chưa chắc, ${core.counts.khongDat} không đạt. ${verdictSentence}`;

  return {
    tenderId: tender.id,
    verdict: core.verdict,
    advisory,
    advisoryReason: reason,
    eligibilityScore: core.eligibilityScore,
    fitScore: core.fitScore,
    fitComponents: core.fitComponents,
    counts: core.counts,
    results: core.results,
    gaps,
    recommendations,
    strengths,
    risks,
    todo: gaps.map((g) => ({
      id: g.id,
      title: g.title,
      dueDate: g.dueDate,
      severity: g.severity,
      requirementId: g.requirementId,
    })),
    summary,
    jointVentureNames: jvNames,
    daysToDeadline: core.daysToDeadline,
  };
}

/* ------------------------------------------------------------------ */
/* Small exported helpers used by UI                                  */
/* ------------------------------------------------------------------ */

export function advisoryForDecision(advisory: Advisory): "bid" | "conditional_bid" | "no_bid" {
  if (advisory === "bid") return "bid";
  if (advisory === "conditional") return "conditional_bid";
  return "no_bid";
}

export function classifyPortfolio(analysis: TenderAnalysis) {
  const wellCovered =
    analysis.verdict === "dat" ||
    (analysis.verdict === "chua_chac" && analysis.gaps.length <= 1);
  const needsCapability = analysis.verdict === "khong_dat";
  const disqualificationRisk = analysis.counts.eliminatingRisks > 0;
  return { wellCovered, needsCapability, disqualificationRisk };
}

export function gapForRequirement(analysis: TenderAnalysis, requirementId: string): Gap | undefined {
  return analysis.gaps.find((g) => g.requirementId === requirementId);
}

export function recommendationsForGap(
  analysis: TenderAnalysis,
  requirementId: string,
): Recommendation[] {
  return analysis.recommendations.filter(
    (r) => r.requirementId === requirementId || r.resolves.includes(requirementId),
  );
}
