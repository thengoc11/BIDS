"use client";

import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ChevronRight,
  FileCheck2,
  FileText,
  Handshake,
  Lightbulb,
  RefreshCw,
  Users,
} from "lucide-react";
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
import { StatusBadge } from "@/components/shared/status";
import { DemoNote, SectionLabel } from "@/components/shared/ui-bits";
import { cn } from "@/lib/utils";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { useBidPilot } from "@/lib/store";
import type { Recommendation, Tender, TenderAnalysis } from "@/lib/types";

const REC_ICON: Record<Recommendation["type"], React.ComponentType<{ className?: string }>> = {
  verify_cert: BadgeCheck,
  renew_certificate: RefreshCw,
  add_personnel: Users,
  joint_venture: Handshake,
  prepare_document: FileText,
  verify_document: FileCheck2,
  advisory: Lightbulb,
};

const REC_TONE: Record<Recommendation["type"], string> = {
  verify_cert: "bg-info-soft text-info-ink",
  renew_certificate: "bg-warning-soft text-warning-ink",
  add_personnel: "bg-info-soft text-info-ink",
  joint_venture: "bg-info-soft text-info-ink",
  prepare_document: "bg-warning-soft text-warning-ink",
  verify_document: "bg-warning-soft text-warning-ink",
  advisory: "bg-muted text-muted-foreground",
};

export function RecommendationsTab({
  tender,
  analysis,
  onOpenTab,
  onSelectRequirement,
}: {
  tender: Tender;
  analysis: TenderAnalysis;
  onOpenTab: (tab: "requirements" | "gaps" | "recommendations" | "decision") => void;
  onSelectRequirement: (id: string) => void;
}) {
  const { startAnalysis, applyRecommendation, run } = useBidPilot();
  const recs = analysis.recommendations;
  const bestFit = recs.reduce<number | null>(
    (best, rec) => (rec.estFit !== null && (best === null || rec.estFit > best) ? rec.estFit : best),
    analysis.verdict === "dat" ? analysis.fitScore : null,
  );
  const running = Boolean(run && !run.done && run.mode === "reevaluate");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold tracking-tight text-foreground">
            Đề xuất xử lý của AI
          </h2>
          <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-muted-foreground">
            {recs.length > 0
              ? `${recs.length} phương án khắc phục khoảng trống, xếp theo mức tác động tới Fit Score. Mỗi đề xuất được mô phỏng trên hồ sơ hiện tại trước khi bạn quyết định áp dụng.`
              : "Không còn khoảng trống cần khắc phục cho gói thầu này."}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => startAnalysis([tender.id], "reevaluate")}
          disabled={running}
          className="shrink-0"
        >
          <RefreshCw data-icon="inline-start" className={cn(running && "animate-spin")} />
          {running ? "Đang đánh giá lại…" : "Đánh giá lại"}
        </Button>
      </div>

      {bestFit !== null && recs.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-primary/20 bg-info-soft/60 px-3.5 py-2.5 text-[12.5px] text-info-ink">
          <span className="font-medium">Kịch bản tốt nhất:</span>
          <span>
            áp dụng đề xuất có tác động lớn nhất đưa Fit Score từ{" "}
            <span className="font-mono font-semibold">{analysis.fitScore}</span> lên{" "}
            <span className="font-mono font-semibold">{bestFit}</span>.
          </span>
          <span className="text-info-ink/80">
            Đây là ước tính mô phỏng, không phải kết quả thẩm định cuối cùng.
          </span>
        </div>
      )}

      {recs.length === 0 ? (
        <Empty className="border border-dashed border-success/30 bg-success-soft/40 py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="bg-success-soft text-success">
              <CheckCircle2 aria-hidden />
            </EmptyMedia>
            <EmptyTitle>Không còn đề xuất cần xử lý</EmptyTitle>
            <EmptyDescription>
              Hồ sơ năng lực đã đáp ứng toàn bộ điều kiện của gói thầu. Bước tiếp theo là chốt
              quyết định Bid/No-bid và chuẩn bị hồ sơ dự thầu.
            </EmptyDescription>
          </EmptyHeader>
          <Button onClick={() => onOpenTab("decision")}>
            Ra quyết định Bid/No-bid
            <ArrowRight data-icon="inline-end" />
          </Button>
        </Empty>
      ) : (
        <div className="flex flex-col gap-4">
          {recs.map((rec, index) => {
            const Icon = REC_ICON[rec.type];
            const actionable = Boolean(rec.action || rec.opensDialog);
            return (
              <Card key={rec.id} className="gap-4">
                <CardHeader className="gap-3">
                  <div className="flex flex-wrap items-start gap-3">
                    <span
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-lg",
                        REC_TONE[rec.type],
                      )}
                    >
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10.5px] tracking-wide text-muted-foreground uppercase">
                          Đề xuất {index + 1}
                        </span>
                        {rec.resolves.length > 1 && (
                          <span className="rounded-md bg-info-soft px-1.5 py-0.5 font-mono text-[10.5px] text-info-ink">
                            Khắc phục {rec.resolves.length} điều kiện
                          </span>
                        )}
                        {rec.opensDialog === "add-personnel" && (
                          <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10.5px] text-muted-foreground">
                            Cần bạn xác nhận hồ sơ nhân sự
                          </span>
                        )}
                      </div>
                      <CardTitle className="mt-1 text-[16px] leading-snug font-semibold text-balance">
                        {rec.title}
                      </CardTitle>
                    </div>

                    {rec.estFit !== null && rec.estDelta !== null && (
                      <div className="flex shrink-0 flex-col items-end gap-1.5 rounded-lg border border-border bg-muted/40 px-3 py-2">
                        <span className="font-mono text-[12px] font-semibold tabular">
                          Fit {analysis.fitScore} → {rec.estFit}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {rec.estVerdict && <StatusBadge status={rec.estVerdict} compact />}
                          <span
                            className={cn(
                              "rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-medium",
                              rec.estDelta >= 0
                                ? "bg-success-soft text-success-ink"
                                : "bg-danger-soft text-danger-ink",
                            )}
                          >
                            {rec.estDelta >= 0 ? "+" : ""}
                            {rec.estDelta}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1">
                    <SectionLabel>Lý do</SectionLabel>
                    <p className="text-[13px] leading-relaxed text-foreground/90">{rec.reason}</p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <SectionLabel>Điều kiện cần đáp ứng</SectionLabel>
                      <ul className="flex flex-col gap-1.5">
                        {rec.conditions.map((condition) => (
                          <li key={condition} className="flex items-start gap-2 text-[12.5px] leading-relaxed">
                            <span className="mt-1.5 size-1 shrink-0 rounded-full bg-muted-foreground/60" aria-hidden />
                            <span className="text-foreground/85">{condition}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <SectionLabel>Hành động tiếp theo</SectionLabel>
                      <p className="text-[12.5px] leading-relaxed text-foreground/85">
                        {rec.nextStep}
                      </p>
                    </div>
                  </div>

                  {rec.note && (
                    <DemoNote>{rec.note}</DemoNote>
                  )}

                  <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3.5">
                    <span className="rounded-md bg-muted px-2 py-1 text-[11.5px] text-muted-foreground">
                      Nỗ lực: {rec.effort}
                    </span>
                    <span className="rounded-md bg-muted px-2 py-1 text-[11.5px] text-muted-foreground">
                      Cần xử lý trước {fmtDate(rec.dueDate)}
                    </span>
                    {rec.requirementId && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-muted-foreground"
                        onClick={() => {
                          onSelectRequirement(rec.requirementId!);
                        }}
                      >
                        Xem điều kiện liên quan
                        <ChevronRight data-icon="inline-end" />
                      </Button>
                    )}
                    <div className="ml-auto flex flex-wrap items-center gap-2">
                      {actionable ? (
                        <Button onClick={() => applyRecommendation(tender.id, rec)}>
                          {rec.ctaLabel}
                        </Button>
                      ) : (
                        <span className="text-[12px] text-muted-foreground">
                          Không có hành động tự động cho đề xuất này
                        </span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {tender.fixes.length > 0 && (
        <Card className="gap-3">
          <CardHeader>
            <CardTitle className="text-[15px] font-semibold">
              Đã áp dụng cho gói thầu này ({tender.fixes.length})
            </CardTitle>
            <CardDescription className="text-[12.5px]">
              Mỗi thay đổi được AI tính lại ngay và ghi vào lịch sử phân tích.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-1.5 border-t border-border pt-3">
            {[...tender.fixes].reverse().map((fix) => (
              <div key={fix.id} className="flex items-start gap-2 text-[12.5px]">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
                <span className="min-w-0 flex-1 leading-snug text-foreground/90">{fix.title}</span>
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                  {fmtDateTime(fix.at)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <DemoNote>
        Kết quả mô phỏng dựa trên dữ liệu hồ sơ năng lực hiện tại. Khi áp dụng đề xuất, bạn nên
        kiểm tra lại tài liệu gốc trước khi nộp hồ sơ dự thầu.
      </DemoNote>
    </div>
  );
}
