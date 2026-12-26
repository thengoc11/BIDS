"use client";

import { ArrowRight, ChevronRight, CircleCheck, ShieldAlert } from "lucide-react";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { LevelBadge, SeverityBadge, StatusBadge } from "@/components/shared/status";
import { PageRef, SectionLabel } from "@/components/shared/ui-bits";
import { fmtDate, fmtTY } from "@/lib/format";
import { useBidPilot } from "@/lib/store";
import type { Gap, Recommendation, Tender, TenderAnalysis } from "@/lib/types";

function recommendationsForGap(
  analysis: TenderAnalysis,
  gap: Gap,
): Recommendation[] {
  return analysis.recommendations.filter(
    (rec) => rec.requirementId === gap.requirementId || rec.resolves.includes(gap.requirementId),
  );
}

export function GapsTab({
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
  const { openViewer, applyRecommendation } = useBidPilot();
  const eliminatingGaps = analysis.gaps.filter((g) => g.level === "loai_truc_tiep");
  const eliminatingRequirements = analysis.results.filter(
    (r) => r.requirement.level === "loai_truc_tiep",
  );

  if (analysis.gaps.length === 0) {
    return (
      <Empty className="border border-dashed border-success/30 bg-success-soft/40 py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon" className="bg-success-soft text-success">
            <CircleCheck aria-hidden />
          </EmptyMedia>
          <EmptyTitle>Không còn khoảng trống nào</EmptyTitle>
          <EmptyDescription>
            Toàn bộ điều kiện bắt buộc và loại trực tiếp đã được đáp ứng theo hồ sơ năng lực hiện
            tại. Bạn có thể chuyển sang bước chốt quyết định Bid/No-bid.
          </EmptyDescription>
        </EmptyHeader>
        <Button onClick={() => onOpenTab("decision")}>
          Ra quyết định Bid/No-bid
          <ArrowRight data-icon="inline-end" />
        </Button>
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-[17px] font-semibold tracking-tight text-foreground">
          Khoảng trống & rủi ro
        </h2>
        <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-muted-foreground">
          {analysis.gaps.length} khoảng trống giữa yêu cầu của HSMT và năng lực hiện tại, trong đó{" "}
          {eliminatingGaps.length} điều kiện loại trực tiếp. Mỗi khoảng trống đi kèm nguyên nhân,
          ảnh hưởng và phương án xử lý cụ thể.
        </p>
      </div>

      {eliminatingGaps.length > 0 && (
        <Alert variant="destructive" className="border-danger/30 bg-danger-soft">
          <ShieldAlert aria-hidden />
          <AlertTitle className="text-[13.5px] font-semibold text-danger-ink">
            {eliminatingGaps.length} điều kiện loại trực tiếp chưa đáp ứng
          </AlertTitle>
          <AlertDescription className="text-[12.5px] leading-relaxed text-danger-ink/90">
            Hồ sơ dự thầu có thể bị loại ở bước kiểm tra tính hợp lệ nếu không xử lý trước ngày{" "}
            {fmtDate(tender.deadline)}. Ưu tiên xử lý các khoảng trống được đánh dấu “Nghiêm
            trọng” bên dưới.
          </AlertDescription>
          <AlertAction>
            <Button variant="outline" size="sm" onClick={() => onOpenTab("recommendations")}>
              Xem đề xuất xử lý
            </Button>
          </AlertAction>
        </Alert>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          {analysis.gaps.map((gap) => {
            const recs = recommendationsForGap(analysis, gap);
            const result = analysis.results.find((r) => r.requirement.id === gap.requirementId);
            return (
              <Card key={gap.id} className="gap-3">
                <CardHeader className="gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={gap.severity} />
                    <LevelBadge level={gap.level} short />
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {gap.code} · Trang {gap.page}
                    </span>
                    <span className="ml-auto">
                      <StatusBadge status={gap.status} compact />
                    </span>
                  </div>
                  <CardTitle className="text-[15px] leading-snug font-semibold text-balance">
                    {gap.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <SectionLabel>Ảnh hưởng nếu không xử lý</SectionLabel>
                      <p className="text-[12.5px] leading-relaxed text-foreground/90">
                        {gap.impact}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <SectionLabel>Nguyên nhân</SectionLabel>
                      <p className="text-[12.5px] leading-relaxed text-foreground/90">
                        {gap.cause}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-3">
                    <SectionLabel>
                      Phương án xử lý đề xuất ({recs.length})
                    </SectionLabel>
                    {recs.length === 0 ? (
                      <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                        Chưa có phương án khắc phục nhanh từ nguồn lực hiện có. Cân nhắc liên danh
                        hoặc không theo đuổi gói thầu.
                      </p>
                    ) : (
                      <ul className="flex flex-col gap-2">
                        {recs.slice(0, 3).map((rec) => (
                          <li
                            key={rec.id}
                            className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-card px-3 py-2 ring-1 ring-border"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-[13px] leading-snug font-medium text-foreground">
                                {rec.title}
                              </p>
                              {rec.estFit !== null && rec.estDelta !== null && (
                                <p className="mt-1 font-mono text-[11px] text-muted-foreground tabular">
                                  Fit Score {analysis.fitScore} → {rec.estFit} (
                                  {rec.estDelta >= 0 ? "+" : ""}
                                  {rec.estDelta}) · {rec.type === "joint_venture" ? "mô phỏng liên danh" : "mô phỏng xử lý"}
                                </p>
                              )}
                            </div>
                            {rec.action || rec.opensDialog ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => applyRecommendation(tender.id, rec)}
                              >
                                {rec.ctaLabel}
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => onOpenTab("recommendations")}
                              >
                                Xem đề xuất
                              </Button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="link"
                      size="sm"
                      className="h-auto px-0"
                      onClick={() => {
                        onSelectRequirement(gap.requirementId);
                      }}
                    >
                      Xem chi tiết điều kiện {gap.code}
                      <ChevronRight data-icon="inline-end" />
                    </Button>
                    {result && (
                      <PageRef
                        page={result.requirement.page}
                        onClick={() =>
                          openViewer({
                            tenderId: tender.id,
                            page: result.requirement.page,
                            requirementId: result.requirement.id,
                          })
                        }
                      />
                    )}
                    <span className="ml-auto text-[11.5px] text-muted-foreground">
                      Xử lý trước {fmtDate(gap.dueDate)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-20">
          <Card className="gap-3">
            <CardHeader>
              <CardTitle className="text-[15px] font-semibold">
                Bảng theo dõi điều kiện loại trực tiếp
              </CardTitle>
              <CardDescription className="text-[12.5px]">
                {eliminatingRequirements.filter((r) => r.status !== "dat").length}/
                {eliminatingRequirements.length} điều kiện chưa đạt hoặc chưa xác minh.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 border-t border-border pt-3">
              {eliminatingRequirements.map((result) => {
                const req = result.requirement;
                return (
                  <div
                    key={req.id}
                    className="flex items-start gap-2 rounded-lg border border-border px-2.5 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] leading-snug font-medium text-foreground">
                        {req.title}
                      </p>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <StatusBadge status={result.status} compact />
                        <PageRef
                          page={req.page}
                          onClick={() =>
                            openViewer({ tenderId: tender.id, page: req.page, requirementId: req.id })
                          }
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card className="gap-3">
            <CardHeader>
              <CardTitle className="text-[15px] font-semibold">Tác động tới quyết định</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 border-t border-border pt-3 text-[12.5px] leading-relaxed text-foreground/90">
              <p>
                Giá trị gói thầu: <span className="font-mono tabular">{fmtTY(tender.value)}</span>.
                Mức đáp ứng hiện tại:{" "}
                <span className="font-medium">{analysis.eligibilityScore}/100</span>.
              </p>
              <p className="text-muted-foreground">
                {analysis.gaps.length <= 1
                  ? "Với một khoảng trống duy nhất, gói thầu vẫn có thể theo đuổi nếu xử lý xong trước hạn nộp."
                  : "Từ hai khoảng trống trở lên, chi phí xử lý tăng nhanh và rủi ro bị loại cao hơn – cân nhắc liên danh hoặc dồn nguồn lực cho gói khác."}
              </p>
              <Button variant="outline" size="sm" className="mt-1 w-fit" onClick={() => onOpenTab("decision")}>
                Xem khuyến nghị Bid/No-bid
                <ArrowRight data-icon="inline-end" />
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
