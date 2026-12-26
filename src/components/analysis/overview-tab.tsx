"use client";

import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock,
  ShieldAlert,
  Sparkles,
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
import { StatusBadge } from "@/components/shared/status";
import { PageRef, SectionLabel } from "@/components/shared/ui-bits";
import { cn } from "@/lib/utils";
import { useBidPilot } from "@/lib/store";
import { fmtDate, fmtDateTime, fmtDeadline } from "@/lib/format";
import type { Tender, TenderAnalysis } from "@/lib/types";

export function OverviewTab({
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
  const { state, openViewer } = useBidPilot();
  const history = state.history.filter((h) => h.tenderId === tender.id).slice(0, 5);
  const eliminating = analysis.results.filter((r) => r.requirement.level === "loai_truc_tiep");
  const resolvedCount = tender.fixes.length;

  const facts: { label: string; value: React.ReactNode }[] = [
    { label: "Mã gói thầu", value: <span className="font-mono">{tender.code}</span> },
    { label: "Chủ đầu tư", value: tender.investor },
    { label: "Lĩnh vực", value: `${tender.sector} · ${tender.field}` },
    { label: "Thời gian thực hiện", value: tender.contractDuration },
    { label: "Phương thức lựa chọn", value: tender.selectionMethod },
    { label: "Địa điểm", value: tender.location },
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)] lg:items-start">
      <div className="flex min-w-0 flex-col gap-5">
        <Card className="gap-3">
          <CardHeader>
            <CardTitle className="text-[15px] font-semibold">Tóm tắt gói thầu</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-[13.5px] leading-relaxed text-foreground/90">{tender.summary}</p>
            <dl className="grid gap-x-6 gap-y-3 border-t border-border pt-4 sm:grid-cols-2">
              {facts.map((fact) => (
                <div key={fact.label} className="flex flex-col gap-0.5">
                  <dt className="text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase">
                    {fact.label}
                  </dt>
                  <dd className="text-[13px] leading-snug font-medium text-foreground">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <Card className="gap-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
              <Sparkles className="size-4 text-primary" aria-hidden />
              Đánh giá tổng thể của AI
            </CardTitle>
            <CardDescription className="text-[13px] leading-relaxed">
              {analysis.summary}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 border-t border-border pt-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <SectionLabel>Điểm mạnh của doanh nghiệp</SectionLabel>
              {analysis.strengths.length === 0 ? (
                <p className="text-[12.5px] text-muted-foreground">
                  Chưa có điều kiện nào được xác nhận đạt.
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {analysis.strengths.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-[13px] leading-snug">
                      <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
                      <span className="text-foreground/90">{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <SectionLabel>Rủi ro trọng yếu</SectionLabel>
              {analysis.risks.length === 0 ? (
                <p className="text-[12.5px] text-muted-foreground">
                  Không phát hiện rủi ro trọng yếu từ dữ liệu hiện có.
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {analysis.risks.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-[13px] leading-snug">
                      <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-danger" aria-hidden />
                      <span className="text-foreground/90">{item}</span>
                    </li>
                  ))}
                </ul>
              )}
              {analysis.gaps.length > 0 && (
                <Button
                  variant="link"
                  size="sm"
                  className="h-auto w-fit px-0"
                  onClick={() => onOpenTab("gaps")}
                >
                  Xem phân tích khoảng trống
                  <ArrowRight data-icon="inline-end" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="gap-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
              <CalendarClock className="size-4 text-primary" aria-hidden />
              Việc cần làm trước hạn nộp
            </CardTitle>
            <CardDescription className="text-[13px]">
              Hạn đóng thầu {fmtDeadline(tender.deadline)} – còn {analysis.daysToDeadline} ngày.
              {analysis.todo.length > 0
                ? ` Còn ${analysis.todo.length} việc cần xử lý.`
                : " Không còn việc tồn đọng."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 border-t border-border pt-4">
            {analysis.todo.length === 0 ? (
              <div className="flex items-start gap-2 rounded-lg border border-success/25 bg-success-soft px-3.5 py-3">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                <p className="text-[13px] leading-relaxed text-success-ink">
                  Tất cả điều kiện đã được đáp ứng. Chuyển sang bước chuẩn bị hồ sơ dự thầu và
                  chốt quyết định Bid.
                </p>
              </div>
            ) : (
              <ol className="flex flex-col gap-1.5">
                {analysis.todo.map((item, index) => (
                  <li
                    key={item.id}
                    className="flex items-start gap-3 rounded-lg border border-border px-3 py-2.5"
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-semibold",
                        item.severity === "nghiem_trong"
                          ? "bg-danger-soft text-danger-ink"
                          : item.severity === "cao"
                            ? "bg-warning-soft text-warning-ink"
                            : "bg-muted text-muted-foreground",
                      )}
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] leading-snug font-medium text-foreground">
                        {item.title}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                        <Clock className="size-3" aria-hidden />
                        Trước ngày {fmtDate(item.dueDate)} (03 ngày trước hạn nộp)
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="shrink-0"
                      onClick={() => onOpenTab("recommendations")}
                    >
                      Xử lý
                    </Button>
                  </li>
                ))}
              </ol>
            )}

            {resolvedCount > 0 && (
              <div className="flex flex-col gap-2 border-t border-border pt-3">
                <SectionLabel>Đã hoàn tất ({resolvedCount})</SectionLabel>
                <ul className="flex flex-col gap-1.5">
                  {[...tender.fixes].reverse().map((fix) => (
                    <li key={fix.id} className="flex items-start gap-2 text-[12.5px]">
                      <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
                      <span className="min-w-0 flex-1 text-foreground/85">{fix.title}</span>
                      <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                        {fmtDateTime(fix.at)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        <Card className="gap-3">
          <CardHeader>
            <CardTitle className="text-[15px] font-semibold">
              Điều kiện loại trực tiếp
            </CardTitle>
            <CardDescription className="text-[13px]">
              {eliminating.length} điều kiện tiên quyết – vi phạm một điều kiện là hồ sơ bị loại.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-1 border-t border-border pt-3">
            {eliminating.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">
                HSMT không có điều kiện loại trực tiếp nào được bóc tách.
              </p>
            ) : (
              eliminating.map((result) => {
                const req = result.requirement;
                return (
                  <div
                    key={req.id}
                    className="flex items-start gap-2.5 rounded-lg px-1 py-2 transition-colors hover:bg-muted/50"
                  >
                    <button
                      type="button"
                      className="flex min-w-0 flex-1 items-start gap-2 text-left"
                      onClick={() => onSelectRequirement(req.id)}
                    >
                      <span className="mt-0.25 font-mono text-[11px] text-muted-foreground">
                        {req.code}
                      </span>
                      <span className="min-w-0 flex-1 text-[13px] leading-snug text-foreground">
                        {req.title}
                      </span>
                    </button>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <StatusBadge status={result.status} compact />
                      <PageRef
                        page={req.page}
                        onClick={() =>
                          openViewer({ tenderId: tender.id, page: req.page, requirementId: req.id })
                        }
                      />
                    </div>
                  </div>
                );
              })
            )}
            <Button
              variant="link"
              size="sm"
              className="h-auto w-fit px-0"
              onClick={() => onOpenTab("requirements")}
            >
              Xem toàn bộ {analysis.counts.total} yêu cầu
              <ChevronRight data-icon="inline-end" />
            </Button>
          </CardContent>
        </Card>

        {analysis.jointVentureNames.length > 0 && (
          <Card className="gap-3">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
                <Users className="size-4 text-primary" aria-hidden />
                Liên danh đang tính
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 border-t border-border pt-3">
              {analysis.jointVentureNames.map((name) => (
                <p key={name} className="text-[13px] text-foreground">
                  {name}
                </p>
              ))}
              <p className="text-[12px] leading-relaxed text-muted-foreground">
                Năng lực, chứng chỉ và nhân sự của thành viên liên danh được tính khi đối chiếu
                điều kiện. Cần bổ sung thỏa thuận liên danh theo Mẫu số 03.
              </p>
            </CardContent>
          </Card>
        )}

        <Card className="gap-3">
          <CardHeader>
            <CardTitle className="text-[15px] font-semibold">Lịch sử đánh giá</CardTitle>
            <CardDescription className="text-[13px]">
              Tạo ngày {fmtDate(tender.createdAt)} · {history.length} lần ghi nhận thay đổi
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-0 border-t border-border pt-3">
            <ol className="flex flex-col">
              {history.length === 0 && (
                <li className="text-[12.5px] text-muted-foreground">Chưa có lần đánh giá nào.</li>
              )}
              {history.map((entry, index) => (
                <li key={entry.id} className="flex gap-3">
                  <div className="relative flex w-3 shrink-0 justify-center">
                    {index !== history.length - 1 && (
                      <span className="absolute top-3 -bottom-1 w-px bg-border" aria-hidden />
                    )}
                    <span className="relative mt-1.5 size-1.5 rounded-full bg-primary ring-4 ring-card" aria-hidden />
                  </div>
                  <div className={cn("min-w-0 flex-1", index !== history.length - 1 && "pb-3.5")}>
                    <p className="text-[12.5px] leading-snug font-medium text-foreground">
                      {entry.kind === "initial"
                        ? "Phân tích HSMT"
                        : entry.kind === "reevaluate"
                          ? "Đánh giá lại"
                          : entry.note ?? "Cập nhật hồ sơ"}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-muted-foreground tabular">
                      <span>{fmtDateTime(entry.at)}</span>
                      <span aria-hidden>·</span>
                      <span>
                        Fit {entry.fitBefore !== null ? `${entry.fitBefore} → ` : ""}
                        {entry.fitAfter}
                      </span>
                      <span aria-hidden>·</span>
                      <span className="font-sans">{entry.actor}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
