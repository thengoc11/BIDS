"use client";

import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Circle, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  ANALYZE_STEPS,
  REEVALUATE_STEPS,
  useBidPilot,
} from "@/lib/store";
import { STATUS_LABEL } from "@/lib/constants";
import { StatusBadge } from "@/components/shared/status";
import { SectionLabel } from "@/components/shared/ui-bits";

export function AnalysisRunDialog() {
  const router = useRouter();
  const { run, state, closeRun } = useBidPilot();
  if (!run) return null;

  const steps = run.mode === "reevaluate" ? REEVALUATE_STEPS : ANALYZE_STEPS;
  const tenders = state.tenders.filter((t) => run.tenderIds.includes(t.id));
  const done = run.done;
  const single = tenders.length === 1;

  const goToTender = (id: string) => {
    closeRun();
    router.push(`/tenders/${id}`);
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && done) closeRun();
      }}
    >
      <DialogContent className="max-w-xl sm:max-w-xl gap-5" showCloseButton={done}>
        <DialogHeader>
          <span className="flex size-10 items-center justify-center rounded-lg bg-info-soft text-info-ink">
            {done ? (
              <CheckCircle2 className="size-5" aria-hidden />
            ) : (
              <Sparkles className="size-5 animate-pulse" aria-hidden />
            )}
          </span>
          <DialogTitle className="mt-1 text-lg">
            {done
              ? run.mode === "reevaluate"
                ? "Đánh giá lại hoàn tất"
                : "Phân tích AI hoàn tất"
              : run.mode === "reevaluate"
                ? "Đang đánh giá lại hồ sơ"
                : "AI đang đọc hồ sơ mời thầu"}
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            {single
              ? `${tenders[0]?.code} · ${tenders[0]?.shortName}`
              : `${tenders.length} gói thầu được xử lý song song bởi BidPilot Reasoner`}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
            <span>{done ? "Hoàn tất" : "Đang xử lý"}</span>
            <span className="tabular text-foreground">{Math.round(run.percent)}%</span>
          </div>
          <Progress value={run.percent} className="w-full gap-0" />
        </div>

        <ol className="flex flex-col gap-1">
          {steps.map((step, index) => {
            const stepDone = run.percent >= step.to;
            const active = !stepDone && index === run.stepIndex && !done;
            return (
              <li
                key={step.label}
                className={cn(
                  "flex items-start gap-2.5 rounded-md px-2 py-1.5 text-[13px] transition-colors",
                  active && "bg-info-soft/70",
                )}
              >
                {stepDone ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                ) : active ? (
                  <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-primary" aria-hidden />
                ) : (
                  <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground/50" aria-hidden />
                )}
                <span
                  className={cn(
                    "leading-snug",
                    stepDone || active ? "text-foreground" : "text-muted-foreground",
                    active && "font-medium",
                  )}
                >
                  {step.label}
                </span>
              </li>
            );
          })}
        </ol>

        {done && (
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-3">
            <SectionLabel>Kết quả</SectionLabel>
            <ul className="flex flex-col gap-2">
              {tenders.map((tender) => {
                const before = run.before[tender.id];
                const after = run.after[tender.id];
                if (!after) return null;
                return (
                  <li
                    key={tender.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md bg-card px-3 py-2 text-sm"
                  >
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {tender.code}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium">
                      {tender.shortName}
                    </span>
                    {before && run.mode === "reevaluate" ? (
                      <span className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                        <span className="font-mono tabular">{before.fit}</span>
                        <ArrowRight className="size-3" aria-hidden />
                        <span className="font-mono font-medium text-foreground tabular">
                          {after.fit}
                        </span>
                      </span>
                    ) : (
                      <span className="font-mono text-[12px] text-muted-foreground">
                        Fit <span className="font-medium text-foreground">{after.fit}</span>
                      </span>
                    )}
                    <StatusBadge status={after.verdict} compact />
                    {before && before.verdict !== after.verdict && (
                      <span className="w-full text-[11.5px] text-muted-foreground">
                        Phán quyết thay đổi: {STATUS_LABEL[before.verdict]} →{" "}
                        {STATUS_LABEL[after.verdict]}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <DialogFooter className="gap-2 sm:justify-end">
          {done ? (
            single ? (
              <>
                <Button variant="outline" onClick={closeRun}>
                  Đóng
                </Button>
                <Button onClick={() => goToTender(tenders[0].id)}>
                  Xem kết quả phân tích
                  <ArrowRight data-icon="inline-end" />
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={closeRun}>
                  Đóng
                </Button>
                <Button
                  onClick={() => {
                    closeRun();
                    router.push("/tenders");
                  }}
                >
                  Xem danh mục gói thầu
                  <ArrowRight data-icon="inline-end" />
                </Button>
              </>
            )
          ) : (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {run.mode === "reevaluate"
                ? "AI đang đối chiếu lại toàn bộ điều kiện với hồ sơ năng lực vừa cập nhật."
                : "Bóc tách yêu cầu, đối chiếu hồ sơ năng lực và gắn trích dẫn trang nguồn."}
            </p>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
