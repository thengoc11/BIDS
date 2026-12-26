import { classifyPortfolio } from "./engine";
import { SECTORS } from "./constants";
import { fmtTY } from "./format";
import type {
  Advisory,
  BidPilotState,
  Sector,
  Status,
  Tender,
  TenderAnalysis,
} from "./types";

export interface PortfolioStats {
  totalTenders: number;
  pendingCount: number;
  analyzedCount: number;
  wellCovered: number;
  needsCapability: number;
  riskCount: number;
  openEliminatingGaps: number;
  totalValue: number;
  feasibleValue: number;
  advisoryCounts: Record<Advisory, number>;
  verdictCounts: Record<Status | "pending", number>;
  bySector: { sector: Sector; count: number; value: number }[];
  deadlines: Tender[];
  topTenderId?: string;
  headline: string;
  headlineDetail: string;
}

export function computePortfolio(
  state: BidPilotState,
  analyses: Record<string, TenderAnalysis>,
  ranked: TenderAnalysis[],
): PortfolioStats {
  const analyzed = Object.values(analyses);
  const pendingCount = state.tenders.filter(
    (t) => t.status === "cho_phan_tich" || t.status === "dang_phan_tich" || t.status === "loi",
  ).length;

  const wellCovered = analyzed.filter((a) => classifyPortfolio(a).wellCovered).length;
  const needsCapability = analyzed.filter((a) => classifyPortfolio(a).needsCapability).length;
  const riskCount = analyzed.filter((a) => classifyPortfolio(a).disqualificationRisk).length;
  const openEliminatingGaps = analyzed.reduce(
    (sum, a) => sum + a.gaps.filter((g) => g.level === "loai_truc_tiep").length,
    0,
  );

  const totalValue = state.tenders
    .filter((t) => t.status !== "loi")
    .reduce((sum, t) => sum + t.value, 0);
  const feasibleValue = analyzed
    .filter((a) => a.advisory !== "no_bid")
    .reduce((sum, a) => {
      const t = state.tenders.find((x) => x.id === a.tenderId);
      return sum + (t?.value ?? 0);
    }, 0);

  const advisoryCounts: Record<Advisory, number> = {
    bid: analyzed.filter((a) => a.advisory === "bid").length,
    conditional: analyzed.filter((a) => a.advisory === "conditional").length,
    no_bid: analyzed.filter((a) => a.advisory === "no_bid").length,
  };

  const verdictCounts: Record<Status | "pending", number> = {
    dat: analyzed.filter((a) => a.verdict === "dat").length,
    chua_chac: analyzed.filter((a) => a.verdict === "chua_chac").length,
    khong_dat: analyzed.filter((a) => a.verdict === "khong_dat").length,
    pending: pendingCount,
  };

  const bySector = SECTORS.map((sector) => {
    const tenders = state.tenders.filter((t) => t.sector === sector);
    return {
      sector,
      count: tenders.length,
      value: tenders.reduce((sum, t) => sum + t.value, 0),
    };
  });

  const deadlines = [...state.tenders]
    .filter((t) => t.status !== "loi")
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());

  const top = ranked[0];
  const topTender = top ? state.tenders.find((t) => t.id === top.tenderId) : undefined;

  let headline = "Chưa có gói thầu nào được phân tích";
  let headlineDetail =
    "Tải lên hồ sơ mời thầu để AI bóc tách điều kiện, đối chiếu năng lực và xếp hạng danh mục.";

  if (top && topTender) {
    const suffix =
      top.verdict === "dat"
        ? "– đủ điều kiện để chuyển sang chuẩn bị hồ sơ dự thầu."
        : top.verdict === "khong_dat"
          ? `– nhưng vẫn còn ${top.gaps.length} khoảng trống cần xử lý trước khi nộp.`
          : `– chỉ còn ${top.gaps.length} điều kiện cần xác minh để chạm ngưỡng ĐẠT.`;
    headline = `${topTender.code} dẫn đầu danh mục với Fit Score ${top.fitScore}/100 ${suffix}`;
    headlineDetail = `AI đã đối chiếu ${analyzed.length} gói thầu với hồ sơ năng lực: ${advisoryCounts.bid} gói nên tham gia, ${advisoryCounts.conditional} gói chỉ nên tham gia khi xử lý được điều kiện còn thiếu, ${advisoryCounts.no_bid} gói nên bỏ qua. Giá trị nên ưu tiên: ${fmtTY(feasibleValue)}.`;
  }

  return {
    totalTenders: state.tenders.length,
    pendingCount,
    analyzedCount: analyzed.length,
    wellCovered,
    needsCapability,
    riskCount,
    openEliminatingGaps,
    totalValue,
    feasibleValue,
    advisoryCounts,
    verdictCounts,
    bySector,
    deadlines,
    topTenderId: top?.tenderId,
    headline,
    headlineDetail,
  };
}

export function fitTone(score: number): string {
  if (score >= 80) return "bg-success";
  if (score >= 65) return "bg-primary";
  if (score >= 50) return "bg-warning";
  return "bg-danger";
}
