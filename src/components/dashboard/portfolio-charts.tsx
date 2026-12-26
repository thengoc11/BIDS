"use client";

import { Cell, Pie, PieChart, Bar, BarChart, XAxis, YAxis } from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { StatusBadge } from "@/components/shared/status";
import { cn } from "@/lib/utils";
import { daysFromNow, fmtDate, fmtTY } from "@/lib/format";
import type {
  BidPilotState,
  Status,
  TenderAnalysis,
} from "@/lib/types";
import type { PortfolioStats } from "@/lib/portfolio";

const DONUT_CONFIG: ChartConfig = {
  dat: { label: "Đạt", color: "var(--success)" },
  chua_chac: { label: "Chưa chắc", color: "var(--warning)" },
  khong_dat: { label: "Không đạt", color: "var(--danger)" },
  pending: { label: "Chờ phân tích", color: "var(--border)" },
};

const SECTOR_CONFIG: ChartConfig = {
  count: { label: "Số gói thầu", color: "var(--chart-1)" },
};

export function PortfolioCharts({
  stats,
  state,
  analyses,
}: {
  stats: PortfolioStats;
  state: BidPilotState;
  analyses: Record<string, TenderAnalysis>;
}) {
  const donutData: { key: Status | "pending"; value: number; fill: string }[] = [
    { key: "dat", value: stats.verdictCounts.dat, fill: "var(--success)" },
    { key: "chua_chac", value: stats.verdictCounts.chua_chac, fill: "var(--warning)" },
    { key: "khong_dat", value: stats.verdictCounts.khong_dat, fill: "var(--danger)" },
    { key: "pending", value: stats.verdictCounts.pending, fill: "var(--border)" },
  ];
  const donutTotal = donutData.reduce((sum, item) => sum + item.value, 0);
  const sectorData = stats.bySector.map((row) => ({
    sector: row.sector,
    count: row.count,
    value: row.value,
  }));

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="gap-3">
        <CardHeader>
          <CardTitle className="text-[15px] font-semibold">
            Trạng thái đủ điều kiện
          </CardTitle>
          <CardDescription className="text-[12.5px]">
            Phán quyết AI theo từng gói đã đối chiếu hồ sơ năng lực.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="relative mx-auto h-44 w-full max-w-[220px]">
            <ChartContainer
              config={DONUT_CONFIG}
              className="aspect-auto h-full w-full"
              initialDimension={{ width: 220, height: 176 }}
            >
              <PieChart>
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent hideLabel nameKey="key" />}
                />
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="key"
                  innerRadius={58}
                  outerRadius={82}
                  paddingAngle={2}
                  strokeWidth={2}
                >
                  {donutData.map((item) => (
                    <Cell key={item.key} fill={item.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-2xl leading-none font-semibold tabular text-foreground">
                {donutTotal}
              </span>
              <span className="mt-1 text-[11px] text-muted-foreground">gói thầu</span>
            </div>
          </div>
          <ul className="flex flex-col gap-1.5">
            {donutData.map((item) => (
              <li key={item.key} className="flex items-center gap-2 text-[12.5px]">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: item.fill }}
                  aria-hidden
                />
                <span className="flex-1 text-muted-foreground">
                  {DONUT_CONFIG[item.key].label}
                </span>
                <span className="font-mono font-medium tabular text-foreground">
                  {item.value}
                </span>
                <span className="w-10 text-right font-mono text-[11px] tabular text-muted-foreground">
                  {donutTotal ? Math.round((item.value / donutTotal) * 100) : 0}%
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="gap-3">
        <CardHeader>
          <CardTitle className="text-[15px] font-semibold">Phân bố theo lĩnh vực</CardTitle>
          <CardDescription className="text-[12.5px]">
            Số gói thầu và tổng giá trị theo từng lĩnh vực.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <ChartContainer
            config={SECTOR_CONFIG}
            className="aspect-auto h-[150px] w-full"
            initialDimension={{ width: 320, height: 150 }}
          >
            <BarChart
              data={sectorData}
              layout="vertical"
              margin={{ top: 0, right: 12, bottom: 0, left: 0 }}
            >
              <XAxis type="number" hide allowDecimals={false} domain={[0, "dataMax + 1"]} />
              <YAxis
                type="category"
                dataKey="sector"
                width={80}
                tickLine={false}
                axisLine={false}
                tickMargin={6}
                tick={{ fontSize: 12 }}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent hideLabel />}
              />
              <Bar dataKey="count" fill="var(--color-count)" radius={[0, 4, 4, 0]} barSize={18} />
            </BarChart>
          </ChartContainer>
          <ul className="flex flex-col gap-1.5 border-t border-border pt-3">
            {stats.bySector.map((row) => (
              <li key={row.sector} className="flex items-center gap-2 text-[12.5px]">
                <span className="flex-1 text-muted-foreground">{row.sector}</span>
                <span className="font-mono tabular text-foreground">{row.count} gói</span>
                <span className="w-20 text-right font-mono text-[11px] tabular text-muted-foreground">
                  {fmtTY(row.value, 0)}
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="gap-3">
        <CardHeader>
          <CardTitle className="text-[15px] font-semibold">Hạn đóng thầu sắp tới</CardTitle>
          <CardDescription className="text-[12.5px]">
            Thứ tự theo thời gian – ưu tiên xử lý các gói gần hạn.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {stats.deadlines.length === 0 ? (
            <p className="text-[12.5px] text-muted-foreground">
              Chưa có gói thầu nào trong danh mục.
            </p>
          ) : (
            <ol className="flex flex-col">
              {stats.deadlines.map((tender, index) => {
                const analysis = analyses[tender.id];
                const days = daysFromNow(tender.deadline);
                const isLast = index === stats.deadlines.length - 1;
                const date = fmtDate(tender.deadline).split("/");
                return (
                  <li key={tender.id} className="flex gap-3">
                    <div className="w-11 shrink-0 pt-0.5 text-right">
                      <p className="font-mono text-[15px] leading-none font-semibold tabular text-foreground">
                        {date[0]}
                      </p>
                      <p className="mt-1 font-mono text-[10px] tracking-wide uppercase text-muted-foreground">
                        Th{date[1]}
                      </p>
                    </div>
                    <div className="relative flex w-3 shrink-0 justify-center">
                      {!isLast && (
                        <span className="absolute top-3 -bottom-1 w-px bg-border" aria-hidden />
                      )}
                      <span
                        className={cn(
                          "relative mt-1.5 size-2 rounded-full ring-4 ring-card",
                          analysis?.verdict === "dat"
                            ? "bg-success"
                            : analysis?.verdict === "khong_dat"
                              ? "bg-danger"
                              : analysis?.verdict === "chua_chac"
                                ? "bg-warning"
                                : "bg-muted-foreground/40",
                        )}
                        aria-hidden
                      />
                    </div>
                    <div className={cn("min-w-0 flex-1", !isLast && "pb-4")}>
                      <p className="truncate text-[13px] leading-snug font-medium text-foreground">
                        {tender.shortName}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted-foreground">
                        <span className="font-mono">{tender.code}</span>
                        <span aria-hidden>·</span>
                        <span
                          className={cn(
                            days <= 14 && "font-medium text-warning-ink",
                            days <= 7 && "text-danger-ink",
                          )}
                        >
                          còn {days} ngày
                        </span>
                        {analysis && <StatusBadge status={analysis.verdict} compact />}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          {state.settings.deadlineReminderDays > 0 && (
            <p className="mt-2 border-t border-border pt-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
              Cảnh báo hạn nộp được bật trước {state.settings.deadlineReminderDays} ngày trong
              Cài đặt.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
