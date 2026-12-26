import {
  ArrowRight,
  CheckCircle2,
  CircleHelp,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdvisoryBadge } from "@/components/shared/status";
import { InfoHint, ScoreMeter, SectionLabel } from "@/components/shared/ui-bits";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";
import type { Tender, TenderAnalysis } from "@/lib/types";

function VerdictGlyph({ verdict }: { verdict: TenderAnalysis["verdict"] }) {
  if (verdict === "dat") return <CheckCircle2 className="size-8 text-[#7fe0b0]" aria-hidden />;
  if (verdict === "khong_dat") return <XCircle className="size-8 text-[#ff9d94]" aria-hidden />;
  return <CircleHelp className="size-8 text-[#f6c56b]" aria-hidden />;
}

const VERDICT_TEXT: Record<TenderAnalysis["verdict"], string> = {
  dat: "Đạt",
  khong_dat: "Không đạt",
  chua_chac: "Chưa chắc",
};

export function DecisionBand({
  tender,
  analysis,
  onOpenTab,
}: {
  tender: Tender;
  analysis: TenderAnalysis;
  onOpenTab: (tab: "requirements" | "gaps" | "recommendations" | "decision") => void;
}) {
  const nonScoring = analysis.counts.total - analysis.counts.scoring;
  const ctxAvg = Math.round(
    (analysis.fitComponents.sector +
      analysis.fitComponents.capacity +
      analysis.fitComponents.timeline) /
      3,
  );

  const verdictSentence =
    analysis.verdict === "dat"
      ? `Toàn bộ ${nonScoring} điều kiện bắt buộc và loại trực tiếp đã được đối chiếu và đáp ứng theo hồ sơ năng lực hiện tại.`
      : analysis.verdict === "khong_dat"
        ? `Còn ${analysis.counts.khongDat} điều kiện chưa đáp ứng${analysis.counts.eliminatingRisks > 0 ? `, trong đó ${analysis.counts.eliminatingRisks} điều kiện loại trực tiếp` : ""}. Hồ sơ có nguy cơ bị loại nếu không xử lý trước ${fmtDate(tender.deadline)}.`
        : `Còn ${analysis.counts.chuaChac} điều kiện cần xác minh hoặc bổ sung trước khi kết luận. Chưa có điều kiện nào bị đánh giá là không đạt.`;

  const ledger = [
    { label: "Đạt", value: analysis.counts.dat, dot: "bg-[#7fe0b0]" },
    { label: "Chưa chắc", value: analysis.counts.chuaChac, dot: "bg-[#f6c56b]" },
    { label: "Không đạt", value: analysis.counts.khongDat, dot: "bg-[#ff9d94]" },
    {
      label: "Loại trực tiếp đang mở",
      value: analysis.counts.eliminatingRisks,
      dot: analysis.counts.eliminatingRisks > 0 ? "bg-[#ff9d94]" : "bg-white/40",
    },
  ];

  return (
    <section
      aria-label="Phán quyết đủ điều kiện"
      className="relative overflow-hidden rounded-xl bg-ink text-white"
    >
      <div className="hairline-grid pointer-events-none absolute inset-0 opacity-50" aria-hidden />
      <div className="relative grid gap-7 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col">
          <SectionLabel className="text-white/50">
            Phán quyết đủ điều kiện · {nonScoring} điều kiện đã đối chiếu
          </SectionLabel>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <VerdictGlyph verdict={analysis.verdict} />
            <p className="text-[36px] leading-none font-semibold tracking-tight sm:text-[42px]">
              {VERDICT_TEXT[analysis.verdict]}
            </p>
            {analysis.jointVentureNames.length > 0 && (
              <span className="rounded-md bg-white/10 px-2 py-1 text-[11.5px] text-white/75">
                Đã tính liên danh: {analysis.jointVentureNames.join(", ")}
              </span>
            )}
          </div>

          <p className="mt-3 max-w-2xl text-[13.5px] leading-relaxed text-pretty text-white/75">
            {verdictSentence}
          </p>

          <div className="mt-5 border-t border-white/10 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10.5px] tracking-[0.14em] text-white/50 uppercase">
                Khuyến nghị của AI
              </span>
              <AdvisoryBadge
                advisory={analysis.advisory}
                className="border-white/20 bg-white/10 text-white"
              />
            </div>
            <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-pretty text-white/70">
              {analysis.advisoryReason}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {analysis.recommendations.length > 0 ? (
              <Button
                variant="secondary"
                className="bg-white text-ink hover:bg-white/90"
                onClick={() => onOpenTab("recommendations")}
              >
                Xem {analysis.recommendations.length} đề xuất xử lý
                <ArrowRight data-icon="inline-end" />
              </Button>
            ) : (
              <Button
                variant="secondary"
                className="bg-white text-ink hover:bg-white/90"
                onClick={() => onOpenTab("decision")}
              >
                Ra quyết định Bid/No-bid
                <ArrowRight data-icon="inline-end" />
              </Button>
            )}
            <Button
              variant="outline"
              className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
              onClick={() => onOpenTab("gaps")}
            >
              <ShieldAlert data-icon="inline-start" />
              Khoảng trống & rủi ro ({analysis.gaps.length})
            </Button>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-5 rounded-lg border border-white/10 bg-white/[0.04] p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-5">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[12px] font-medium text-white/65">Fit Score</span>
                <InfoHint
                  label="Fit Score = 55% mức đáp ứng điều kiện + 35% độ phù hợp bối cảnh (lĩnh vực, quy mô so với doanh thu, thời gian chuẩn bị) + 10% độ tin cậy dữ liệu trích xuất. Fit Score càng cao thì gói càng nên được ưu tiên nguồn lực, nhưng không thay thế phán quyết đủ điều kiện."
                  className="text-white/40 hover:bg-white/10 hover:text-white"
                />
              </div>
              <p className="mt-1 font-mono text-[40px] leading-none font-semibold tracking-tight tabular">
                {analysis.fitScore}
                <span className="ml-1 font-sans text-sm font-normal text-white/45">/100</span>
              </p>
              <ScoreMeter
                value={analysis.fitScore}
                className="mt-2.5 bg-white/15"
                fillClassName="bg-white"
                label="Fit Score"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[12px] font-medium text-white/65">
                  Điểm đáp ứng điều kiện
                </span>
                <InfoHint
                  label="Tỷ lệ điều kiện đã đáp ứng, có trọng số: điều kiện loại trực tiếp ×3, điều kiện bắt buộc ×2. Điều kiện “Chưa chắc” chỉ được tính 25%."
                  className="text-white/40 hover:bg-white/10 hover:text-white"
                />
              </div>
              <p className="mt-1 font-mono text-[40px] leading-none font-semibold tracking-tight tabular">
                {analysis.eligibilityScore}
                <span className="ml-1 font-sans text-sm font-normal text-white/45">/100</span>
              </p>
              <ScoreMeter
                value={analysis.eligibilityScore}
                className="mt-2.5 bg-white/15"
                fillClassName="bg-[#8fb0ff]"
                label="Điểm đáp ứng điều kiện"
              />
            </div>
          </div>

          <div className="border-t border-white/10 pt-3">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
              {ledger.map((item) => (
                <div key={item.label} className="flex items-start gap-2">
                  <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", item.dot)} aria-hidden />
                  <div className="min-w-0">
                    <dt className="text-[11px] leading-tight text-white/55">{item.label}</dt>
                    <dd className="mt-0.5 font-mono text-[17px] leading-none font-semibold tabular">
                      {item.value}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/10 pt-3 font-mono text-[11px] text-white/50">
            <span>Điều kiện {analysis.fitComponents.eligibility}</span>
            <span>Bối cảnh {ctxAvg}</span>
            <span>Dữ liệu {analysis.fitComponents.dataConfidence}</span>
            <button
              type="button"
              onClick={() => onOpenTab("decision")}
              className="ml-auto font-sans text-[11.5px] text-white/65 underline underline-offset-2 hover:text-white"
            >
              Cơ sở tính điểm
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
