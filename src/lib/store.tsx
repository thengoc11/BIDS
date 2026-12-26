"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { analyzeTender } from "./engine";
import { applyFixToState } from "./fixes";
import { rehydrateFailedTender } from "./create-tender";
import { SEED_COMPANY, SEED_SETTINGS, SEED_TENDERS } from "./seed";
import { STATUS_LABEL } from "./constants";
import { fmtDate, todayISO } from "./format";
import type {
  ActivityEntry,
  BidPilotState,
  Certificate,
  Company,
  DecisionRecord,
  DecisionType,
  FinancialYear,
  FixAction,
  HistoryEntry,
  Partner,
  PersonCert,
  Personnel,
  Project,
  Recommendation,
  Settings,
  Tender,
  TenderAnalysis,
  Verdict,
} from "./types";

export const CURRENT_USER = {
  name: "Nguyễn Thu Hà",
  title: "Trưởng phòng Đấu thầu",
  initials: "TH",
};

export const ANALYZE_STEPS = [
  { label: "Đọc cấu trúc HSMT, nhận dạng bảng biểu và trang nguồn", to: 22 },
  { label: "Bóc tách yêu cầu thành đồ thị điều kiện", to: 48 },
  { label: "Đối chiếu từng điều kiện với hồ sơ năng lực doanh nghiệp", to: 78 },
  { label: "Kiểm chứng số liệu, ngày tháng và gắn trích dẫn trang", to: 100 },
];

export const REEVALUATE_STEPS = [
  { label: "Đối chiếu lại hồ sơ năng lực sau cập nhật", to: 55 },
  { label: "Kiểm chứng và tính lại Fit Score, phán quyết", to: 100 },
];

export interface AnalysisRun {
  id: string;
  mode: "analyze" | "reevaluate";
  tenderIds: string[];
  percent: number;
  stepIndex: number;
  done: boolean;
  before: Record<string, { verdict: Verdict; fit: number }>;
  after: Record<string, { verdict: Verdict; fit: number }>;
}

export interface ViewerState {
  tenderId: string;
  page: number;
  requirementId?: string;
}

export interface PersonnelDialogState {
  tenderId?: string;
  recommendationTitle?: string;
  requirementId?: string;
  prefill: {
    role: string;
    yearsExperience: number;
    certificate: PersonCert | null;
  };
}

interface BidPilotContextValue {
  state: BidPilotState;
  analyses: Record<string, TenderAnalysis>;
  ranked: TenderAnalysis[];
  run: AnalysisRun | null;
  viewer: ViewerState | null;
  personnelDialog: PersonnelDialogState | null;
  openViewer: (viewer: ViewerState) => void;
  closeViewer: () => void;
  setViewerPage: (page: number) => void;
  startAnalysis: (ids: string[], mode: "analyze" | "reevaluate") => void;
  closeRun: () => void;
  applyFix: (tenderId: string, fix: FixAction, title: string, recId?: string) => void;
  applyRecommendation: (tenderId: string, rec: Recommendation) => void;
  addPersonnelFromDialog: (person: Personnel) => void;
  openPersonnelDialog: (state: PersonnelDialogState) => void;
  closePersonnelDialog: () => void;
  addTender: (tender: Tender) => void;
  deleteTender: (id: string) => void;
  retryTender: (id: string) => void;
  saveDecision: (tenderId: string, decision: DecisionType, note: string) => void;
  updateCompany: (patch: Partial<Company>, label: string) => void;
  addProject: (project: Project) => void;
  updateProject: (project: Project) => void;
  removeProject: (id: string) => void;
  addCertificate: (cert: Certificate) => void;
  updateCertificate: (cert: Certificate) => void;
  removeCertificate: (id: string) => void;
  addPersonnel: (person: Personnel) => void;
  updatePersonnel: (person: Personnel) => void;
  removePersonnel: (id: string) => void;
  addFinancialYear: (row: FinancialYear) => void;
  updateFinancialYear: (row: FinancialYear) => void;
  addPartner: (partner: Partner) => void;
  updatePartner: (partner: Partner) => void;
  removePartner: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetDemo: () => void;
}

const BidPilotContext = createContext<BidPilotContextValue | null>(null);

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function stepIndexFor(percent: number, mode: AnalysisRun["mode"]): number {
  const steps = mode === "reevaluate" ? REEVALUATE_STEPS : ANALYZE_STEPS;
  const idx = steps.findIndex((s) => percent < s.to);
  return idx === -1 ? steps.length - 1 : idx;
}

export function createInitialState(): BidPilotState {
  const base: BidPilotState = {
    company: structuredClone(SEED_COMPANY),
    tenders: structuredClone(SEED_TENDERS),
    jointVentures: [],
    decisions: [],
    history: [],
    activity: [
      {
        id: "act-seed-3",
        at: "2026-12-26T08:45:00+07:00",
        kind: "analysis",
        title: "AI hoàn tất sàng lọc 5 gói thầu",
        detail: "Bóc tách yêu cầu, đối chiếu hồ sơ năng lực và xếp hạng danh mục gói thầu.",
      },
      {
        id: "act-seed-2",
        at: "2026-12-22T14:20:00+07:00",
        kind: "profile",
        title: "Cập nhật hồ sơ năng lực",
        detail: "Bổ sung nhân sự chủ chốt và xác nhận hạn mức bảo lãnh ngân hàng.",
      },
      {
        id: "act-seed-1",
        at: "2026-12-01T08:00:00+07:00",
        kind: "system",
        title: "Chứng chỉ ISO 9001:2015 hết hạn",
        detail: "Cần hoàn tất đánh giá giám sát lại để đáp ứng các gói thầu yêu cầu ISO.",
      },
    ],
    settings: { ...SEED_SETTINGS },
  };

  const history: HistoryEntry[] = base.tenders.map((tender, index) => {
    const analysis = analyzeTender(tender, base);
    return {
      id: `hist-seed-${index}`,
      at: `2026-12-26T08:4${index}:00+07:00`,
      tenderId: tender.id,
      tenderCode: tender.code,
      tenderName: tender.shortName,
      kind: tender.analysesCount > 1 ? "reevaluate" : "initial",
      actor: "BidPilot AI",
      verdictBefore: null,
      verdictAfter: analysis.verdict,
      fitBefore: null,
      fitAfter: analysis.fitScore,
      eligibilityAfter: analysis.eligibilityScore,
    };
  });

  return { ...base, history };
}

export function BidPilotProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<BidPilotState>(() => createInitialState());
  const stateRef = useRef(state);

  const [run, setRun] = useState<AnalysisRun | null>(null);
  const [viewer, setViewer] = useState<ViewerState | null>(null);
  const [personnelDialog, setPersonnelDialog] = useState<PersonnelDialogState | null>(null);
  const finalizedRunRef = useRef<string | null>(null);

  const commit = useCallback((next: BidPilotState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const analyses = useMemo(() => {
    const map: Record<string, TenderAnalysis> = {};
    for (const tender of state.tenders) {
      if (tender.status === "hoan_thanh") map[tender.id] = analyzeTender(tender, state);
    }
    return map;
  }, [state]);

  const ranked = useMemo(
    () => Object.values(analyses).sort((a, b) => b.fitScore - a.fitScore),
    [analyses],
  );

  /* ---------------- Viewer ---------------- */

  const openViewer = useCallback((next: ViewerState) => setViewer(next), []);
  const closeViewer = useCallback(() => setViewer(null), []);
  const setViewerPage = useCallback(
    (page: number) => setViewer((v) => (v ? { ...v, page, requirementId: undefined } : v)),
    [],
  );

  /* ---------------- Tender lifecycle ---------------- */

  const addTender = useCallback(
    (tender: Tender) => {
      const prev = stateRef.current;
      commit({
        ...prev,
        tenders: [tender, ...prev.tenders],
        activity: [
          {
            id: uid("act"),
            at: todayISO(),
            kind: "analysis",
            title: `Đã nạp gói thầu ${tender.code}`,
            detail: tender.fileName,
            tenderId: tender.id,
          },
          ...prev.activity,
        ],
      });
      toast.success("Đã thêm gói thầu vào danh mục", {
        description:
          tender.status === "loi"
            ? `Gói ${tender.code} ghi nhận lỗi đọc tệp – có thể thử lại hoặc xóa.`
            : `Gói ${tender.code} đang ở trạng thái “Chờ xử lý”.`,
      });
    },
    [commit],
  );

  const deleteTender = useCallback(
    (id: string) => {
      const prev = stateRef.current;
      const target = prev.tenders.find((t) => t.id === id);
      if (!target) return;
      commit({
        ...prev,
        tenders: prev.tenders.filter((t) => t.id !== id),
        jointVentures: prev.jointVentures.filter((j) => j.tenderId !== id),
      });
      toast("Đã xóa gói thầu khỏi danh mục", { description: `${target.code} – ${target.shortName}` });
    },
    [commit],
  );

  const finalizeRun = useCallback(
    (currentRun: AnalysisRun) => {
      if (finalizedRunRef.current === currentRun.id) return;
      finalizedRunRef.current = currentRun.id;

      const prev = stateRef.current;
      const now = new Date().toISOString();
      const after: Record<string, { verdict: Verdict; fit: number }> = {};
      const entries: HistoryEntry[] = [];

      const updatedTenders = prev.tenders.map((t) => {
        if (!currentRun.tenderIds.includes(t.id)) return t;
        return {
          ...t,
          status: "hoan_thanh" as const,
          error: undefined,
          analyzedAt: now,
          analysesCount: t.analysesCount + 1,
        };
      });

      const nextBase: BidPilotState = { ...prev, tenders: updatedTenders };
      for (const t of updatedTenders) {
        if (!currentRun.tenderIds.includes(t.id)) continue;
        const analysis = analyzeTender(t, nextBase);
        after[t.id] = { verdict: analysis.verdict, fit: analysis.fitScore };
        const before = currentRun.before[t.id];
        entries.push({
          id: uid("hist"),
          at: now,
          tenderId: t.id,
          tenderCode: t.code,
          tenderName: t.shortName,
          kind: currentRun.mode === "reevaluate" ? "reevaluate" : "initial",
          actor: currentRun.mode === "reevaluate" ? CURRENT_USER.name : "BidPilot AI",
          verdictBefore: before ? before.verdict : null,
          verdictAfter: analysis.verdict,
          fitBefore: before ? before.fit : null,
          fitAfter: analysis.fitScore,
          eligibilityAfter: analysis.eligibilityScore,
          note:
            currentRun.mode === "reevaluate"
              ? "Đánh giá lại theo yêu cầu người dùng"
              : "Phân tích tự động từ HSMT",
        });
      }

      const activityEntries: ActivityEntry[] = updatedTenders
        .filter((t) => currentRun.tenderIds.includes(t.id))
        .map((t) => ({
          id: uid("act"),
          at: now,
          kind: "analysis" as const,
          title:
            currentRun.mode === "reevaluate"
              ? `Đánh giá lại gói ${t.code}`
              : `AI hoàn tất phân tích gói ${t.code}`,
          detail: `${after[t.id] ? `Fit Score ${after[t.id].fit} · phán quyết ${STATUS_LABEL[after[t.id].verdict]}` : ""}`,
          tenderId: t.id,
        }));

      commit({
        ...nextBase,
        history: [...entries, ...prev.history],
        activity: [...activityEntries, ...prev.activity],
      });

      setRun((r) =>
        r && r.id === currentRun.id ? { ...r, percent: 100, done: true, after } : r,
      );

      if (currentRun.mode === "reevaluate") {
        const firstId = currentRun.tenderIds[0];
        const tender = updatedTenders.find((t) => t.id === firstId);
        const before = currentRun.before[firstId];
        const result = after[firstId];
        if (tender && result) {
          const verdictChanged = before && before.verdict !== result.verdict;
          toast.success("Đánh giá lại hoàn tất", {
            description: `${tender.shortName} · Fit ${before?.fit ?? "–"} → ${result.fit}${verdictChanged ? ` · ${STATUS_LABEL[before.verdict]} → ${STATUS_LABEL[result.verdict]}` : ` · phán quyết ${STATUS_LABEL[result.verdict]}`}`,
          });
        }
        window.setTimeout(() => {
          setRun((r) => (r && r.id === currentRun.id ? null : r));
        }, 1400);
      } else {
        const count = currentRun.tenderIds.length;
        toast.success("Phân tích AI hoàn tất", {
          description:
            count === 1
              ? "Đã bóc tách yêu cầu, đối chiếu hồ sơ năng lực và gắn trích dẫn trang."
              : `Đã xử lý ${count} gói thầu và cập nhật danh mục xếp hạng.`,
        });
      }
    },
    [commit],
  );

  const startAnalysis = useCallback(
    (ids: string[], mode: "analyze" | "reevaluate") => {
      const prev = stateRef.current;
      const targets = ids.filter((id) => prev.tenders.some((t) => t.id === id));
      if (targets.length === 0) return;

      const before: AnalysisRun["before"] = {};
      if (mode === "reevaluate") {
        for (const id of targets) {
          const tender = prev.tenders.find((t) => t.id === id);
          if (tender && tender.status === "hoan_thanh") {
            const a = analyzeTender(tender, prev);
            before[id] = { verdict: a.verdict, fit: a.fitScore };
          }
        }
      } else {
        for (const id of targets) {
          const tender = prev.tenders.find((t) => t.id === id);
          if (tender && tender.status === "hoan_thanh") {
            const a = analyzeTender(tender, prev);
            before[id] = { verdict: a.verdict, fit: a.fitScore };
          }
        }
      }

      commit({
        ...prev,
        tenders: prev.tenders.map((t) =>
          targets.includes(t.id) ? { ...t, status: "dang_phan_tich", error: undefined } : t,
        ),
      });

      finalizedRunRef.current = null;
      setRun({
        id: uid("run"),
        mode,
        tenderIds: targets,
        percent: 0,
        stepIndex: 0,
        done: false,
        before,
        after: {},
      });
    },
    [commit],
  );

  useEffect(() => {
    if (!run || run.done) return;
    const tick = run.mode === "reevaluate" ? 12 : 7;
    const delay = run.mode === "reevaluate" ? 150 : 170;
    const timer = window.setInterval(() => {
      setRun((prev) => {
        if (!prev || prev.done) return prev;
        const percent = Math.min(100, prev.percent + tick);
        return {
          ...prev,
          percent,
          stepIndex: stepIndexFor(percent, prev.mode),
        };
      });
    }, delay);
    return () => window.clearInterval(timer);
  }, [run]);

  useEffect(() => {
    if (run && !run.done && run.percent >= 100) {
      finalizeRun(run);
    }
  }, [run, finalizeRun]);

  const closeRun = useCallback(() => setRun(null), []);

  const retryTender = useCallback(
    (id: string) => {
      const prev = stateRef.current;
      const tender = prev.tenders.find((t) => t.id === id);
      if (!tender) return;
      const rebuilt = rehydrateFailedTender(tender);
      commit({
        ...prev,
        tenders: prev.tenders.map((t) => (t.id === id ? rebuilt : t)),
      });
      startAnalysis([id], "analyze");
      toast("Đã nạp lại tệp và bắt đầu phân tích", {
        description: `Gói ${tender.code} sử dụng bản trích lục mẫu do tệp gốc không đọc được.`,
      });
    },
    [commit, startAnalysis],
  );

  /* ---------------- Fixes & recommendations ---------------- */

  const applyFix = useCallback(
    (tenderId: string, fix: FixAction, title: string, recId?: string) => {
      const prev = stateRef.current;
      const tender = prev.tenders.find((t) => t.id === tenderId);
      if (!tender) return;

      const before = analyzeTender(tender, prev);
      const now = new Date().toISOString();
      const next0 = applyFixToState(prev, fix, { actor: CURRENT_USER.name, at: now });
      const t2 = next0.tenders.find((t) => t.id === tenderId) ?? tender;
      const after = analyzeTender(t2, next0);

      const historyEntry: HistoryEntry = {
        id: uid("hist"),
        at: now,
        tenderId,
        tenderCode: tender.code,
        tenderName: tender.shortName,
        kind: "fix",
        actor: CURRENT_USER.name,
        verdictBefore: before.verdict,
        verdictAfter: after.verdict,
        fitBefore: before.fitScore,
        fitAfter: after.fitScore,
        eligibilityAfter: after.eligibilityScore,
        note: title,
      };

      const updatedTenders = next0.tenders.map((t) =>
        t.id === tenderId
          ? {
              ...t,
              fixes: [...t.fixes, { id: uid("fix"), title, at: now }],
              analysesCount: t.analysesCount,
            }
          : t,
      );

      commit({
        ...next0,
        tenders: updatedTenders,
        history: [historyEntry, ...next0.history],
        activity: [
          {
            id: uid("act"),
            at: now,
            kind: "fix",
            title: `Cập nhật hồ sơ cho gói ${tender.code}`,
            detail: `${title} · Fit ${before.fitScore} → ${after.fitScore}`,
            tenderId,
          },
          ...next0.activity,
        ],
      });

      const verdictChanged = before.verdict !== after.verdict;
      toast.success("Đã cập nhật và tính lại kết quả", {
        description: `${title} · Fit Score ${before.fitScore} → ${after.fitScore}${verdictChanged ? ` · phán quyết ${STATUS_LABEL[before.verdict]} → ${STATUS_LABEL[after.verdict]}` : ` · phán quyết ${STATUS_LABEL[after.verdict]}`}`,
      });
      void recId;
    },
    [commit],
  );

  const openPersonnelDialog = useCallback((next: PersonnelDialogState) => {
    setPersonnelDialog(next);
  }, []);

  const closePersonnelDialog = useCallback(() => setPersonnelDialog(null), []);

  const addPersonnelFromDialog = useCallback(
    (person: Personnel) => {
      const dialog = personnelDialog;
      if (dialog?.tenderId) {
        applyFix(
          dialog.tenderId,
          { type: "add_personnel", tenderId: dialog.tenderId, person },
          dialog.recommendationTitle ?? `Bổ sung nhân sự ${person.name}`,
        );
      } else {
        const prev = stateRef.current;
        const next: BidPilotState = {
          ...prev,
          company: { ...prev.company, personnel: [...prev.company.personnel, person] },
          activity: [
            {
              id: uid("act"),
              at: new Date().toISOString(),
              kind: "profile",
              title: `Bổ sung nhân sự ${person.name}`,
              detail: `${person.role} · ${person.yearsExperience} năm kinh nghiệm`,
            },
            ...prev.activity,
          ],
        };
        commit(next);
        toast.success("Đã thêm nhân sự vào hồ sơ năng lực", {
          description: "Các gói thầu đang theo dõi được đối chiếu lại tự động.",
        });
      }
      setPersonnelDialog(null);
    },
    [applyFix, commit, personnelDialog],
  );

  const applyRecommendation = useCallback(
    (tenderId: string, rec: Recommendation) => {
      if (rec.opensDialog === "add-personnel" && rec.personnelPrefill) {
        setPersonnelDialog({
          tenderId,
          recommendationTitle: rec.title,
          requirementId: rec.requirementId,
          prefill: rec.personnelPrefill,
        });
        return;
      }
      if (!rec.action) return;
      applyFix(tenderId, rec.action, rec.title);
    },
    [applyFix],
  );

  /* ---------------- Decisions ---------------- */

  const saveDecision = useCallback(
    (tenderId: string, decision: DecisionType, note: string) => {
      const prev = stateRef.current;
      const tender = prev.tenders.find((t) => t.id === tenderId);
      if (!tender) return;
      const analysis = analyzeTender(tender, prev);
      const now = new Date().toISOString();
      const record: DecisionRecord = {
        id: uid("dec"),
        tenderId,
        decision,
        note,
        at: now,
        by: CURRENT_USER.name,
        fitAt: analysis.fitScore,
        verdictAt: analysis.verdict,
        advisoryAt: analysis.advisory,
      };
      commit({
        ...prev,
        decisions: [record, ...prev.decisions],
        tenders: prev.tenders.map((t) => (t.id === tenderId ? { ...t, decision: record } : t)),
        activity: [
          {
            id: uid("act"),
            at: now,
            kind: "decision",
            title: `Quyết định cho gói ${tender.code}`,
            detail: note || "Không có ghi chú",
            tenderId,
          },
          ...prev.activity,
        ],
      });
      toast.success("Đã lưu quyết định Bid/No-bid", {
        description: `${tender.code} · ${record.decision.toUpperCase().replace("_", " ")} · lưu lúc ${fmtDate(now)}`,
      });
    },
    [commit],
  );

  /* ---------------- Company profile ---------------- */

  const mutateCompany = useCallback(
    (label: string, detail: string | undefined, updater: (company: Company) => Company) => {
      const prev = stateRef.current;
      const next: BidPilotState = {
        ...prev,
        company: updater(prev.company),
        activity: [
          {
            id: uid("act"),
            at: new Date().toISOString(),
            kind: "profile",
            title: label,
            detail,
          },
          ...prev.activity,
        ],
      };
      commit(next);
      const activeCount = prev.tenders.filter((t) => t.analysesCount > 0 && t.status !== "loi").length;
      toast.success("Đã cập nhật hồ sơ năng lực", {
        description: `${label} · ${activeCount} gói thầu được đối chiếu lại tự động.`,
      });
    },
    [commit],
  );

  const updateCompany = useCallback(
    (patch: Partial<Company>, label: string) =>
      mutateCompany(label, undefined, (c) => ({ ...c, ...patch })),
    [mutateCompany],
  );
  const addProject = useCallback(
    (project: Project) =>
      mutateCompany(`Bổ sung dự án: ${project.name}`, undefined, (c) => ({
        ...c,
        projects: [...c.projects, project],
      })),
    [mutateCompany],
  );
  const updateProject = useCallback(
    (project: Project) =>
      mutateCompany(`Cập nhật dự án: ${project.name}`, undefined, (c) => ({
        ...c,
        projects: c.projects.map((p) => (p.id === project.id ? project : p)),
      })),
    [mutateCompany],
  );
  const removeProject = useCallback(
    (id: string) =>
      mutateCompany("Xóa dự án khỏi hồ sơ", undefined, (c) => ({
        ...c,
        projects: c.projects.filter((p) => p.id !== id),
      })),
    [mutateCompany],
  );
  const addCertificate = useCallback(
    (cert: Certificate) =>
      mutateCompany(`Bổ sung chứng chỉ: ${cert.name}`, undefined, (c) => ({
        ...c,
        certificates: [...c.certificates, cert],
      })),
    [mutateCompany],
  );
  const updateCertificate = useCallback(
    (cert: Certificate) =>
      mutateCompany(`Cập nhật chứng chỉ: ${cert.name}`, undefined, (c) => ({
        ...c,
        certificates: c.certificates.map((x) => (x.id === cert.id ? cert : x)),
      })),
    [mutateCompany],
  );
  const removeCertificate = useCallback(
    (id: string) =>
      mutateCompany("Xóa chứng chỉ khỏi hồ sơ", undefined, (c) => ({
        ...c,
        certificates: c.certificates.filter((x) => x.id !== id),
      })),
    [mutateCompany],
  );
  const addPersonnel = useCallback(
    (person: Personnel) =>
      mutateCompany(
        `Bổ sung nhân sự: ${person.name}`,
        `${person.role} · ${person.yearsExperience} năm kinh nghiệm`,
        (c) => ({ ...c, personnel: [...c.personnel, person] }),
      ),
    [mutateCompany],
  );
  const updatePersonnel = useCallback(
    (person: Personnel) =>
      mutateCompany(`Cập nhật nhân sự: ${person.name}`, undefined, (c) => ({
        ...c,
        personnel: c.personnel.map((p) => (p.id === person.id ? person : p)),
      })),
    [mutateCompany],
  );
  const removePersonnel = useCallback(
    (id: string) =>
      mutateCompany("Xóa nhân sự khỏi hồ sơ", undefined, (c) => ({
        ...c,
        personnel: c.personnel.filter((p) => p.id !== id),
      })),
    [mutateCompany],
  );
  const addFinancialYear = useCallback(
    (row: FinancialYear) =>
      mutateCompany(`Bổ sung số liệu tài chính năm ${row.year}`, undefined, (c) => ({
        ...c,
        financials: [...c.financials.filter((f) => f.year !== row.year), row].sort(
          (a, b) => a.year - b.year,
        ),
      })),
    [mutateCompany],
  );
  const updateFinancialYear = useCallback(
    (row: FinancialYear) =>
      mutateCompany(`Cập nhật số liệu tài chính năm ${row.year}`, undefined, (c) => ({
        ...c,
        financials: c.financials
          .map((f) => (f.year === row.year ? row : f))
          .sort((a, b) => a.year - b.year),
      })),
    [mutateCompany],
  );
  const addPartner = useCallback(
    (partner: Partner) =>
      mutateCompany(`Bổ sung đối tác: ${partner.name}`, undefined, (c) => ({
        ...c,
        partners: [...c.partners, partner],
      })),
    [mutateCompany],
  );
  const updatePartner = useCallback(
    (partner: Partner) =>
      mutateCompany(`Cập nhật đối tác: ${partner.name}`, undefined, (c) => ({
        ...c,
        partners: c.partners.map((p) => (p.id === partner.id ? partner : p)),
      })),
    [mutateCompany],
  );
  const removePartner = useCallback(
    (id: string) =>
      mutateCompany("Xóa đối tác khỏi hồ sơ", undefined, (c) => ({
        ...c,
        partners: c.partners.filter((p) => p.id !== id),
      })),
    [mutateCompany],
  );

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      const prev = stateRef.current;
      commit({ ...prev, settings: { ...prev.settings, ...patch } });
    },
    [commit],
  );

  const resetDemo = useCallback(() => {
    commit(createInitialState());
    setViewer(null);
    setRun(null);
    setPersonnelDialog(null);
    toast.success("Đã đặt lại dữ liệu demo", {
      description: "Toàn bộ gói thầu, hồ sơ năng lực và quyết định trở về trạng thái ban đầu.",
    });
  }, [commit]);

  const value: BidPilotContextValue = {
    state,
    analyses,
    ranked,
    run,
    viewer,
    personnelDialog,
    openViewer,
    closeViewer,
    setViewerPage,
    startAnalysis,
    closeRun,
    applyFix,
    applyRecommendation,
    addPersonnelFromDialog,
    openPersonnelDialog,
    closePersonnelDialog,
    addTender,
    deleteTender,
    retryTender,
    saveDecision,
    updateCompany,
    addProject,
    updateProject,
    removeProject,
    addCertificate,
    updateCertificate,
    removeCertificate,
    addPersonnel,
    updatePersonnel,
    removePersonnel,
    addFinancialYear,
    updateFinancialYear,
    addPartner,
    updatePartner,
    removePartner,
    updateSettings,
    resetDemo,
  };

  return <BidPilotContext.Provider value={value}>{children}</BidPilotContext.Provider>;
}

export function useBidPilot(): BidPilotContextValue {
  const ctx = useContext(BidPilotContext);
  if (!ctx) throw new Error("useBidPilot must be used within BidPilotProvider");
  return ctx;
}

export function useTenderAnalysis(tenderId: string): TenderAnalysis | undefined {
  const { analyses } = useBidPilot();
  return analyses[tenderId];
}
