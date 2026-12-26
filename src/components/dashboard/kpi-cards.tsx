import { Card } from "@/components/ui/card";
import { InfoHint } from "@/components/shared/ui-bits";
import { cn } from "@/lib/utils";
import { fmtTY } from "@/lib/format";
import type { PortfolioStats } from "@/lib/portfolio";

function KpiTile({
  label,
  hint,
  value,
  unit,
  feature = false,
}: {
  label: string;
  hint: string;
  value: string;
  unit?: string;
  feature?: boolean;
}) {
  return (
    <Card
      className={cn(
        "gap-2.5 px-4 py-4",
        feature && "border-transparent bg-ink text-white ring-ink",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={cn(
            "text-[12.5px] leading-snug font-medium",
            feature ? "text-white/70" : "text-muted-foreground",
          )}
        >
          {label}
        </span>
        <InfoHint
          label={hint}
          className={cn(
            feature && "text-white/50 hover:bg-white/10 hover:text-white",
          )}
        >
          {hint}
        </InfoHint>
      </div>
      <p
        className={cn(
          "font-mono text-[26px] leading-none font-semibold tracking-tight tabular",
          feature ? "text-white" : "text-foreground",
        )}
      >
        {value}
        {unit && (
          <span
            className={cn(
              "ml-1 font-sans text-[13px] font-medium",
              feature ? "text-white/70" : "text-muted-foreground",
            )}
          >
            {unit}
          </span>
        )}
      </p>
    </Card>
  );
}

export function KpiCards({ stats }: { stats: PortfolioStats }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      <KpiTile
        label="Gói thầu đang theo dõi"
        hint="Toàn bộ gói thầu trong Danh mục, bao gồm cả gói chưa phân tích hoặc đang lỗi đọc tệp."
        value={String(stats.totalTenders)}
        unit="gói"
      />
      <KpiTile
        label="Khả năng đáp ứng tốt"
        hint="Gói đạt toàn bộ điều kiện bắt buộc, hoặc chỉ còn tối đa 01 điều kiện cần xác minh."
        value={String(stats.wellCovered)}
        unit="gói"
      />
      <KpiTile
        label="Cần bổ sung năng lực"
        hint="Gói có ít nhất một điều kiện bắt buộc hoặc loại trực tiếp chưa được đáp ứng theo hồ sơ hiện có."
        value={String(stats.needsCapability)}
        unit="gói"
      />
      <KpiTile
        label="Nguy cơ bị loại"
        hint="Gói có ít nhất một điều kiện loại trực tiếp chưa đạt hoặc chưa xác minh – hồ sơ có thể bị loại ở bước hợp lệ."
        value={String(stats.riskCount)}
        unit="gói"
      />
      <KpiTile
        label="Tổng giá trị cơ hội"
        hint={`Tổng giá gói thầu của các gói đang theo dõi. Cơ hội khả thi: ${fmtTY(stats.feasibleValue)} (không gồm gói NO-BID).`}
        value={fmtTY(stats.totalValue, 0).replace(" tỷ", "")}
        unit="tỷ ₫"
        feature
      />
    </div>
  );
}
