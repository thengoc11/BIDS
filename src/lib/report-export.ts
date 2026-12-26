import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  ADVISORY_DESC,
  ADVISORY_LABEL,
  DECISION_SHORT,
  LEVEL_LABEL,
  RANK_LABEL,
  STATUS_LABEL,
} from "./constants";
import {
  DEMO_NOW_ISO,
  fmtDate,
  fmtDateTime,
  fmtDeadline,
  fmtTY,
  fmtVND,
  isStillValid,
} from "./format";
import type {
  BidPilotState,
  Tender,
  TenderAnalysis,
  Verdict,
} from "./types";

const INK: [number, number, number] = [11, 27, 51];
const PRIMARY: [number, number, number] = [29, 79, 215];
const SUCCESS: [number, number, number] = [15, 123, 79];
const DANGER: [number, number, number] = [180, 35, 24];
const WARNING: [number, number, number] = [178, 94, 9];
const MUTED: [number, number, number] = [86, 101, 121];
const LINE: [number, number, number] = [214, 222, 233];

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 40;
const CONTENT_W = PAGE_W - MARGIN * 2;

const VERDICT_LABEL: Record<Verdict, string> = {
  dat: "ĐẠT",
  khong_dat: "KHÔNG ĐẠT",
  chua_chac: "CHƯA CHẮC",
};

const VERDICT_COLOR: Record<Verdict, [number, number, number]> = {
  dat: SUCCESS,
  khong_dat: DANGER,
  chua_chac: WARNING,
};

let fontCache: { regular: string; bold: string } | null = null;

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function loadFonts(): Promise<{ regular: string; bold: string }> {
  if (fontCache) return fontCache;
  const [regular, bold] = await Promise.all([
    fetch("/fonts/NotoSans-Regular.ttf").then((res) => {
      if (!res.ok) throw new Error("Không tải được font báo cáo (regular).");
      return res.arrayBuffer();
    }),
    fetch("/fonts/NotoSans-Bold.ttf").then((res) => {
      if (!res.ok) throw new Error("Không tải được font báo cáo (bold).");
      return res.arrayBuffer();
    }),
  ]);
  fontCache = {
    regular: toBase64(new Uint8Array(regular)),
    bold: toBase64(new Uint8Array(bold)),
  };
  return fontCache;
}

async function createDoc(): Promise<jsPDF> {
  const fonts = await loadFonts();
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  doc.addFileToVFS("NotoSans-Regular.ttf", fonts.regular);
  doc.addFileToVFS("NotoSans-Bold.ttf", fonts.bold);
  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "normal");
  doc.addFont("NotoSans-Bold.ttf", "NotoSans", "bold");
  doc.setFont("NotoSans", "normal");
  return doc;
}

function drawHeader(doc: jsPDF, title: string, subtitle: string) {
  doc.setFillColor(...INK);
  doc.rect(0, 0, PAGE_W, 86, "F");
  doc.setFillColor(...PRIMARY);
  doc.rect(MARGIN, 22, 4, 42, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("NotoSans", "normal");
  doc.setFontSize(8);
  doc.text("BIDPILOT AI · BÁO CÁO PHÂN TÍCH ĐẤU THẦU", MARGIN + 14, 30);

  doc.setFont("NotoSans", "bold");
  doc.setFontSize(16);
  const titleLines = doc.splitTextToSize(title, CONTENT_W - 20).slice(0, 2);
  doc.text(titleLines, MARGIN + 14, 48);

  doc.setFont("NotoSans", "normal");
  doc.setFontSize(8);
  doc.setTextColor(190, 204, 226);
  doc.text(subtitle, MARGIN + 14, 74);
}

function drawFooters(doc: jsPDF) {
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont("NotoSans", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(120, 132, 150);
    doc.text(
      "BidPilot AI · Báo cáo mô phỏng từ dữ liệu demo – không dùng cho thẩm định pháp lý.",
      MARGIN,
      PAGE_H - 22,
    );
    doc.text(`Trang ${i}/${pages}`, PAGE_W - MARGIN, PAGE_H - 22, { align: "right" });
  }
}

function lastY(doc: jsPDF, fallback: number): number {
  const auto = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
  return auto?.finalY ?? fallback;
}

function ensureSpace(doc: jsPDF, y: number, needed: number): number {
  if (y + needed > PAGE_H - 56) {
    doc.addPage();
    return 56;
  }
  return y;
}

function sectionTitle(doc: jsPDF, y: number, index: string, title: string): number {
  y = ensureSpace(doc, y, 40);
  doc.setFont("NotoSans", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(...INK);
  doc.text(`${index}. ${title}`, MARGIN, y);
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.6);
  doc.line(MARGIN, y + 5, PAGE_W - MARGIN, y + 5);
  return y + 20;
}

function paragraph(
  doc: jsPDF,
  text: string,
  y: number,
  options: { size?: number; color?: [number, number, number]; bold?: boolean; width?: number } = {},
): number {
  const size = options.size ?? 9;
  const width = options.width ?? CONTENT_W;
  doc.setFont("NotoSans", options.bold ? "bold" : "normal");
  doc.setFontSize(size);
  doc.setTextColor(...(options.color ?? [26, 40, 62]));
  const lines = doc.splitTextToSize(text, width) as string[];
  let cursor = y;
  for (const line of lines) {
    if (cursor > PAGE_H - 56) {
      doc.addPage();
      cursor = 56;
    }
    doc.text(line, MARGIN, cursor);
    cursor += size + 4;
  }
  return cursor + 4;
}

function infoGrid(
  doc: jsPDF,
  y: number,
  rows: { label: string; value: string }[][],
) {
  const colW = CONTENT_W / rows[0].length;
  doc.setFontSize(8.5);
  rows.forEach((row, rowIndex) => {
    row.forEach((cell, colIndex) => {
      const x = MARGIN + colIndex * colW;
      const top = y + rowIndex * 40;
      doc.setFont("NotoSans", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(...MUTED);
      doc.text(cell.label.toUpperCase(), x, top);
      doc.setFont("NotoSans", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(...INK);
      const valueLines = doc.splitTextToSize(cell.value, colW - 14) as string[];
      doc.text(valueLines.slice(0, 2), x, top + 13);
    });
  });
  return y + rows.length * 40 + 6;
}

export interface TenderReportInput {
  tender: Tender;
  analysis: TenderAnalysis;
  state: BidPilotState;
}

export async function exportTenderReport({
  tender,
  analysis,
  state,
}: TenderReportInput): Promise<void> {
  const doc = await createDoc();
  const { settings } = state;

  drawHeader(
    doc,
    tender.shortName,
    `${tender.code} · ${tender.investor} · Xuất ngày ${fmtDate(DEMO_NOW_ISO)}`,
  );

  // Meta
  let y = 110;
  y = infoGrid(doc, y, [
    [
      { label: "Giá gói thầu", value: fmtTY(tender.value) },
      { label: "Hạn đóng thầu", value: fmtDeadline(tender.deadline) },
      { label: "Lĩnh vực", value: `${tender.sector} · ${tender.field}` },
    ],
    [
      { label: "Chủ đầu tư", value: tender.investor },
      { label: "Địa điểm", value: tender.location },
      { label: "Thời gian thực hiện", value: tender.contractDuration },
    ],
  ]);

  // Verdict block
  doc.setFillColor(244, 246, 250);
  doc.roundedRect(MARGIN, y, CONTENT_W, 92, 6, 6, "F");
  doc.setFont("NotoSans", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  doc.text("PHÁN QUYẾT ĐỦ ĐIỀU KIỆN (MÔ PHỎNG)", MARGIN + 14, y + 18);

  doc.setFont("NotoSans", "bold");
  doc.setFontSize(22);
  doc.setTextColor(...VERDICT_COLOR[analysis.verdict]);
  doc.text(VERDICT_LABEL[analysis.verdict], MARGIN + 14, y + 45);

  doc.setFont("NotoSans", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...INK);
  doc.text(
    `Fit Score ${analysis.fitScore}/100 · Điểm đáp ứng điều kiện ${analysis.eligibilityScore}/100`,
    MARGIN + 14,
    y + 63,
  );
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  const countsLine = `Đạt ${analysis.counts.dat} · Chưa chắc ${analysis.counts.chuaChac} · Không đạt ${analysis.counts.khongDat} · Điều kiện loại trực tiếp đang mở ${analysis.counts.eliminatingRisks}`;
  doc.text(countsLine, MARGIN + 14, y + 78);

  doc.setFont("NotoSans", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...INK);
  doc.text(`Khuyến nghị: ${ADVISORY_LABEL[analysis.advisory]}`, PAGE_W - MARGIN - 14, y + 30, {
    align: "right",
  });
  doc.setFont("NotoSans", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  const advLines = doc.splitTextToSize(ADVISORY_DESC[analysis.advisory], 190) as string[];
  doc.text(advLines, PAGE_W - MARGIN - 14, y + 44, { align: "right" });
  y += 112;

  // 1. Summary
  y = sectionTitle(doc, y, "1", "Tóm tắt & đánh giá tổng thể");
  y = paragraph(doc, tender.summary, y);
  y = paragraph(doc, analysis.summary, y, { color: MUTED });
  y = paragraph(doc, `Khuyến nghị của AI: ${analysis.advisoryReason}`, y);
  if (analysis.jointVentureNames.length > 0) {
    y = paragraph(doc, `Liên danh đang tính: ${analysis.jointVentureNames.join(", ")}.`, y, {
      color: MUTED,
    });
  }

  // 2. Requirements
  y = sectionTitle(doc, y, "2", "Yêu cầu và kết quả đối chiếu");
  const reqRows = analysis.results.map((result) => {
    const req = result.requirement;
    const cells = [
      req.code,
      req.title,
      LEVEL_LABEL[req.level].replace("Điều kiện ", "").replace("Tiêu chí ", ""),
      `Tr. ${req.page}`,
      STATUS_LABEL[result.status],
    ];
    if (settings.reportIncludeEvidence) cells.push(result.evidence);
    if (settings.reportIncludeCitations) {
      cells.push(`${req.section}${req.threshold ? ` · Ngưỡng: ${req.threshold}` : ""}`);
    }
    return cells;
  });
  const reqHead = ["Mã", "Yêu cầu", "Phân loại", "Trang", "Kết quả"];
  if (settings.reportIncludeEvidence) reqHead.push("Bằng chứng đối chiếu");
  if (settings.reportIncludeCitations) reqHead.push("Trích dẫn nguồn");

  autoTable(doc, {
    startY: y,
    head: [reqHead],
    body: reqRows,
    margin: { left: MARGIN, right: MARGIN, bottom: 52 },
    styles: {
      font: "NotoSans",
      fontStyle: "normal",
      fontSize: 7.4,
      cellPadding: 4,
      textColor: [26, 40, 62],
      lineColor: LINE,
      lineWidth: 0.4,
      valign: "top",
      overflow: "linebreak",
    },
    headStyles: {
      font: "NotoSans",
      fontStyle: "bold",
      fontSize: 7.4,
      fillColor: INK,
      textColor: [255, 255, 255],
    },
    columnStyles: {
      0: { cellWidth: 34 },
      1: { cellWidth: 118 },
      2: { cellWidth: 46 },
      3: { cellWidth: 34 },
      4: { cellWidth: 44 },
    },
    didParseCell: (data) => {
      if (data.section === "body" && data.column.index === 4) {
        const text = String(data.cell.raw);
        if (text === "Đạt") data.cell.styles.textColor = SUCCESS;
        else if (text === "Không đạt") data.cell.styles.textColor = DANGER;
        else data.cell.styles.textColor = WARNING;
        data.cell.styles.fontStyle = "bold";
      }
    },
  });
  y = lastY(doc, y) + 22;

  // 3. Gaps
  y = sectionTitle(doc, y, "3", "Khoảng trống và rủi ro");
  if (analysis.gaps.length === 0) {
    y = paragraph(doc, "Không còn khoảng trống: toàn bộ điều kiện đã được đáp ứng.", y, {
      color: SUCCESS,
    });
  } else if (settings.reportIncludeGaps) {
    autoTable(doc, {
      startY: y,
      head: [["Mã", "Khoảng trống", "Mức độ", "Nguyên nhân & ảnh hưởng"]],
      body: analysis.gaps.map((gap) => [
        gap.code,
        gap.title,
        gap.severity === "nghiem_trong"
          ? "Nghiêm trọng"
          : gap.severity === "cao"
            ? "Cao"
            : "Trung bình",
        `${gap.cause}\nẢnh hưởng: ${gap.impact}`,
      ]),
      margin: { left: MARGIN, right: MARGIN, bottom: 52 },
      styles: {
        font: "NotoSans",
        fontStyle: "normal",
        fontSize: 7.4,
        cellPadding: 4,
        textColor: [26, 40, 62],
        lineColor: LINE,
        lineWidth: 0.4,
        valign: "top",
        overflow: "linebreak",
      },
      headStyles: {
        font: "NotoSans",
        fontStyle: "bold",
        fontSize: 7.4,
        fillColor: INK,
        textColor: [255, 255, 255],
      },
      columnStyles: {
        0: { cellWidth: 34 },
        1: { cellWidth: 140 },
        2: { cellWidth: 60 },
      },
    });
    y = lastY(doc, y) + 22;
  }

  // 4. Recommendations
  y = sectionTitle(doc, y, "4", "Đề xuất xử lý của AI");
  if (analysis.recommendations.length === 0) {
    y = paragraph(doc, "Không còn đề xuất cần xử lý cho gói thầu này.", y, { color: MUTED });
  } else {
    autoTable(doc, {
      startY: y,
      head: [["Đề xuất", "Tác động ước tính", "Hành động tiếp theo"]],
      body: analysis.recommendations.map((rec) => [
        `${rec.title}\n${rec.reason}`,
        rec.estFit !== null
          ? `Fit ${analysis.fitScore} → ${rec.estFit} (${rec.estDelta !== null && rec.estDelta >= 0 ? "+" : ""}${rec.estDelta ?? 0})${rec.estVerdict ? ` · ${VERDICT_LABEL[rec.estVerdict]}` : ""}\nNỗ lực: ${rec.effort}`
          : `Không có hành động tự động\nNỗ lực: ${rec.effort}`,
        `${rec.nextStep}\nCần trước ${fmtDate(rec.dueDate)}`,
      ]),
      margin: { left: MARGIN, right: MARGIN, bottom: 52 },
      styles: {
        font: "NotoSans",
        fontStyle: "normal",
        fontSize: 7.4,
        cellPadding: 4,
        textColor: [26, 40, 62],
        lineColor: LINE,
        lineWidth: 0.4,
        valign: "top",
        overflow: "linebreak",
      },
      headStyles: {
        font: "NotoSans",
        fontStyle: "bold",
        fontSize: 7.4,
        fillColor: INK,
        textColor: [255, 255, 255],
      },
      columnStyles: {
        0: { cellWidth: 220 },
        1: { cellWidth: 110 },
      },
    });
    y = lastY(doc, y) + 22;
  }

  // 5. Recommendation & decision
  y = sectionTitle(doc, y, "5", "Khuyến nghị Bid/No-bid và quyết định");
  y = paragraph(
    doc,
    `Khuyến nghị của AI: ${ADVISORY_LABEL[analysis.advisory]} – ${ADVISORY_DESC[analysis.advisory]}.`,
    y,
    { bold: true },
  );
  y = paragraph(doc, analysis.advisoryReason, y, { color: MUTED });
  if (tender.decision) {
    y = paragraph(
      doc,
      `Quyết định của doanh nghiệp: ${DECISION_SHORT[tender.decision.decision]} – ${tender.decision.by}, lúc ${fmtDateTime(tender.decision.at)} (Fit Score tại thời điểm lưu: ${tender.decision.fitAt}).`,
      y,
      { bold: true },
    );
    if (tender.decision.note) {
      y = paragraph(doc, `Ghi chú: ${tender.decision.note}`, y, { color: MUTED });
    }
  } else {
    y = paragraph(
      doc,
      "Doanh nghiệp chưa lưu quyết định Bid/No-bid cho gói thầu này.",
      y,
      { color: MUTED },
    );
  }
  paragraph(
    doc,
    "Lưu ý: Báo cáo được sinh tự động từ dữ liệu demo của BidPilot AI. Kết luận đủ điều kiện không thay thế thẩm định pháp lý, thẩm định giá hoặc cam kết của doanh nghiệp.",
    y + 4,
    { size: 8, color: MUTED },
  );

  drawFooters(doc);
  doc.save(`BidPilot_BaoCao_${tender.code}.pdf`);
}

export async function exportPortfolioReport(
  state: BidPilotState,
  analyses: Record<string, TenderAnalysis>,
): Promise<void> {
  const doc = await createDoc();
  drawHeader(
    doc,
    "Báo cáo tổng hợp danh mục gói thầu",
    `${state.company.name} · ${Object.keys(analyses).length} gói đã phân tích · Xuất ngày ${fmtDate(DEMO_NOW_ISO)}`,
  );

  const ranked = Object.values(analyses).sort((a, b) => b.fitScore - a.fitScore);
  let y = 110;
  y = sectionTitle(doc, y, "1", "Xếp hạng danh mục theo Fit Score");

  autoTable(doc, {
    startY: y,
    head: [["#", "Gói thầu", "Giá trị", "Hạn nộp", "Fit", "Đáp ứng", "Khuyến nghị"]],
    body: ranked.map((analysis, index) => {
      const tender = state.tenders.find((t) => t.id === analysis.tenderId);
      return [
        String(index + 1),
        `${tender?.code ?? ""} – ${tender?.shortName ?? ""}`,
        tender ? fmtTY(tender.value) : "—",
        tender ? fmtDate(tender.deadline) : "—",
        String(analysis.fitScore),
        VERDICT_LABEL[analysis.verdict],
        ADVISORY_LABEL[analysis.advisory],
      ];
    }),
    margin: { left: MARGIN, right: MARGIN, bottom: 52 },
    styles: {
      font: "NotoSans",
      fontStyle: "normal",
      fontSize: 8,
      cellPadding: 5,
      textColor: [26, 40, 62],
      lineColor: LINE,
      lineWidth: 0.4,
      valign: "top",
    },
    headStyles: {
      font: "NotoSans",
      fontStyle: "bold",
      fontSize: 8,
      fillColor: INK,
      textColor: [255, 255, 255],
    },
    columnStyles: {
      0: { cellWidth: 20 },
      1: { cellWidth: 180 },
      2: { cellWidth: 58 },
      3: { cellWidth: 60 },
      4: { cellWidth: 34 },
      5: { cellWidth: 58 },
      6: { cellWidth: 90 },
    },
  });
  y = lastY(doc, y) + 24;

  y = sectionTitle(doc, y, "2", "Khuyến nghị theo từng gói");
  for (const analysis of ranked) {
    const tender = state.tenders.find((t) => t.id === analysis.tenderId);
    if (!tender) continue;
    y = ensureSpace(doc, y, 70);
    y = paragraph(
      doc,
      `${tender.code} · ${tender.shortName} – ${ADVISORY_LABEL[analysis.advisory]} (Fit ${analysis.fitScore}/100)`,
      y,
      { bold: true, size: 9.5 },
    );
    y = paragraph(doc, analysis.advisoryReason, y, { size: 8.5, color: MUTED });
    y += 6;
  }

  paragraph(
    doc,
    "Lưu ý: Báo cáo tổng hợp phục vụ trình diễn, dựa trên dữ liệu demo và không thay thế quyết định của người có thẩm quyền.",
    y,
    { size: 8, color: MUTED },
  );

  drawFooters(doc);
  doc.save(`BidPilot_BaoCaoTongHop_${fmtDate(DEMO_NOW_ISO).replace(/\//g, "")}.pdf`);
}

export async function exportCompanyReport(state: BidPilotState): Promise<void> {
  const doc = await createDoc();
  const { company, settings } = state;
  drawHeader(
    doc,
    `Báo cáo năng lực – ${company.name}`,
    `Mã số doanh nghiệp ${company.taxCode} · ${company.field} · Xuất ngày ${fmtDate(DEMO_NOW_ISO)}`,
  );

  let y = 110;
  y = sectionTitle(doc, y, "1", "Thông tin doanh nghiệp");
  y = paragraph(doc, company.description, y);
  y = infoGrid(doc, y, [
    [
      { label: "Người đại diện", value: company.representative },
      { label: "Địa bàn hoạt động", value: company.region },
      { label: "Nhân sự", value: `${company.employees} người` },
    ],
  ]);

  y = sectionTitle(doc, y, "2", "Chứng chỉ và giấy phép");
  autoTable(doc, {
    startY: y,
    head: [["Chứng chỉ", "Hạng", "Số hiệu", "Hiệu lực đến", "Trạng thái"]],
    body: company.certificates.map((cert) => {
      const valid = isStillValid(cert.expiryDate, DEMO_NOW_ISO);
      return [
        cert.name,
        cert.rank ? RANK_LABEL[cert.rank] : "—",
        cert.number,
        fmtDate(cert.expiryDate),
        valid ? "Còn hiệu lực" : "Hết hạn",
      ];
    }),
    margin: { left: MARGIN, right: MARGIN, bottom: 52 },
    styles: {
      font: "NotoSans",
      fontStyle: "normal",
      fontSize: 7.6,
      cellPadding: 4,
      textColor: [26, 40, 62],
      lineColor: LINE,
      lineWidth: 0.4,
      valign: "top",
      overflow: "linebreak",
    },
    headStyles: {
      font: "NotoSans",
      fontStyle: "bold",
      fontSize: 7.6,
      fillColor: INK,
      textColor: [255, 255, 255],
    },
    columnStyles: {
      0: { cellWidth: 220 },
      1: { cellWidth: 52 },
      2: { cellWidth: 80 },
      3: { cellWidth: 66 },
      4: { cellWidth: 70 },
    },
  });
  y = lastY(doc, y) + 22;

  y = sectionTitle(doc, y, "3", "Dự án và hợp đồng đã thực hiện");
  autoTable(doc, {
    startY: y,
    head: [["Dự án", "Lĩnh vực", "Giá trị", "Thời gian", "Vai trò"]],
    body: company.projects.map((project) => [
      `${project.name}\n${project.client}`,
      project.sector,
      fmtTY(project.value),
      `${project.startYear}–${project.endYear ?? "nay"}`,
      project.role,
    ]),
    margin: { left: MARGIN, right: MARGIN, bottom: 52 },
    styles: {
      font: "NotoSans",
      fontStyle: "normal",
      fontSize: 7.6,
      cellPadding: 4,
      textColor: [26, 40, 62],
      lineColor: LINE,
      lineWidth: 0.4,
      valign: "top",
      overflow: "linebreak",
    },
    headStyles: {
      font: "NotoSans",
      fontStyle: "bold",
      fontSize: 7.6,
      fillColor: INK,
      textColor: [255, 255, 255],
    },
    columnStyles: { 0: { cellWidth: 220 }, 1: { cellWidth: 60 }, 2: { cellWidth: 56 }, 3: { cellWidth: 60 }, 4: { cellWidth: 92 } },
  });
  y = lastY(doc, y) + 22;

  y = sectionTitle(doc, y, "4", "Nhân sự chủ chốt");
  autoTable(doc, {
    startY: y,
    head: [["Họ tên", "Vị trí", "Kinh nghiệm", "Chứng chỉ hành nghề"]],
    body: company.personnel.map((person) => [
      person.name,
      person.role,
      `${person.yearsExperience} năm`,
      person.certificate
        ? `${person.certificate.name} – HH ${fmtDate(person.certificate.expiryDate ?? "")}`
        : "Chưa có trong hồ sơ",
    ]),
    margin: { left: MARGIN, right: MARGIN, bottom: 52 },
    styles: {
      font: "NotoSans",
      fontStyle: "normal",
      fontSize: 7.6,
      cellPadding: 4,
      textColor: [26, 40, 62],
      lineColor: LINE,
      lineWidth: 0.4,
      valign: "top",
      overflow: "linebreak",
    },
    headStyles: {
      font: "NotoSans",
      fontStyle: "bold",
      fontSize: 7.6,
      fillColor: INK,
      textColor: [255, 255, 255],
    },
    columnStyles: { 0: { cellWidth: 120 }, 1: { cellWidth: 140 }, 2: { cellWidth: 62 }, 3: { cellWidth: 166 } },
  });
  y = lastY(doc, y) + 22;

  y = sectionTitle(doc, y, "5", "Năng lực tài chính");
  autoTable(doc, {
    startY: y,
    head: [["Năm", "Doanh thu thuần", "Lợi nhuận", "Vốn chủ sở hữu", "Hệ số thanh toán nhanh"]],
    body: company.financials.map((row) => [
      String(row.year),
      fmtVND(row.revenue),
      fmtVND(row.profit),
      fmtVND(row.equity),
      row.quickRatio.toFixed(2),
    ]),
    margin: { left: MARGIN, right: MARGIN, bottom: 52 },
    styles: {
      font: "NotoSans",
      fontStyle: "normal",
      fontSize: 8,
      cellPadding: 4,
      textColor: [26, 40, 62],
      lineColor: LINE,
      lineWidth: 0.4,
    },
    headStyles: {
      font: "NotoSans",
      fontStyle: "bold",
      fontSize: 8,
      fillColor: INK,
      textColor: [255, 255, 255],
    },
  });
  y = lastY(doc, y) + 20;

  paragraph(
    doc,
    `Hạn mức bảo lãnh: ${fmtTY(company.credit.limit)} tại ${company.credit.bank}. ${company.credit.note} Ngưỡng cảnh báo hết hạn chứng chỉ: ${settings.certWarningDays} ngày.`,
    y,
    { size: 8.5, color: MUTED },
  );
  paragraph(
    doc,
    "Lưu ý: Báo cáo năng lực được tổng hợp từ hồ sơ demo – cần đối chiếu bản gốc tài liệu trước khi sử dụng.",
    y + 26,
    { size: 8, color: MUTED },
  );

  drawFooters(doc);
  doc.save(`BidPilot_BaoCaoNangLuc_${company.taxCode.replace(/\s/g, "")}.pdf`);
}

export function downloadJSON(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function certStatusLabel(expiryDate: string, warningDays: number): string {
  if (!isStillValid(expiryDate, DEMO_NOW_ISO)) return "Hết hạn";
  const days = Math.round(
    (new Date(expiryDate).getTime() - new Date(DEMO_NOW_ISO).getTime()) / 86_400_000,
  );
  return days <= warningDays ? `Sắp hết hạn (${days} ngày)` : "Còn hiệu lực";
}
