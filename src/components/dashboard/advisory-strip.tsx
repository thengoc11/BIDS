import Link from "next/link";
import { ArrowUpRight }
from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionLabel } from "@/components/shared/ui-bits";
import { DEMO_NOW_ISO, fmtDate } from "@/lib/format";
import type { PortfolioStats } from "@/lib/portfolio";

export function AdvisoryStrip({ stats }: { stats: PortfolioStats }) {
  const ledger = [
    { label: "BID", value: stats.advisoryCounts.bid, hint: "Nên tham gia" },
    {
      label: "CÓ ĐIỀU KIỆN",
      value: stats.advisoryCounts.conditional,
      hint: "Chỉ tham gia khi xử lý được điều kiện còn thiếu",
    },
    { label: "NO-BID", value: stats.advisoryCounts.no_bid, hint: "Không nên theo đuổi" },
  ];

  return (
    <section
      aria-label="Đánh giá danh mục của AI"
      className="relative overflow-hidden rounded-xl bg-ink px-5 py-5 text-white sm:px-7 sm:py-6"
    >
      <div className="hairline-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="min-w-0">
          <SectionLabel className="text-white/50">
            Đánh giá danh mục · {fmtDate(DEMO_NOW_ISO)} · {stats.analyzedCount} gói đã phân tích
          </SectionLabel>
          <h2 className="mt-2.5 max-w-3xl text-[21px] leading-snug font-semibold tracking-tight text-balance text-white sm:text-[23px]">
            {stats.headline}
          </h2>
          <p className="mt-2 max-w-3xl text-[13.5px] leading-relaxed text-pretty text-white/65">
            {stats.headlineDetail}
          </p>

          <dl className="mt-5 flex flex-wrap items-stretch gap-x-0 gap-y-3">
            {ledger.map((item, index) => (
              <div
                key={item.label}
                className={
                  index === 0
                    ? "pr-6"
                    : "border-l border-white/10 px-6"
                }
                title={item.hint}
              >
                <dt className="font-mono text-[10px] tracking-[0.14em] text-white/50 uppercase">
                  {item.label}
                </dt>
                <dd className="mt-1 font-mono text-xl leading-none font-semibold tabular text-white">
                  {item.value}
                  <span className="ml-1.5 font-sans text-[11px] font-normal text-white/50">
                    gói
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {stats.topTenderId && (
          <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
            <Button
              render={<Link href={`/tenders/${stats.topTenderId}`} />}
              nativeButton={false}
              className="bg-white text-ink hover:bg-white/90"
              size="lg"
            >
              Mở gói ưu tiên
              <ArrowUpRight data-icon="inline-end" />
            </Button>
            <p className="text-[11.5px] text-white/55">
              Xem phán quyết, khoảng trống và đề xuất xử lý
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
