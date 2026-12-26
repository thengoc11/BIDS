"use client";

import { ChevronLeft, ChevronRight, FileText, ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useBidPilot } from "@/lib/store";
import type { HsmtPage, Requirement } from "@/lib/types";
import { SectionLabel, DemoNote } from "@/components/shared/ui-bits";
import { LevelBadge } from "@/components/shared/status";

function PaperPage({
  tenderCode,
  page,
  totalPages,
  requirements,
  highlightId,
}: {
  tenderCode: string;
  page: HsmtPage;
  totalPages: number;
  requirements: Requirement[];
  highlightId?: string;
}) {
  return (
    <article className="paper-sheet mx-auto w-full max-w-[720px] rounded-lg border border-border px-6 py-7 sm:px-10 sm:py-10">
      <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
        <SectionLabel>Hồ sơ mời thầu · trích lục</SectionLabel>
        <span className="font-mono text-[11px] text-muted-foreground">{tenderCode}</span>
      </div>

      <h3 className="mt-5 text-lg leading-snug font-semibold text-balance text-foreground">
        {page.heading}
      </h3>

      <div className="mt-4 flex flex-col gap-3.5">
        {page.blocks.map((block, index) => {
          if (block.kind === "table" && block.headers && block.rows) {
            return (
              <div key={index} className="overflow-x-auto rounded-md border border-border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/70">
                    <tr>
                      {block.headers.map((h) => (
                        <th
                          key={h}
                          scope="col"
                          className="px-3 py-2 text-left text-xs font-semibold text-foreground"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rowIndex) => (
                      <tr key={rowIndex} className="border-t border-border align-top">
                        {row.map((cell, cellIndex) => (
                          <td
                            key={cellIndex}
                            className={cn(
                              "px-3 py-2 leading-relaxed",
                              cellIndex === 0 ? "w-44 text-muted-foreground" : "font-medium text-foreground",
                            )}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }

          if (block.kind === "quote") {
            const highlighted =
              Boolean(highlightId) && (block.reqIds ?? []).includes(highlightId ?? "");
            const linked = requirements.filter((r) => (block.reqIds ?? []).includes(r.id));
            return (
              <div
                key={index}
                className={cn(
                  "rounded-md border px-4 py-3.5",
                  highlighted
                    ? "border-warning/50 bg-warning-soft ring-1 ring-warning/25"
                    : "border-border bg-muted/40",
                )}
              >
                {linked.length > 0 && (
                  <div className="mb-2 flex flex-wrap items-center gap-1.5">
                    {linked.map((req) => (
                      <span
                        key={req.id}
                        className="inline-flex items-center gap-1.5 rounded-md bg-background/80 px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-foreground"
                      >
                        {req.code}
                        <LevelBadge level={req.level} short className="h-4 px-1 text-[10px]" />
                      </span>
                    ))}
                    {highlighted && (
                      <span className="ml-auto font-mono text-[10px] tracking-wider text-warning-ink uppercase">
                        Trích dẫn đang xem
                      </span>
                    )}
                  </div>
                )}
                <p className="text-[13.5px] leading-relaxed text-foreground">{block.text}</p>
              </div>
            );
          }

          return (
            <p key={index} className="text-[13.5px] leading-relaxed text-foreground/80">
              {block.text}
            </p>
          );
        })}
      </div>

      <div className="mt-8 flex items-center justify-center border-t border-border pt-4">
        <span className="font-mono text-[11px] tracking-wider text-muted-foreground">
          Trang {page.page} / {totalPages}
        </span>
      </div>
    </article>
  );
}

export function HsmtViewer() {
  const { state, viewer, closeViewer, setViewerPage, openViewer } = useBidPilot();
  const tender = state.tenders.find((t) => t.id === viewer?.tenderId);
  const doc = tender?.hsmt;
  const pages = doc ? [...doc.pages].sort((a, b) => a.page - b.page) : [];

  if (!tender || !doc || !viewer) return null;

  const current = pages.find((p) => p.page === viewer.page);
  const currentIndex = pages.findIndex((p) => p.page === viewer.page);
  const prev = currentIndex > 0 ? pages[currentIndex - 1] : undefined;
  const next = currentIndex >= 0 && currentIndex < pages.length - 1 ? pages[currentIndex + 1] : undefined;
  const pageRequirements = tender.requirements.filter((r) => r.page === viewer.page);
  const highlighted = tender.requirements.find((r) => r.id === viewer.requirementId);

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) closeViewer();
      }}
    >
      <SheetContent
        side="right"
        className="w-full gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:w-[88vw] data-[side=right]:sm:max-w-5xl"
        showCloseButton={false}
      >
        <SheetHeader className="flex-row items-center justify-between gap-3 space-y-0 border-b border-border px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-info-soft text-info-ink">
              <FileText className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <SheetTitle className="truncate text-sm font-semibold">
                HSMT gói {tender.code}
              </SheetTitle>
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                {doc.fileName} · {doc.totalPages} trang
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Trang trích lục trước"
              disabled={!prev}
              onClick={() => prev && setViewerPage(prev.page)}
            >
              <ChevronLeft />
            </Button>
            <span className="min-w-20 text-center font-mono text-xs tabular text-foreground">
              Tr. {viewer.page}
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Trang trích lục tiếp theo"
              disabled={!next}
              onClick={() => next && setViewerPage(next.page)}
            >
              <ChevronRight />
            </Button>
            <Button variant="ghost" size="sm" className="ml-1" onClick={closeViewer}>
              Đóng
            </Button>
          </div>
        </SheetHeader>

        <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_296px] lg:overflow-hidden">
          <div className="bg-background/70 p-4 sm:p-6 lg:overflow-y-auto">
            {current ? (
              <PaperPage
                tenderCode={tender.code}
                page={current}
                totalPages={doc.totalPages}
                requirements={tender.requirements}
                highlightId={viewer.requirementId}
              />
            ) : (
              <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-lg border border-dashed border-border bg-card p-8 text-center">
                <ScanLine className="size-6 text-muted-foreground" aria-hidden />
                <p className="text-sm font-medium">Trang {viewer.page} chưa được số hóa</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Bản demo chỉ số hóa các trang chứa điều kiện được trích dẫn. Chọn một trang
                  trong danh sách bên cạnh để xem nội dung.
                </p>
              </div>
            )}
          </div>

          <aside className="flex flex-col gap-5 border-t border-border bg-card p-4 lg:overflow-y-auto lg:border-t-0 lg:border-l">
            {highlighted && (
              <div className="flex flex-col gap-1.5 rounded-lg border border-warning/40 bg-warning-soft/70 p-3">
                <SectionLabel className="text-warning-ink">Đang đối chiếu</SectionLabel>
                <p className="font-mono text-[11px] font-medium text-warning-ink">
                  {highlighted.code} · Trang {highlighted.page}
                </p>
                <p className="text-[13px] leading-snug font-medium text-foreground">
                  {highlighted.title}
                </p>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <SectionLabel>Điều kiện trích từ trang này</SectionLabel>
              {pageRequirements.length === 0 ? (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Trang này không chứa điều kiện nào được AI trích xuất.
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {pageRequirements.map((req) => {
                    const active = req.id === viewer.requirementId;
                    return (
                      <li key={req.id}>
                        <button
                          type="button"
                          onClick={() =>
                            openViewer({
                              tenderId: tender.id,
                              page: req.page,
                              requirementId: req.id,
                            })
                          }
                          className={cn(
                            "flex w-full items-start gap-2 rounded-md border px-2.5 py-2 text-left transition-colors",
                            active
                              ? "border-warning/50 bg-warning-soft/60"
                              : "border-border hover:bg-muted/60",
                          )}
                        >
                          <span className="mt-0.5 font-mono text-[10.5px] font-medium text-muted-foreground">
                            {req.code}
                          </span>
                          <span className="text-[12.5px] leading-snug text-foreground">
                            {req.title}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <SectionLabel>
                Trang đã số hóa ({pages.length}/{doc.totalPages})
              </SectionLabel>
              {doc.isScan && (
                <p className="rounded-md bg-warning-soft px-2.5 py-1.5 text-[11.5px] leading-relaxed text-warning-ink">
                  Bản scan chất lượng thấp – một số nội dung cần đối chiếu bản gốc.
                </p>
              )}
              <div className="flex flex-wrap gap-1.5">
                {pages.map((p) => (
                  <button
                    key={p.page}
                    type="button"
                    onClick={() => setViewerPage(p.page)}
                    aria-current={p.page === viewer.page ? "true" : undefined}
                    title={p.heading}
                    className={cn(
                      "rounded-md border px-2 py-1 font-mono text-[11px] tabular transition-colors",
                      p.page === viewer.page
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-foreground/80 hover:bg-muted",
                    )}
                  >
                    {p.page === 1 ? "Bìa" : `Tr. ${p.page}`}
                  </button>
                ))}
              </div>
            </div>

            <DemoNote>
              Bản trích lục mô phỏng dùng cho trình diễn. Trích dẫn giữ nguyên số trang và nội
              dung điều kiện để đối chiếu với tab Yêu cầu.
            </DemoNote>
          </aside>
        </div>
      </SheetContent>
    </Sheet>
  );
}
