"use client";

import { useMemo, useState } from "react";
import { ListFilter, SearchX } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { StatusBadge, StatusIcon } from "@/components/shared/status";
import { PageRef } from "@/components/shared/ui-bits";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { LEVEL_LABEL, LEVEL_ORDER } from "@/lib/constants";
import { CATEGORY_FILTER_OPTIONS, STATUS_FILTER_OPTIONS } from "@/lib/options";
import { useBidPilot } from "@/lib/store";
import type {
  RequirementCategory,
  RequirementLevel,
  RequirementResult,
  Status,
  Tender,
  TenderAnalysis,
} from "@/lib/types";
import { RequirementDetail } from "./requirement-detail";

const ALL = "all";

const LEVEL_HINT: Record<RequirementLevel, string> = {
  loai_truc_tiep:
    "Không đáp ứng sẽ bị loại ở bước kiểm tra tính hợp lệ – ưu tiên xử lý trước.",
  bat_buoc: "Yêu cầu bắt buộc trong đánh giá năng lực và hồ sơ đề xuất.",
  cham_diem: "Tiêu chí chấm điểm kỹ thuật, không dùng để loại hồ sơ.",
};

export function RequirementsTab({
  tender,
  analysis,
  selectedId,
  onSelect,
}: {
  tender: Tender;
  analysis: TenderAnalysis;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const { openViewer } = useBidPilot();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const [levelFilter, setLevelFilter] = useState<RequirementLevel | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<RequirementCategory | "all">("all");
  const [statusFilter, setStatusFilter] = useState<Status | "all">("all");

  const filtered = useMemo(
    () =>
      analysis.results.filter((r) => {
        if (levelFilter !== "all" && r.requirement.level !== levelFilter) return false;
        if (categoryFilter !== "all" && r.requirement.category !== categoryFilter) return false;
        if (statusFilter !== "all" && r.status !== statusFilter) return false;
        return true;
      }),
    [analysis.results, levelFilter, categoryFilter, statusFilter],
  );

  const selectedResult = analysis.results.find((r) => r.requirement.id === selectedId) ?? null;
  const filtersActive =
    levelFilter !== "all" || categoryFilter !== "all" || statusFilter !== "all";
  const nonScoring = analysis.counts.total - analysis.counts.scoring;

  const resetFilters = () => {
    setLevelFilter("all");
    setCategoryFilter("all");
    setStatusFilter("all");
  };

  const groups = LEVEL_ORDER.map((level) => ({
    level,
    items: filtered.filter((r) => r.requirement.level === level),
  })).filter((group) => group.items.length > 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold tracking-tight text-foreground">
            Yêu cầu bóc tách từ HSMT
          </h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
            {analysis.counts.total} yêu cầu được trích xuất, trong đó {nonScoring} điều kiện dùng
            để kết luận đủ điều kiện và {analysis.counts.scoring} tiêu chí chấm điểm. Kết quả:{" "}
            <span className="font-medium text-foreground">{analysis.counts.dat} đạt</span> ·{" "}
            {analysis.counts.chuaChac} chưa chắc · {analysis.counts.khongDat} không đạt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ToggleGroup
            value={[levelFilter]}
            onValueChange={(next) => {
              const value = next[0];
              if (value) setLevelFilter(value as RequirementLevel | "all");
            }}
            spacing={2}
          >
            <ToggleGroupItem value="all" size="sm">
              Tất cả
            </ToggleGroupItem>
            <ToggleGroupItem value="loai_truc_tiep" size="sm">
              Loại trực tiếp
            </ToggleGroupItem>
            <ToggleGroupItem value="bat_buoc" size="sm">
              Bắt buộc
            </ToggleGroupItem>
            <ToggleGroupItem value="cham_diem" size="sm">
              Chấm điểm
            </ToggleGroupItem>
          </ToggleGroup>

          <Select
            items={CATEGORY_FILTER_OPTIONS}
            value={categoryFilter}
            onValueChange={(v) => setCategoryFilter((v ?? ALL) as RequirementCategory | "all")}
          >
            <SelectTrigger className="w-[168px]" size="sm" aria-label="Lọc theo nhóm yêu cầu">
              <SelectValue placeholder="Nhóm yêu cầu" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {CATEGORY_FILTER_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select
            items={STATUS_FILTER_OPTIONS}
            value={statusFilter}
            onValueChange={(v) => setStatusFilter((v ?? ALL) as Status | "all")}
          >
            <SelectTrigger className="w-[128px]" size="sm" aria-label="Lọc theo trạng thái đối chiếu">
              <SelectValue placeholder="Trạng thái" />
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
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-5">
          {groups.length === 0 ? (
            <Empty className="border border-dashed border-border bg-muted/30">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SearchX aria-hidden />
                </EmptyMedia>
                <EmptyTitle>Không có yêu cầu nào khớp bộ lọc</EmptyTitle>
                <EmptyDescription>
                  Điều chỉnh bộ lọc loại yêu cầu, nhóm hoặc trạng thái đối chiếu.
                </EmptyDescription>
              </EmptyHeader>
              {filtersActive && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-[13px] font-medium text-primary underline-offset-2 hover:underline"
                >
                  Xóa bộ lọc
                </button>
              )}
            </Empty>
          ) : (
            groups.map((group) => (
              <section key={group.level} className="flex flex-col gap-2">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <h3 className="text-[13px] font-semibold tracking-tight text-foreground">
                    {LEVEL_LABEL[group.level]}
                  </h3>
                  <span className="font-mono text-[11px] text-muted-foreground tabular">
                    {group.items.length}
                  </span>
                  <span className="w-full text-[12px] leading-relaxed text-muted-foreground sm:w-auto">
                    {LEVEL_HINT[group.level]}
                  </span>
                </div>
                <Card className="gap-0 py-0">
                  <CardContent className="divide-y divide-border px-0">
                    {group.items.map((result) => (
                      <RequirementRow
                        key={result.requirement.id}
                        result={result}
                        active={selectedId === result.requirement.id}
                        onSelect={() => onSelect(result.requirement.id)}
                        onOpenPage={() =>
                          openViewer({
                            tenderId: tender.id,
                            page: result.requirement.page,
                            requirementId: result.requirement.id,
                          })
                        }
                      />
                    ))}
                  </CardContent>
                </Card>
              </section>
            ))
          )}
        </div>

        {isDesktop && (
          <aside className="lg:sticky lg:top-20">
            <Card className="gap-0 py-0">
              <CardHeader className="border-b border-border px-4 py-3">
                <div className="flex items-center gap-2">
                  <ListFilter className="size-3.5 text-muted-foreground" aria-hidden />
                  <span className="text-[12.5px] font-semibold text-foreground">
                    Chi tiết điều kiện
                  </span>
                </div>
              </CardHeader>
              <CardContent className="px-4 py-4">
                {selectedResult ? (
                  <RequirementDetail tender={tender} result={selectedResult} />
                ) : (
                  <div className="flex flex-col items-center gap-2 py-10 text-center">
                    <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <ListFilter className="size-4" aria-hidden />
                    </span>
                    <p className="text-[13px] font-medium text-foreground">
                      Chọn một điều kiện để xem chi tiết
                    </p>
                    <p className="max-w-[260px] text-[12px] leading-relaxed text-muted-foreground">
                      Bạn sẽ thấy nội dung trích từ HSMT, trang nguồn, lập luận của AI và bằng
                      chứng đối chiếu trong hồ sơ năng lực.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </aside>
        )}
      </div>

      {!isDesktop && (
        <Sheet
          open={Boolean(selectedResult)}
          onOpenChange={(open) => {
            if (!open) onSelect(null);
          }}
        >
          <SheetContent
            side="right"
            className="w-full gap-0 overflow-y-auto p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
          >
            <SheetHeader className="border-b border-border px-4 py-3 text-left">
              <SheetTitle className="text-[14px] font-semibold">Chi tiết điều kiện</SheetTitle>
            </SheetHeader>
            <div className="p-4">
              {selectedResult && <RequirementDetail tender={tender} result={selectedResult} />}
            </div>
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}

function RequirementRow({
  result,
  active,
  onSelect,
  onOpenPage,
}: {
  result: RequirementResult;
  active: boolean;
  onSelect: () => void;
  onOpenPage: () => void;
}) {
  const req = result.requirement;
  return (
    <div
      className={cn(
        "flex items-start gap-3 px-4 py-3 transition-colors",
        active ? "bg-info-soft/60" : "hover:bg-muted/40",
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={active}
        className="flex min-w-0 flex-1 items-start gap-3 rounded-sm text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        <span
          className={cn(
            "mt-0.5 shrink-0",
            result.status === "dat"
              ? "text-success"
              : result.status === "khong_dat"
                ? "text-danger"
                : "text-warning",
          )}
        >
          <StatusIcon status={result.status} className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-mono text-[11px] text-muted-foreground">{req.code}</span>
            <span className="text-[13.5px] leading-snug font-medium text-foreground">
              {req.title}
            </span>
          </span>
          <span className="mt-1 line-clamp-2 block text-[12.5px] leading-relaxed text-muted-foreground">
            {result.evidence}
          </span>
          <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {req.threshold && (
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground">
                Ngưỡng: {req.threshold}
              </span>
            )}
            {result.scoreEstimate && (
              <span className="rounded bg-info-soft px-1.5 py-0.5 font-mono text-[10.5px] text-info-ink">
                Ước tính {result.scoreEstimate.value}/{result.scoreEstimate.max} điểm
              </span>
            )}
            <span className="font-mono text-[10.5px] text-muted-foreground tabular">
              Tin cậy {Math.round(result.confidence * 100)}%
            </span>
          </span>
        </span>
      </button>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <StatusBadge status={result.status} compact />
        <PageRef page={req.page} onClick={onOpenPage} />
      </div>
    </div>
  );
}
