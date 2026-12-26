"use client";

import { useMemo, useState } from "react";
import { Bar, BarChart, Cell, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { FileDown, History, Scale, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { AdvisoryBadge, StatusBadge } from "@/components/shared/status";
import { DemoNote, ScoreMeter, SectionLabel } from "@/components/shared/ui-bits";
import { cn } from "@/lib/utils";
import { useBidPilot } from "@/lib/store";
import { CERT_TYPE_LABEL, RANK_LABEL, STATUS_LABEL } from "@/lib/constants";
import { DEMO_NOW_ISO, daysFromNow, fmtDate, fmtDateTime, fmtTY, isStillValid } from "@/lib/format";
import { fitTone } from "@/lib/portfolio";
import {
  exportCompanyReport,
  exportPortfolioReport,
  exportTenderReport,
} from "@/lib/report-export";
import type { TenderAnalysis } from "@/lib/types";

const FIT_CHART_CONFIG: ChartConfig = {
  fit: { label: "Fit Score", color: "var(--chart-1)" },
};

const KIND_LABEL: Record<string, string> = {
  initial: "Phân tích HSMT",
  reevaluate: "Đánh giá lại",
  fix: "Cập nhật hồ sơ",
};

export function ReportsView() {
  const { state, analyses, ranked } = useBidPilot();
  const { company, history, decisions, settings } = state;
  const [selected, setSelected] = useState<string[]>(() => ranked.slice(0, 4).map((a) => a.tenderId));
  const [busy, setBusy] = useState<string | null>(null);

  const sortedHistory = useMemo(
    () => [...history].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()),
    [history],
  );

  const compared = selected
    .map((id) => analyses[id])
    .filter((a): a is TenderAnalysis => Boolean(a));

  const runExport = async (key: string, job: () => Promise<void>, label: string) => {
    setBusy(key);
    try {
      await job();
      toast.success("Đã tạo báo cáo PDF", { description: label });
    } catch (error) {
      toast.error("Không tạo được báo cáo", {
        description: error instanceof Error ? error.message : "Vui lòng thử lại.",
      });
    } finally {
      setBusy(null);
    }
  };

  const sectors = useMemo(() => {
    const map = new Map<string, { count: number; value: number }>();
    for (const project of company.projects) {
      const current = map.get(project.sector) ?? { count: 0, value: 0 };
      map.set(project.sector, {
        count: current.count + 1,
        value: current.value + project.value,
      });
    }
    return Array.from(map.entries());
  }, [company.projects]);

  const maxSectorValue = Math.max(...sectors.map(([, v]) => v.value), 1);
  const financials = [...company.financials].sort((a, b) => a.year - b.year);
  const validCerts = company.certificates.filter((c) => isStillValid(c.expiryDate, DEMO_NOW_ISO));

  const compareRows: {
    label: string;
    render: (analysis: TenderAnalysis) => React.ReactNode;
  }[] = [
    {
      label: "Giá trị dự toán",
      render: (a) => {
        const tender = state.tenders.find((t) => t.id === a.tenderId);
        return (
          <span className="font-mono text-[13px] font-medium tabular">
            {tender ? fmtTY(tender.value) : "—"}
          </span>
        );
      },
    },
    {
      label: "Hạn nộp",
      render: (a) => {
        const tender = state.tenders.find((t) => t.id === a.tenderId);
        return tender ? (
          <span className="font-mono text-[12.5px] tabular">
            {fmtDate(tender.deadline)}
            <span className="mt-0.5 block font-sans text-[11.5px] text-muted-foreground">
              còn {Math.max(a.daysToDeadline, 0)} ngày
            </span>
          </span>
        ) : (
          "—"
        );
      },
    },
    {
      label: "Fit Score",
      render: (a) => (
        <div className="flex items-center gap-2">
          <span className="font-mono text-[14px] font-semibold tabular">{a.fitScore}</span>
          <ScoreMeter value={a.fitScore} className="w-20" fillClassName={fitTone(a.fitScore)} />
        </div>
      ),
    },
    {
      label: "Điểm đáp ứng điều kiện",
      render: (a) => <span className="font-mono text-[13px] tabular">{a.eligibilityScore}/100</span>,
    },
    {
      label: "Phán quyết",
      render: (a) => <StatusBadge status={a.verdict} compact />,
    },
    {
      label: "Khuyến nghị AI",
      render: (a) => <AdvisoryBadge advisory={a.advisory} />,
    },
    {
      label: "Khoảng trống",
      render: (a) => (
        <span className="text-[12.5px]">
          {a.gaps.length === 0 ? (
            <span className="text-success-ink">Không còn</span>
          ) : (
            <>
              {a.gaps.length} khoảng trống
              <span className="mt-0.5 block text-[11.5px] text-muted-foreground">
                {a.counts.eliminatingRisks} điều kiện loại trực tiếp đang mở
              </span>
            </>
          )}
        </span>
      ),
    },
    {
      label: "Rủi ro chính",
      render: (a) =>
        a.gaps[0] ? (
          <span className="text-[12.5px] leading-snug">{a.gaps[0].title}</span>
        ) : (
          <span className="text-[12.5px] text-muted-foreground">—</span>
        ),
    },
  ];

  const toggleCompare = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 5),
    );
  };

  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Báo cáo & lịch sử phân tích"
        title="Báo cáo phục vụ ra quyết định"
        description="Lịch sử phân tích, so sánh gói thầu và kết quả đánh giá năng lực doanh nghiệp. Mọi báo cáo đều ghi rõ nguồn dữ liệu, trích dẫn trang HSMT và thời điểm đánh giá."
        actions={
          <>
            <Button
              variant="outline"
              disabled={busy === "company"}
              onClick={() =>
                runExport("company", () => exportCompanyReport(state), "Báo cáo năng lực doanh nghiệp")
              }
            >
              <FileDown data-icon="inline-start" />
              {busy === "company" ? "Đang xuất…" : "Báo cáo năng lực"}
            </Button>
            <Button
              disabled={busy === "portfolio"}
              onClick={() =>
                runExport(
                  "portfolio",
                  () => exportPortfolioReport(state, analyses),
                  "Báo cáo tổng hợp danh mục gói thầu",
                )
              }
            >
              <FileDown data-icon="inline-start" />
              {busy === "portfolio" ? "Đang xuất…" : "Xuất báo cáo tổng hợp"}
            </Button>
          </>
        }
      />

      <div className="grid gap-5 2xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] 2xl:items-start">
        <Card className="gap-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
              <History className="size-4 text-primary" aria-hidden />
              Lịch sử phân tích
            </CardTitle>
            <CardDescription className="text-[12.5px]">
              {sortedHistory.length} lần ghi nhận – gồm phân tích mới, đánh giá lại và các cập
              nhật hồ sơ làm thay đổi phán quyết.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <div className="overflow-x-auto">
              <Table className="min-w-[760px]">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-4 sm:pl-6">Thời điểm</TableHead>
                    <TableHead>Gói thầu</TableHead>
                    <TableHead>Hoạt động</TableHead>
                    <TableHead>Phán quyết</TableHead>
                    <TableHead>Fit Score</TableHead>
                    <TableHead className="pr-4 sm:pr-6">Người thực hiện</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedHistory.map((entry) => (
                    <TableRow key={entry.id} className="align-top">
                      <TableCell className="py-3 pl-4 font-mono text-[11.5px] whitespace-nowrap text-muted-foreground sm:pl-6">
                        {fmtDateTime(entry.at)}
                      </TableCell>
                      <TableCell className="max-w-[220px] py-3 whitespace-normal">
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {entry.tenderCode}
                        </span>
                        <span className="mt-0.5 block text-[12.5px] leading-snug font-medium">
                          {entry.tenderName}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-[220px] py-3 text-[12.5px] leading-snug whitespace-normal">
                        {entry.kind === "fix" && entry.note ? entry.note : KIND_LABEL[entry.kind]}
                      </TableCell>
                      <TableCell className="py-3 whitespace-nowrap">
                        {entry.verdictBefore ? (
                          <span className="flex items-center gap-1.5">
                            <StatusBadge status={entry.verdictBefore} compact />
                            <span className="text-muted-foreground" aria-hidden>
                              →
                            </span>
                            <StatusBadge status={entry.verdictAfter} compact />
                          </span>
                        ) : (
                          <StatusBadge status={entry.verdictAfter} compact />
                        )}
                      </TableCell>
                      <TableCell className="py-3 font-mono text-[12.5px] whitespace-nowrap tabular">
                        {entry.fitBefore !== null ? `${entry.fitBefore} → ` : ""}
                        <span className="font-semibold">{entry.fitAfter}</span>
                      </TableCell>
                      <TableCell className="py-3 pr-4 text-[12.5px] whitespace-nowrap sm:pr-6">
                        {entry.actor}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card className="gap-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
              <ShieldCheck className="size-4 text-primary" aria-hidden />
              Kết quả đánh giá năng lực
            </CardTitle>
            <CardDescription className="text-[12.5px]">
              Tóm tắt hồ sơ năng lực tại ngày đánh giá {fmtDate(DEMO_NOW_ISO)}.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 border-t border-border pt-4">
            <div className="flex flex-col gap-2">
              <SectionLabel>Năng lực theo lĩnh vực</SectionLabel>
              {sectors.length === 0 ? (
                <p className="text-[12.5px] text-muted-foreground">Chưa có dự án nào.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {sectors.map(([sector, stats]) => (
                    <li key={sector} className="flex flex-col gap-1">
                      <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                        <span className="font-medium text-foreground">{sector}</span>
                        <span className="font-mono text-[11.5px] text-muted-foreground tabular">
                          {stats.count} dự án · {fmtTY(stats.value)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${Math.round((stats.value / maxSectorValue) * 100)}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex flex-col gap-2 border-t border-border pt-3">
              <SectionLabel>Chứng chỉ năng lực</SectionLabel>
              <ul className="flex flex-col gap-1.5">
                {company.certificates.map((cert) => {
                  const valid = isStillValid(cert.expiryDate, DEMO_NOW_ISO);
                  const days = daysFromNow(cert.expiryDate);
                  return (
                    <li key={cert.id} className="flex items-start justify-between gap-3 text-[12.5px]">
                      <span className="min-w-0 flex-1 leading-snug">
                        {CERT_TYPE_LABEL[cert.type]}
                        {cert.rank ? ` – ${RANK_LABEL[cert.rank]}` : ""}
                        <span className="mt-0.5 block font-mono text-[11px] text-muted-foreground">
                          HH {cert.expiryDate.split("-").reverse().join("/")}
                        </span>
                      </span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "shrink-0 rounded-md",
                          valid
                            ? days <= settings.certWarningDays
                              ? "border-warning/30 bg-warning-soft text-warning-ink"
                              : "border-success/25 bg-success-soft text-success-ink"
                            : "border-danger/25 bg-danger-soft text-danger-ink",
                        )}
                      >
                        {valid ? (days <= settings.certWarningDays ? `Còn ${days} ngày` : "Còn hiệu lực") : "Hết hạn"}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
              <p className="text-[11.5px] text-muted-foreground">
                {validCerts.length}/{company.certificates.length} chứng chỉ còn hiệu lực tại ngày
                đánh giá.
              </p>
            </div>

            <div className="flex flex-col gap-1.5 border-t border-border pt-3">
              <SectionLabel>Tài chính & bảo lãnh</SectionLabel>
              <ul className="flex flex-col gap-1">
                {financials.map((row) => (
                  <li
                    key={row.year}
                    className="flex items-baseline justify-between text-[12.5px]"
                  >
                    <span className="text-muted-foreground">Doanh thu thuần {row.year}</span>
                    <span className="font-mono font-medium tabular">{fmtTY(row.revenue)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                Hạn mức bảo lãnh {fmtTY(company.credit.limit)} tại {company.credit.bank}.{" "}
                {company.credit.note}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="gap-4">
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
                <Scale className="size-4 text-primary" aria-hidden />
                So sánh gói thầu
              </CardTitle>
              <CardDescription className="mt-1 text-[12.5px]">
                Chọn tối đa 5 gói đã phân tích để đặt cạnh nhau theo cùng bộ tiêu chí.
              </CardDescription>
            </div>
            <span className="font-mono text-[11.5px] text-muted-foreground tabular">
              Đang chọn {compared.length}/{ranked.length}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {ranked.map((analysis) => {
              const tender = state.tenders.find((t) => t.id === analysis.tenderId);
              if (!tender) return null;
              const active = selected.includes(analysis.tenderId);
              return (
                <button
                  key={analysis.tenderId}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleCompare(analysis.tenderId)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[12.5px] transition-colors",
                    active
                      ? "border-primary bg-info-soft text-info-ink"
                      : "border-border bg-card text-foreground hover:bg-muted/60",
                  )}
                >
                  <span className="font-mono text-[11px]">{tender.code}</span>
                  <span className="hidden max-w-[180px] truncate sm:inline">{tender.shortName}</span>
                  <span
                    className={cn(
                      "font-mono text-[11px] font-semibold tabular",
                      active ? "text-info-ink" : "text-muted-foreground",
                    )}
                  >
                    {analysis.fitScore}
                  </span>
                </button>
              );
            })}
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          {compared.length === 0 ? (
            <Empty className="border border-dashed border-border bg-muted/30">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Scale aria-hidden />
                </EmptyMedia>
                <EmptyTitle>Chọn ít nhất một gói thầu để so sánh</EmptyTitle>
                <EmptyDescription>
                  Nhấn vào các gói thầu ở phía trên để thêm vào bảng so sánh.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              <ChartContainer
                config={FIT_CHART_CONFIG}
                className="aspect-auto h-[176px] w-full"
                initialDimension={{ width: 800, height: 176 }}
              >
                <BarChart
                  data={compared.map((a) => {
                    const tender = state.tenders.find((t) => t.id === a.tenderId);
                    return {
                      code: tender?.code.split("-")[1] ?? a.tenderId,
                      fit: a.fitScore,
                      verdict: a.verdict,
                    };
                  })}
                  margin={{ top: 12, right: 8, bottom: 0, left: 0 }}
                >
                  <XAxis dataKey="code" tickLine={false} axisLine={false} tickMargin={6} />
                  <YAxis hide domain={[0, 100]} />
                  <ChartTooltip
                    cursor={false}
                    content={
                      <ChartTooltipContent
                        labelFormatter={(_, payload) => {
                          const code = payload?.[0]?.payload?.code;
                          const verdict = payload?.[0]?.payload?.verdict as
                            | TenderAnalysis["verdict"]
                            | undefined;
                          return `${code ?? ""}${verdict ? ` · ${STATUS_LABEL[verdict]}` : ""}`;
                        }}
                      />
                    }
                  />
                  <Bar dataKey="fit" radius={[4, 4, 0, 0]} barSize={44}>
                    {compared.map((a) => (
                      <Cell
                        key={a.tenderId}
                        fill={
                          a.verdict === "dat"
                            ? "var(--success)"
                            : a.verdict === "khong_dat"
                              ? "var(--danger)"
                              : "var(--warning)"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ChartContainer>

              <div className="overflow-x-auto">
                <Table className="min-w-[620px]">
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-[190px] pl-0">Tiêu chí</TableHead>
                      {compared.map((analysis) => {
                        const tender = state.tenders.find((t) => t.id === analysis.tenderId);
                        return (
                          <TableHead key={analysis.tenderId} className="min-w-[170px] whitespace-normal">
                            <span className="block font-mono text-[11px] text-muted-foreground">
                              {tender?.code}
                            </span>
                            <span className="mt-0.5 block text-[12.5px] leading-snug font-semibold text-foreground">
                              {tender?.shortName}
                            </span>
                          </TableHead>
                        );
                      })}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {compareRows.map((row) => (
                      <TableRow key={row.label} className="align-top">
                        <TableCell className="py-3 pl-0 text-[12.5px] font-medium text-muted-foreground">
                          {row.label}
                        </TableCell>
                        {compared.map((analysis) => (
                          <TableCell key={analysis.tenderId} className="py-3 text-[12.5px] whitespace-normal">
                            {row.render(analysis)}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card className="gap-4">
        <CardHeader>
          <CardTitle className="text-[15px] font-semibold">Báo cáo chi tiết theo gói thầu</CardTitle>
          <CardDescription className="text-[12.5px]">
            Mỗi báo cáo gồm thông tin gói thầu, phán quyết, danh sách yêu cầu kèm bằng chứng,
            khoảng trống, đề xuất xử lý và khuyến nghị Bid/No-bid
            {decisions.length > 0 ? ", kèm quyết định đã lưu của doanh nghiệp" : ""}.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {ranked.map((analysis) => {
            const tender = state.tenders.find((t) => t.id === analysis.tenderId);
            if (!tender) return null;
            return (
              <div
                key={analysis.tenderId}
                className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-border px-3 py-2.5"
              >
                <span className="font-mono text-[11.5px] text-muted-foreground">{tender.code}</span>
                <span className="min-w-0 flex-1 text-[13px] leading-snug font-medium">
                  {tender.shortName}
                </span>
                <StatusBadge status={analysis.verdict} compact />
                <AdvisoryBadge advisory={analysis.advisory} />
                <span className="font-mono text-[12px] text-muted-foreground tabular">
                  Fit {analysis.fitScore}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy === `tender-${tender.id}`}
                  onClick={() =>
                    runExport(
                      `tender-${tender.id}`,
                      () => exportTenderReport({ tender, analysis, state }),
                      `Báo cáo phân tích gói ${tender.code}`,
                    )
                  }
                >
                  <FileDown data-icon="inline-start" />
                  {busy === `tender-${tender.id}` ? "Đang xuất…" : "Xuất PDF"}
                </Button>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <DemoNote>
        Báo cáo được tạo từ dữ liệu demo trong phiên làm việc hiện tại. Khi xuất PDF, báo cáo được
        sinh trực tiếp trên trình duyệt bằng font Noto Sans (hỗ trợ tiếng Việt) và ghi rõ ngày
        đánh giá.
      </DemoNote>
    </PageContainer>
  );
}
