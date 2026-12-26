"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Ellipsis,
  FileText,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyContent,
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
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status";
import { ScoreMeter, DemoNote } from "@/components/shared/ui-bits";
import { cn } from "@/lib/utils";
import { useBidPilot } from "@/lib/store";
import { ANALYSIS_STATUS_LABEL } from "@/lib/constants";
import {
  PROCESSING_FILTER_OPTIONS,
  SECTOR_FILTER_OPTIONS,
  SORT_OPTIONS,
  VERDICT_FILTER_OPTIONS,
} from "@/lib/options";
import { daysFromNow, fmtDate, fmtFileSize, fmtTY, norm } from "@/lib/format";
import { fitTone } from "@/lib/portfolio";
import type { Tender } from "@/lib/types";
import { UploadDialog } from "./upload-dialog";
import { ManualTenderDialog } from "./manual-tender-dialog";

const ALL = "all";

type SortKey = "deadline" | "fit" | "created";

function ProcessingBadge({ tender }: { tender: Tender }) {
  if (tender.status === "dang_phan_tich") {
    return (
      <Badge variant="outline" className="gap-1 rounded-md border-primary/25 bg-info-soft text-info-ink">
        <Loader2 className="animate-spin" aria-hidden />
        Đang phân tích
      </Badge>
    );
  }
  if (tender.status === "hoan_thanh") {
    return (
      <Badge variant="outline" className="gap-1 rounded-md border-success/25 bg-success-soft text-success-ink">
        <CheckCircle2 aria-hidden />
        Hoàn thành
      </Badge>
    );
  }
  if (tender.status === "loi") {
    return (
      <Badge variant="outline" className="gap-1 rounded-md border-danger/25 bg-danger-soft text-danger-ink">
        <AlertTriangle aria-hidden />
        Lỗi
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="gap-1 rounded-md border-border bg-muted text-muted-foreground">
      <Clock aria-hidden />
      Chờ xử lý
    </Badge>
  );
}

export function PipelineView({ initialUpload = false }: { initialUpload?: boolean }) {
  const router = useRouter();
  const { state, analyses, startAnalysis, deleteTender, retryTender } = useBidPilot();
  const [uploadOpen, setUploadOpen] = useState(initialUpload);
  const [manualOpen, setManualOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState(ALL);
  const [statusFilter, setStatusFilter] = useState(ALL);
  const [resultFilter, setResultFilter] = useState(ALL);
  const [sortKey, setSortKey] = useState<SortKey>("deadline");
  const [selected, setSelected] = useState<string[]>([]);

  const tenders = state.tenders;

  const rows = useMemo(() => {
    const filtered = tenders.filter((tender) => {
      if (query.trim()) {
        const q = norm(query);
        const hay = norm(
          `${tender.code} ${tender.name} ${tender.investor} ${tender.fileName} ${tender.location}`,
        );
        if (!hay.includes(q)) return false;
      }
      if (sector !== ALL && tender.sector !== sector) return false;
      if (statusFilter !== ALL && tender.status !== statusFilter) return false;
      if (resultFilter !== ALL) {
        const analysis = analyses[tender.id];
        if (!analysis || analysis.verdict !== resultFilter) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortKey === "fit") {
        const fa = analyses[a.id]?.fitScore ?? -1;
        const fb = analyses[b.id]?.fitScore ?? -1;
        return fb - fa;
      }
      if (sortKey === "created") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    });
  }, [tenders, analyses, query, sector, statusFilter, resultFilter, sortKey]);

  const validSelected = selected.filter((id) => tenders.some((t) => t.id === id));
  const pendingTenders = tenders.filter((t) => t.status === "cho_phan_tich");
  const allSelected = rows.length > 0 && rows.every((r) => validSelected.includes(r.id));
  const filtersActive =
    query.trim() !== "" || sector !== ALL || statusFilter !== ALL || resultFilter !== ALL;

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const toggleAll = () => {
    if (allSelected) {
      setSelected((prev) => prev.filter((id) => !rows.some((r) => r.id === id)));
    } else {
      setSelected((prev) => Array.from(new Set([...prev, ...rows.map((r) => r.id)])));
    }
  };

  const analyzeSelected = () => {
    if (validSelected.length === 0) return;
    const allAnalyzed = validSelected.every((id) => (analyses[id]?.tenderId ?? "") === id);
    startAnalysis(validSelected, allAnalyzed ? "reevaluate" : "analyze");
  };

  const resetFilters = () => {
    setQuery("");
    setSector(ALL);
    setStatusFilter(ALL);
    setResultFilter(ALL);
  };

  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Danh mục gói thầu"
        title="Tất cả cơ hội đấu thầu trong một nơi"
        description="Tải lên hồ sơ mời thầu, theo dõi trạng thái xử lý của AI và chạy phân tích cho một hoặc nhiều gói. Mỗi gói giữ nguyên tệp HSMT, điều kiện bóc tách và lịch sử đánh giá."
        actions={
          <>
            <Button variant="outline" onClick={() => setManualOpen(true)}>
              <Plus data-icon="inline-start" />
              Thêm gói thầu
            </Button>
            <Button onClick={() => setUploadOpen(true)}>
              <Upload data-icon="inline-start" />
              Tải lên HSMT
            </Button>
          </>
        }
      />

      <Card className="gap-4">
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[15px] font-semibold">Danh mục gói thầu</CardTitle>
              <CardDescription className="mt-1 text-[12.5px]">
                {tenders.length} gói thầu · {tenders.filter((t) => t.status === "hoan_thanh").length} đã
                phân tích · {pendingTenders.length} chờ xử lý
              </CardDescription>
            </div>
            {pendingTenders.length > 0 && (
              <Button
                variant="secondary"
                onClick={() => startAnalysis(pendingTenders.map((t) => t.id), "analyze")}
              >
                <Sparkles data-icon="inline-start" />
                Phân tích {pendingTenders.length} gói chờ xử lý
              </Button>
            )}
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
                placeholder="Tìm theo tên, mã gói, chủ đầu tư, tệp…"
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
                  {SECTOR_FILTER_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Select items={PROCESSING_FILTER_OPTIONS} value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? ALL)}>
              <SelectTrigger className="w-full lg:w-[150px]" aria-label="Lọc theo trạng thái xử lý">
                <SelectValue placeholder="Xử lý" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value={ALL}>Mọi trạng thái</SelectItem>
                  <SelectItem value="cho_phan_tich">Chờ xử lý</SelectItem>
                  <SelectItem value="dang_phan_tich">Đang phân tích</SelectItem>
                  <SelectItem value="hoan_thanh">Hoàn thành</SelectItem>
                  <SelectItem value="loi">Lỗi</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <Select items={VERDICT_FILTER_OPTIONS} value={resultFilter} onValueChange={(v) => setResultFilter(v ?? ALL)}>
              <SelectTrigger className="w-full lg:w-[150px]" aria-label="Lọc theo kết quả AI">
                <SelectValue placeholder="Kết quả AI" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value={ALL}>Mọi kết quả</SelectItem>
                  <SelectItem value="dat">Đạt</SelectItem>
                  <SelectItem value="chua_chac">Chưa chắc</SelectItem>
                  <SelectItem value="khong_dat">Không đạt</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <Select items={SORT_OPTIONS} value={sortKey} onValueChange={(v) => setSortKey((v ?? "deadline") as SortKey)}>
              <SelectTrigger className="w-full lg:w-[168px]" aria-label="Sắp xếp danh mục">
                <SelectValue placeholder="Sắp xếp" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="deadline">Hạn nộp sớm nhất</SelectItem>
                  <SelectItem value="fit">Fit Score cao nhất</SelectItem>
                  <SelectItem value="created">Mới thêm gần đây</SelectItem>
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

          {validSelected.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/20 bg-info-soft/70 px-3 py-2">
              <span className="text-[13px] font-medium text-info-ink">
                Đã chọn {validSelected.length} gói thầu
              </span>
              <div className="flex items-center gap-2">
                <Button size="sm" onClick={analyzeSelected}>
                  <Sparkles data-icon="inline-start" />
                  Chạy phân tích AI
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
                  Bỏ chọn
                </Button>
              </div>
            </div>
          )}
        </CardHeader>

        <CardContent className="px-0">
          {tenders.length === 0 ? (
            <div className="px-4">
              <Empty className="border border-dashed border-border bg-muted/30">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <FileText aria-hidden />
                  </EmptyMedia>
                  <EmptyTitle>Danh mục gói thầu đang trống</EmptyTitle>
                  <EmptyDescription>
                    Tải lên hồ sơ mời thầu (PDF) hoặc thêm gói thầu thủ công để bắt đầu sàng lọc
                    bằng AI.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button onClick={() => setUploadOpen(true)}>
                    <Upload data-icon="inline-start" />
                    Tải lên HSMT
                  </Button>
                </EmptyContent>
              </Empty>
            </div>
          ) : rows.length === 0 ? (
            <div className="px-4">
              <Empty className="border border-dashed border-border bg-muted/30">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Search aria-hidden />
                  </EmptyMedia>
                  <EmptyTitle>Không có gói thầu phù hợp</EmptyTitle>
                  <EmptyDescription>
                    Không tìm thấy gói thầu nào khớp với bộ lọc hiện tại.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button variant="outline" size="sm" onClick={resetFilters}>
                    Xóa bộ lọc
                  </Button>
                </EmptyContent>
              </Empty>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table className="min-w-[1080px]">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-10 pl-4 sm:pl-6">
                      <Checkbox
                        checked={allSelected}
                        onCheckedChange={toggleAll}
                        aria-label="Chọn tất cả gói thầu đang hiển thị"
                      />
                    </TableHead>
                    <TableHead className="min-w-[240px]">Gói thầu & HSMT</TableHead>
                    <TableHead>Chủ đầu tư</TableHead>
                    <TableHead>Lĩnh vực</TableHead>
                    <TableHead className="text-right">Giá trị</TableHead>
                    <TableHead>Hạn nộp</TableHead>
                    <TableHead>Trạng thái xử lý</TableHead>
                    <TableHead>Kết quả AI</TableHead>
                    <TableHead className="w-12 pr-4 sm:pr-6">
                      <span className="sr-only">Thao tác</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((tender) => {
                    const analysis = analyses[tender.id];
                    const days = daysFromNow(tender.deadline);
                    const checked = validSelected.includes(tender.id);
                    const canOpen = tender.status === "hoan_thanh";
                    return (
                      <TableRow
                        key={tender.id}
                        className={cn("align-top hover:bg-muted/40", canOpen && "cursor-pointer")}
                        onClick={() => {
                          if (canOpen) router.push(`/tenders/${tender.id}`);
                        }}
                      >
                        <TableCell className="py-3 pl-4 sm:pl-6" onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() => toggle(tender.id)}
                            aria-label={`Chọn gói ${tender.code}`}
                          />
                        </TableCell>
                        <TableCell className="max-w-[320px] py-3 whitespace-normal">
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {tender.code}
                          </span>
                          <Link
                            href={`/tenders/${tender.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="mt-0.5 block text-[13.5px] leading-snug font-medium text-foreground hover:text-primary"
                          >
                            {tender.name}
                          </Link>
                          <span className="mt-1.5 flex items-start gap-1.5 text-[11.5px] text-muted-foreground">
                            <FileText className="mt-0.5 size-3 shrink-0" aria-hidden />
                            <span className="min-w-0 break-all">
                              {tender.fileName}
                              {tender.fileSize > 0 && (
                                <span className="font-mono"> · {fmtFileSize(tender.fileSize)}</span>
                              )}
                            </span>
                          </span>
                          {tender.status === "loi" && (
                            <span className="mt-1.5 block text-[11.5px] leading-relaxed text-danger-ink">
                              {tender.error ?? "Không đọc được tệp HSMT."}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="max-w-[200px] py-3 text-[12.5px] leading-snug whitespace-normal text-foreground/90">
                          {tender.investor}
                        </TableCell>
                        <TableCell className="py-3 whitespace-nowrap">
                          <Badge variant="secondary" className="rounded-md">
                            {tender.sector}
                          </Badge>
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
                            {days < 0 ? "Đã quá hạn" : `còn ${days} ngày`}
                          </span>
                        </TableCell>
                        <TableCell className="py-3">
                          <ProcessingBadge tender={tender} />
                          {tender.status === "loi" && (
                            <button
                              type="button"
                              className="mt-1.5 block text-[12px] font-medium text-primary underline-offset-2 hover:underline"
                              onClick={(e) => {
                                e.stopPropagation();
                                retryTender(tender.id);
                              }}
                            >
                              Thử lại
                            </button>
                          )}
                        </TableCell>
                        <TableCell className="py-3">
                          {analysis ? (
                            <div className="flex flex-col gap-1.5">
                              <StatusBadge status={analysis.verdict} />
                              <div className="flex items-center gap-2">
                                <span className="w-6 font-mono text-[13px] font-semibold tabular">
                                  {analysis.fitScore}
                                </span>
                                <ScoreMeter
                                  value={analysis.fitScore}
                                  className="w-12"
                                  fillClassName={fitTone(analysis.fitScore)}
                                  label={`Fit Score ${analysis.fitScore}`}
                                />
                              </div>
                            </div>
                          ) : (
                            <span className="text-[12px] text-muted-foreground">
                              {tender.status === "dang_phan_tich" ? "Đang xử lý…" : "Chưa có"}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="py-3 pr-4 sm:pr-6" onClick={(e) => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Thao tác cho gói ${tender.code}`}
                                />
                              }
                            >
                              <Ellipsis />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52">
                              <DropdownMenuGroup>
                                <DropdownMenuItem
                                  disabled={!canOpen}
                                  onClick={() => router.push(`/tenders/${tender.id}`)}
                                >
                                  <FileText /> Xem phân tích
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  disabled={tender.status === "dang_phan_tich" || tender.status === "loi"}
                                  onClick={() =>
                                    startAnalysis(
                                      [tender.id],
                                      canOpen ? "reevaluate" : "analyze",
                                    )
                                  }
                                >
                                  <Sparkles />
                                  {canOpen ? "Đánh giá lại" : "Phân tích bằng AI"}
                                </DropdownMenuItem>
                              </DropdownMenuGroup>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => setSelected([tender.id])}>
                                <Upload /> Chọn gói này
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => deleteTender(tender.id)}
                              >
                                Xóa khỏi danh mục
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <DemoNote>
        Gói thầu tải lên được phân tích theo bộ điều kiện mẫu của BidPilot và đối chiếu với hồ sơ
        năng lực hiện tại. Trạng thái “{ANALYSIS_STATUS_LABEL.hoan_thanh}” nghĩa là AI đã hoàn tất
        bóc tách và gắn trích dẫn, không phải kết quả thẩm định pháp lý.
      </DemoNote>

      {uploadOpen && <UploadDialog onClose={() => setUploadOpen(false)} />}
      {manualOpen && <ManualTenderDialog onClose={() => setManualOpen(false)} />}
    </PageContainer>
  );
}
