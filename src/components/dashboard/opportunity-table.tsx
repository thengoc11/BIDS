"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AdvisoryBadge, StatusBadge } from "@/components/shared/status";
import { ScoreMeter, InfoHint } from "@/components/shared/ui-bits";
import { cn } from "@/lib/utils";
import { daysFromNow, fmtDate, fmtTY, norm } from "@/lib/format";
import { fitTone } from "@/lib/portfolio";
import {
  SECTOR_FILTER_OPTIONS,
  TIME_WINDOW_OPTIONS,
  VALUE_BAND_OPTIONS,
  VERDICT_FILTER_OPTIONS,
} from "@/lib/options";
import type { BidPilotState, TenderAnalysis } from "@/lib/types";

const ALL = "all";

export function OpportunityTable({
  state,
  ranked,
}: {
  state: BidPilotState;
  ranked: TenderAnalysis[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState(ALL);
  const [verdict, setVerdict] = useState(ALL);
  const [valueBand, setValueBand] = useState(ALL);
  const [province, setProvince] = useState(ALL);
  const [timeWindow, setTimeWindow] = useState(ALL);

  const provinceOptions = useMemo(
    () => [
      { value: ALL, label: "Mọi địa bàn" },
      ...Array.from(new Set(state.tenders.map((t) => t.province)))
        .sort()
        .map((province) => ({ value: province, label: province })),
    ],
    [state.tenders],
  );

  const rows = useMemo(() => {
    return ranked
      .map((analysis) => ({
        analysis,
        tender: state.tenders.find((t) => t.id === analysis.tenderId),
      }))
      .filter((row): row is { analysis: TenderAnalysis; tender: NonNullable<typeof row.tender> } => Boolean(row.tender))
      .filter(({ analysis, tender }) => {
        if (query.trim()) {
          const q = norm(query);
          const haystack = norm(`${tender.code} ${tender.name} ${tender.investor} ${tender.field}`);
          if (!haystack.includes(q)) return false;
        }
        if (sector !== ALL && tender.sector !== sector) return false;
        if (verdict !== ALL && analysis.verdict !== verdict) return false;
        if (province !== ALL && tender.province !== province) return false;
        if (valueBand === "lt50" && tender.value >= 50_000_000_000) return false;
        if (valueBand === "50to100" && (tender.value < 50_000_000_000 || tender.value > 100_000_000_000)) return false;
        if (valueBand === "gt100" && tender.value <= 100_000_000_000) return false;
        if (timeWindow !== ALL && analysis.daysToDeadline > Number(timeWindow)) return false;
        return true;
      });
  }, [ranked, state.tenders, query, sector, verdict, province, valueBand, timeWindow]);

  const filtersActive =
    query.trim() !== "" ||
    sector !== ALL ||
    verdict !== ALL ||
    valueBand !== ALL ||
    province !== ALL ||
    timeWindow !== ALL;

  const resetFilters = () => {
    setQuery("");
    setSector(ALL);
    setVerdict(ALL);
    setValueBand(ALL);
    setProvince(ALL);
    setTimeWindow(ALL);
  };

  return (
    <Card className="gap-4">
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="text-[15px] font-semibold">
              Gói thầu AI ưu tiên
            </CardTitle>
            <CardDescription className="mt-1 text-[12.5px]">
              Xếp hạng theo Fit Score – tổng hợp mức đáp ứng điều kiện, độ phù hợp lĩnh vực,
              năng lực tài chính và thời gian chuẩn bị.
            </CardDescription>
          </div>
          <span className="font-mono text-[11.5px] text-muted-foreground tabular">
            {rows.length}/{ranked.length} gói
          </span>
        </div>

        <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
          <div className="relative w-full lg:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm theo tên gói, mã, chủ đầu tư…"
              aria-label="Tìm kiếm gói thầu"
              className="pl-8"
            />
          </div>

          <Select items={SECTOR_FILTER_OPTIONS} value={sector} onValueChange={(v) => setSector(v ?? ALL)}>
            <SelectTrigger className="w-full lg:w-[136px]" aria-label="Lọc theo lĩnh vực">
              <SelectValue placeholder="Lĩnh vực" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL}>Mọi lĩnh vực</SelectItem>
                {SECTOR_FILTER_OPTIONS.filter((o) => o.value !== ALL).map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select items={VALUE_BAND_OPTIONS} value={valueBand} onValueChange={(v) => setValueBand(v ?? ALL)}>
            <SelectTrigger className="w-full lg:w-[140px]" aria-label="Lọc theo giá trị">
              <SelectValue placeholder="Giá trị" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL}>Mọi giá trị</SelectItem>
                <SelectItem value="lt50">Dưới 50 tỷ</SelectItem>
                <SelectItem value="50to100">50 – 100 tỷ</SelectItem>
                <SelectItem value="gt100">Trên 100 tỷ</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select items={provinceOptions} value={province} onValueChange={(v) => setProvince(v ?? ALL)}>
            <SelectTrigger className="w-full lg:w-[132px]" aria-label="Lọc theo địa bàn">
              <SelectValue placeholder="Địa bàn" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {provinceOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select items={TIME_WINDOW_OPTIONS} value={timeWindow} onValueChange={(v) => setTimeWindow(v ?? ALL)}>
            <SelectTrigger className="w-full lg:w-[150px]" aria-label="Lọc theo thời gian đóng thầu">
              <SelectValue placeholder="Thời gian" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL}>Mọi thời điểm</SelectItem>
                <SelectItem value="30">Trong 30 ngày</SelectItem>
                <SelectItem value="60">Trong 60 ngày</SelectItem>
                <SelectItem value="90">Trong 90 ngày</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select items={VERDICT_FILTER_OPTIONS} value={verdict} onValueChange={(v) => setVerdict(v ?? ALL)}>
            <SelectTrigger className="w-full lg:w-[150px]" aria-label="Lọc theo trạng thái đáp ứng">
              <SelectValue placeholder="Đáp ứng" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL}>Mọi trạng thái</SelectItem>
                <SelectItem value="dat">Đạt</SelectItem>
                <SelectItem value="chua_chac">Chưa chắc</SelectItem>
                <SelectItem value="khong_dat">Không đạt</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          {filtersActive && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <X data-icon="inline-start" />
              Xóa lọc
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="px-0">
        {rows.length === 0 ? (
          <div className="px-4">
            <Empty className="border border-dashed border-border bg-muted/30">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Search aria-hidden />
                </EmptyMedia>
                <EmptyTitle>Không có gói thầu phù hợp</EmptyTitle>
                <EmptyDescription>
                  Thử nới điều kiện lọc hoặc xóa bộ lọc để xem toàn bộ danh mục đã phân tích.
                </EmptyDescription>
              </EmptyHeader>
              {filtersActive && (
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Xóa bộ lọc
                </Button>
              )}
            </Empty>
          </div>
        ) : (
          <Table className="min-w-[980px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4 sm:pl-6">Gói thầu</TableHead>
                <TableHead className="text-right">Giá trị</TableHead>
                <TableHead>Hạn nộp</TableHead>
                <TableHead>
                  <span className="inline-flex items-center gap-1">
                    Fit Score
                    <InfoHint label="Fit Score (0–100) = 55% mức đáp ứng điều kiện + 35% độ phù hợp bối cảnh (lĩnh vực, quy mô so với doanh thu, thời gian chuẩn bị) + 10% độ tin cậy dữ liệu trích xuất. Không phải kết luận pháp lý." />
                  </span>
                </TableHead>
                <TableHead>Mức đáp ứng</TableHead>
                <TableHead>Rủi ro chính</TableHead>
                <TableHead className="pr-4 sm:pr-6">Khuyến nghị AI</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ analysis, tender }) => {
                const days = daysFromNow(tender.deadline);
                const topGap = analysis.gaps[0];
                return (
                  <TableRow
                    key={tender.id}
                    className="cursor-pointer align-top hover:bg-muted/40"
                    onClick={() => router.push(`/tenders/${tender.id}`)}
                  >
                    <TableCell className="max-w-[340px] py-3 pl-4 whitespace-normal sm:pl-6">
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {tender.code}
                      </span>
                      <Link
                        href={`/tenders/${tender.id}`}
                        className="mt-0.5 block text-[13.5px] leading-snug font-medium text-foreground hover:text-primary"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {tender.shortName}
                      </Link>
                      <span className="mt-1 block truncate text-[11.5px] text-muted-foreground">
                        {tender.investor}
                      </span>
                    </TableCell>
                    <TableCell className="py-3 text-right font-mono text-[13px] font-medium whitespace-nowrap tabular">
                      {fmtTY(tender.value)}
                    </TableCell>
                    <TableCell className="py-3 whitespace-nowrap">
                      <span className="block font-mono text-[12.5px] tabular">
                        {fmtDate(tender.deadline)}
                      </span>
                      <span
                        className={cn(
                          "mt-0.5 block text-[11.5px] text-muted-foreground",
                          days <= 14 && "font-medium text-warning-ink",
                          days <= 7 && "text-danger-ink",
                        )}
                      >
                        còn {days} ngày
                      </span>
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="flex items-center gap-2">
                        <span className="w-7 font-mono text-[15px] font-semibold tabular">
                          {analysis.fitScore}
                        </span>
                        <ScoreMeter
                          value={analysis.fitScore}
                          className="w-14"
                          fillClassName={fitTone(analysis.fitScore)}
                          label={`Fit Score ${analysis.fitScore}`}
                        />
                      </div>
                    </TableCell>
                    <TableCell className="py-3">
                      <StatusBadge status={analysis.verdict} />
                    </TableCell>
                    <TableCell className="max-w-[220px] py-3 whitespace-normal">
                      {topGap ? (
                        <span className="flex items-start gap-1.5 text-[12.5px] leading-snug text-foreground">
                          <span
                            className={cn(
                              "mt-1.5 size-1.5 shrink-0 rounded-full",
                              topGap.severity === "nghiem_trong"
                                ? "bg-danger"
                                : topGap.severity === "cao"
                                  ? "bg-warning"
                                  : "bg-muted-foreground/50",
                            )}
                            aria-hidden
                          />
                          <span>
                            {topGap.title}
                            {analysis.gaps.length > 1 && (
                              <span className="mt-0.5 block text-[11.5px] text-muted-foreground">
                                +{analysis.gaps.length - 1} khoảng trống khác
                              </span>
                            )}
                          </span>
                        </span>
                      ) : (
                        <span className="text-[12.5px] text-muted-foreground">
                          Không có khoảng trống
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="py-3 pr-4 whitespace-nowrap sm:pr-6">
                      <AdvisoryBadge advisory={analysis.advisory} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
