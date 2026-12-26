"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ChevronRight,
  Ellipsis,
  FileDown,
  FileText,
  Loader2,
  MapPin,
  RefreshCw,
  Sparkles,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PageContainer } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status";
import { DemoNote, MetaItem, SectionLabel } from "@/components/shared/ui-bits";
import { cn } from "@/lib/utils";
import { useBidPilot } from "@/lib/store";
import { exportTenderReport } from "@/lib/report-export";
import {
  daysFromNow,
  fmtDate,
  fmtDateTime,
  fmtDeadline,
  fmtFileSize,
  fmtTY,
  fmtVND,
} from "@/lib/format";
import type { Tender, TenderAnalysis } from "@/lib/types";
import { DecisionBand } from "./decision-band";
import { OverviewTab } from "./overview-tab";
import { RequirementsTab } from "./requirements-tab";
import { GapsTab } from "./gaps-tab";
import { RecommendationsTab } from "./recommendations-tab";
import { DecisionTab } from "./decision-tab";

type TabValue = "overview" | "requirements" | "gaps" | "recommendations" | "decision";

const TAB_VALUES: TabValue[] = [
  "overview",
  "requirements",
  "gaps",
  "recommendations",
  "decision",
];

function TenderHero({
  tender,
  analysis,
  tab,
  onTab,
  onOpenViewer,
}: {
  tender: Tender;
  analysis: TenderAnalysis;
  tab: TabValue;
  onTab: (tab: TabValue) => void;
  onOpenViewer: () => void;
}) {
  return (
    <>
      <div className="flex flex-col gap-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
          <Link href="/tenders" className="inline-flex items-center gap-1 hover:text-foreground">
            <ArrowLeft className="size-3.5" aria-hidden />
            Danh mục gói thầu
          </Link>
          <ChevronRight className="size-3.5" aria-hidden />
          <span className="font-mono text-foreground">{tender.code}</span>
        </nav>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-ink px-2 py-0.5 font-mono text-[11px] font-medium text-white">
                {tender.code}
              </span>
              <span className="rounded-md bg-secondary px-2 py-0.5 text-[11.5px] font-medium text-secondary-foreground">
                {tender.sector}
              </span>
              <span className="text-[12px] text-muted-foreground">{tender.field}</span>
              <span className="text-[12px] text-muted-foreground" aria-hidden>
                ·
              </span>
              <span className="font-mono text-[11.5px] text-muted-foreground tabular">
                Đã phân tích {fmtDateTime(tender.analyzedAt ?? tender.createdAt)}
                {tender.analysesCount > 1 ? ` · lần ${tender.analysesCount}` : ""}
              </span>
            </div>
            <h1 className="mt-2.5 max-w-4xl text-[22px] leading-snug font-semibold tracking-tight text-balance text-foreground sm:text-[26px]">
              {tender.name}
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="font-medium text-foreground/80">Chủ đầu tư:</span>
                {tender.investor}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5" aria-hidden />
                {tender.location}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button variant="outline" onClick={onOpenViewer}>
              <FileText data-icon="inline-start" />
              Xem HSMT
            </Button>
            <Button
              variant="outline"
              onClick={() => onTab("decision")}
              className={cn(tab === "decision" && "border-primary text-primary")}
            >
              Quyết định
            </Button>
          </div>
        </div>
      </div>

      <Card className="gap-0 py-0">
        <CardContent className="grid grid-cols-2 gap-x-6 gap-y-4 px-4 py-4 sm:px-6 lg:grid-cols-5">
          <MetaItem label="Giá trị dự toán">
            <span className="font-mono text-[15px] font-semibold tabular">{fmtTY(tender.value)}</span>
            <span className="mt-0.5 block font-mono text-[11px] font-normal text-muted-foreground tabular">
              {fmtVND(tender.value)}
            </span>
          </MetaItem>
          <MetaItem label="Hạn đóng thầu">
            <span className="font-mono tabular">{fmtDeadline(tender.deadline)}</span>
            <span
              className={cn(
                "mt-0.5 block text-[11.5px] font-normal text-muted-foreground",
                analysis.daysToDeadline <= 14 && "text-warning-ink",
                analysis.daysToDeadline <= 7 && "text-danger-ink",
              )}
            >
              còn {Math.max(analysis.daysToDeadline, 0)} ngày
            </span>
          </MetaItem>
          <MetaItem label="Thời gian thực hiện">
            <span>{tender.contractDuration}</span>
          </MetaItem>
          <MetaItem label="Phương thức lựa chọn">
            <span className="text-[13px]">{tender.selectionMethod}</span>
          </MetaItem>
          <MetaItem label="Tệp HSMT">
            <button
              type="button"
              onClick={onOpenViewer}
              className="inline-flex max-w-full items-center gap-1.5 text-left font-medium text-primary hover:underline"
            >
              <FileText className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate text-[12.5px]">{tender.fileName}</span>
            </button>
            <span className="mt-0.5 block font-mono text-[11px] font-normal text-muted-foreground">
              {tender.totalPages} trang
              {tender.fileSize > 0 ? ` · ${fmtFileSize(tender.fileSize)}` : ""}
            </span>
          </MetaItem>
        </CardContent>
      </Card>
    </>
  );
}

export function TenderAnalysisView({
  tenderId,
  initialTab,
  initialRequirementId,
}: {
  tenderId: string;
  initialTab?: string;
  initialRequirementId?: string;
}) {
  const router = useRouter();
  const { state, analyses, openViewer, startAnalysis, deleteTender, retryTender, run } =
    useBidPilot();
  const tender = state.tenders.find((t) => t.id === tenderId);
  const analysis = analyses[tenderId];

  const startTab: TabValue = TAB_VALUES.includes(initialTab as TabValue)
    ? (initialTab as TabValue)
    : "overview";
  const [tab, setTab] = useState<TabValue>(
    initialRequirementId && startTab === "overview" ? "requirements" : startTab,
  );
  const [selectedRequirement, setSelectedRequirement] = useState<string | null>(
    initialRequirementId ?? null,
  );
  const [exporting, setExporting] = useState(false);

  if (!tender) {
    return (
      <PageContainer className="flex flex-col gap-5">
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <FileText className="size-5" aria-hidden />
          </span>
          <h1 className="text-lg font-semibold">Không tìm thấy gói thầu</h1>
          <p className="max-w-md text-[13px] leading-relaxed text-muted-foreground">
            Gói thầu này không có trong danh mục hiện tại. Dữ liệu demo được lưu trong phiên làm
            việc – tải lại trang sẽ đưa danh mục về trạng thái ban đầu.
          </p>
          <Button render={<Link href="/tenders" />} nativeButton={false}>
            Về danh mục gói thầu
          </Button>
        </div>
      </PageContainer>
    );
  }

  const openHsmt = (page = 1, requirementId?: string) =>
    openViewer({ tenderId: tender.id, page, requirementId });

  if (!analysis) {
    const isRunning = tender.status === "dang_phan_tich";
    const isError = tender.status === "loi";
    return (
      <PageContainer className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
            <Link href="/tenders" className="inline-flex items-center gap-1 hover:text-foreground">
              <ArrowLeft className="size-3.5" aria-hidden />
              Danh mục gói thầu
            </Link>
            <ChevronRight className="size-3.5" aria-hidden />
            <span className="font-mono text-foreground">{tender.code}</span>
          </nav>
          <h1 className="max-w-4xl text-[22px] leading-snug font-semibold tracking-tight text-balance sm:text-[26px]">
            {tender.name}
          </h1>
          <p className="text-[13px] text-muted-foreground">
            {tender.investor} · {fmtTY(tender.value)} · hạn nộp {fmtDate(tender.deadline)}
          </p>
        </div>

        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <span
              className={cn(
                "flex size-12 items-center justify-center rounded-xl",
                isError ? "bg-danger-soft text-danger-ink" : "bg-info-soft text-info-ink",
              )}
            >
              {isError ? (
                <TriangleAlert className="size-6" aria-hidden />
              ) : isRunning ? (
                <Loader2 className="size-6 animate-spin" aria-hidden />
              ) : (
                <Sparkles className="size-6" aria-hidden />
              )}
            </span>
            <div className="flex flex-col gap-1.5">
              <h2 className="text-[17px] font-semibold">
                {isError
                  ? "Không đọc được tệp hồ sơ mời thầu"
                  : isRunning
                    ? "AI đang phân tích gói thầu"
                    : "Gói thầu đã sẵn sàng để phân tích"}
              </h2>
              <p className="mx-auto max-w-lg text-[13px] leading-relaxed text-muted-foreground">
                {isError
                  ? tender.error ?? "Tệp HSMT bị lỗi hoặc không đúng định dạng PDF."
                  : isRunning
                    ? "Hệ thống đang đọc cấu trúc HSMT, bóc tách điều kiện và đối chiếu hồ sơ năng lực. Kết quả sẽ hiển thị ngay khi hoàn tất."
                    : `AI sẽ đọc ${tender.totalPages} trang HSMT, bóc tách điều kiện kèm trích dẫn trang nguồn và đối chiếu với hồ sơ năng lực của ${state.company.shortName}.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {isError ? (
                <>
                  <Button onClick={() => retryTender(tender.id)}>Thử lại</Button>
                  <Button variant="outline" onClick={() => router.push("/tenders")}>
                    Về danh mục
                  </Button>
                </>
              ) : isRunning ? (
                <Button variant="outline" onClick={() => router.push("/tenders")}>
                  Về danh mục trong lúc chờ
                </Button>
              ) : (
                <>
                  <Button onClick={() => startAnalysis([tender.id], "analyze")}>
                    <Sparkles data-icon="inline-start" />
                    Phân tích bằng AI
                  </Button>
                  <Button
                    variant="outline"
                    disabled={tender.hsmt.pages.length === 0}
                    onClick={() => openHsmt(1)}
                  >
                    <FileText data-icon="inline-start" />
                    Xem HSMT
                  </Button>
                </>
              )}
            </div>
            {!isRunning && !isError && tender.status === "cho_phan_tich" && (
              <SectionLabel>Chưa có kết quả phân tích cho gói thầu này</SectionLabel>
            )}
          </CardContent>
        </Card>
        {run && <p className="sr-only">Đang có tiến trình phân tích chạy.</p>}
      </PageContainer>
    );
  }

  const tabCounts: Record<TabValue, string> = {
    overview: "Tổng quan",
    requirements: `Yêu cầu · ${analysis.counts.total}`,
    gaps: `Khoảng trống · ${analysis.gaps.length}`,
    recommendations: `Đề xuất AI · ${analysis.recommendations.length}`,
    decision: "Quyết định Bid/No-bid",
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportTenderReport({ tender, analysis, state });
      toast.success("Đã tạo báo cáo PDF", { description: `Báo cáo phân tích gói ${tender.code}` });
    } catch (error) {
      toast.error("Không tạo được báo cáo", {
        description: error instanceof Error ? error.message : "Vui lòng thử lại.",
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <PageContainer className="flex flex-col gap-5">
      <TenderHero
        tender={tender}
        analysis={analysis}
        tab={tab}
        onTab={setTab}
        onOpenViewer={() => openHsmt(1)}
      />

      <DecisionBand tender={tender} analysis={analysis} onOpenTab={setTab} />

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => startAnalysis([tender.id], "reevaluate")}>
          <RefreshCw data-icon="inline-start" />
          Đánh giá lại
        </Button>
        <Button variant="outline" disabled={exporting} onClick={handleExport}>
          <FileDown data-icon="inline-start" />
          {exporting ? "Đang xuất…" : "Xuất báo cáo PDF"}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon" aria-label="Thao tác khác cho gói thầu" />}
          >
            <Ellipsis />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={() => openHsmt(1)}>
                <FileText /> Xem HSMT gốc
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => startAnalysis([tender.id], "reevaluate")}>
                <RefreshCw /> Đánh giá lại toàn bộ
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => {
                deleteTender(tender.id);
                router.push("/tenders");
              }}
            >
              <Trash2 /> Xóa gói thầu khỏi danh mục
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <span className="ml-auto inline-flex items-center gap-2 text-[12px] text-muted-foreground">
          <StatusBadge status={analysis.verdict} compact />
          <span className="font-mono tabular">Fit {analysis.fitScore}/100</span>
        </span>
      </div>

      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as TabValue)}
        className="gap-5"
      >
        <TabsList
          variant="line"
          className="h-auto w-full justify-start gap-1 overflow-x-auto border-b border-border p-0 group-data-horizontal/tabs:h-auto"
        >
          {TAB_VALUES.map((value) => (
            <TabsTrigger
              key={value}
              value={value}
              className="shrink-0 px-3 py-2.5 text-[13px]"
            >
              {tabCounts[value]}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview">
          <OverviewTab
            tender={tender}
            analysis={analysis}
            onOpenTab={setTab}
            onSelectRequirement={(id) => {
              setSelectedRequirement(id);
              setTab("requirements");
            }}
          />
        </TabsContent>

        <TabsContent value="requirements">
          <RequirementsTab
            tender={tender}
            analysis={analysis}
            selectedId={selectedRequirement}
            onSelect={setSelectedRequirement}
          />
        </TabsContent>

        <TabsContent value="gaps">
          <GapsTab
            tender={tender}
            analysis={analysis}
            onOpenTab={setTab}
            onSelectRequirement={(id) => {
              setSelectedRequirement(id);
              setTab("requirements");
            }}
          />
        </TabsContent>

        <TabsContent value="recommendations">
          <RecommendationsTab
            tender={tender}
            analysis={analysis}
            onOpenTab={setTab}
            onSelectRequirement={(id) => {
              setSelectedRequirement(id);
              setTab("requirements");
            }}
          />
        </TabsContent>

        <TabsContent value="decision">
          <DecisionTab tender={tender} analysis={analysis} onOpenTab={setTab} />
        </TabsContent>
      </Tabs>

      <DemoNote>
        Gói thầu {tender.code} · còn {Math.max(daysFromNow(tender.deadline), 0)} ngày đến hạn nộp.
        Kết quả phân tích được sinh từ dữ liệu demo và không thay thế thẩm định pháp lý.
      </DemoNote>
    </PageContainer>
  );
}
