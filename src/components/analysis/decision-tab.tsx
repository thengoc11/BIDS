"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, RefreshCw, Save, ShieldAlert, Sparkles } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { AdvisoryBadge, DecisionBadge, SeverityBadge, StatusBadge } from "@/components/shared/status";
import { DemoNote, ScoreMeter, SectionLabel } from "@/components/shared/ui-bits";
import { cn } from "@/lib/utils";
import { advisoryForDecision } from "@/lib/engine";
import { ADVISORY_DESC, DECISION_LABEL, DECISION_SHORT } from "@/lib/constants";
import { fmtDateTime, fmtDeadline, fmtTY, fmtVND } from "@/lib/format";
import { fitTone } from "@/lib/portfolio";
import { useBidPilot } from "@/lib/store";
import type { DecisionType, Tender, TenderAnalysis } from "@/lib/types";

const DECISION_OPTIONS: { value: DecisionType; desc: string }[] = [
  { value: "bid", desc: "Nên tham gia – đủ cơ sở theo đuổi gói thầu." },
  {
    value: "conditional_bid",
    desc: "Chỉ tham gia nếu xử lý xong các điều kiện còn thiếu trước hạn nộp.",
  },
  { value: "no_bid", desc: "Không nên theo đuổi – dồn nguồn lực cho gói khác." },
];

function BasisRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5 py-3.5 sm:grid sm:grid-cols-[190px_minmax(0,1fr)] sm:gap-4">
      <dt className="text-[12.5px] font-medium text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-[13px] leading-relaxed text-foreground">{children}</dd>
    </div>
  );
}

export function DecisionTab({
  tender,
  analysis,
  onOpenTab,
}: {
  tender: Tender;
  analysis: TenderAnalysis;
  onOpenTab: (tab: "requirements" | "gaps" | "recommendations" | "decision") => void;
}) {
  const { state, saveDecision, startAnalysis, run } = useBidPilot();
  const saved = tender.decision ?? null;
  const [editing, setEditing] = useState(!saved);
  const [decision, setDecision] = useState<DecisionType | null>(saved?.decision ?? null);
  const [note, setNote] = useState(saved?.note ?? "");

  const aiDecision = advisoryForDecision(analysis.advisory);
  const current = state.decisions.filter((d) => d.tenderId === tender.id);
  const stale =
    saved &&
    (saved.fitAt !== analysis.fitScore || saved.verdictAt !== analysis.verdict);
  const running = Boolean(run && !run.done && run.mode === "reevaluate");
  const eliminatingGaps = analysis.gaps.filter((g) => g.level === "loai_truc_tiep");

  const submit = () => {
    if (!decision) return;
    saveDecision(tender.id, decision, note.trim());
    setEditing(false);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
      <div className="flex min-w-0 flex-col gap-5">
        <Card className="gap-0">
          <CardHeader className="pb-3">
            <CardTitle className="text-[15px] font-semibold">Cơ sở ra quyết định</CardTitle>
            <CardDescription className="text-[13px]">
              Tổng hợp từ phán quyết đủ điều kiện, khoảng trống và giá trị cơ hội của gói thầu.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-4 sm:px-6">
            <dl className="divide-y divide-border border-t border-border">
              <BasisRow label="Mức độ phù hợp">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-[15px] font-semibold tabular">
                    {analysis.fitScore}/100
                  </span>
                  <ScoreMeter
                    value={analysis.fitScore}
                    className="w-32"
                    fillClassName={fitTone(analysis.fitScore)}
                    label="Fit Score"
                  />
                  <span className="text-[12px] text-muted-foreground">
                    Điều kiện {analysis.fitComponents.eligibility} · Bối cảnh{" "}
                    {Math.round(
                      (analysis.fitComponents.sector +
                        analysis.fitComponents.capacity +
                        analysis.fitComponents.timeline) /
                        3,
                    )}
                    · Dữ liệu {analysis.fitComponents.dataConfidence}
                  </span>
                </div>
              </BasisRow>

              <BasisRow label="Khả năng đáp ứng điều kiện">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={analysis.verdict} />
                  <span className="font-mono text-[12.5px] text-muted-foreground tabular">
                    {analysis.counts.dat} đạt · {analysis.counts.chuaChac} chưa chắc ·{" "}
                    {analysis.counts.khongDat} không đạt
                  </span>
                </div>
              </BasisRow>

              <BasisRow label="Giá trị cơ hội">
                <span className="font-mono font-semibold">{fmtTY(tender.value)}</span>{" "}
                <span className="text-[12px] text-muted-foreground tabular">
                  ({fmtVND(tender.value)})
                </span>
                <span className="mt-1 block text-[12.5px] text-muted-foreground">
                  Hạn nộp {fmtDeadline(tender.deadline)} – còn {analysis.daysToDeadline} ngày.
                </span>
              </BasisRow>

              <BasisRow label="Rủi ro bị loại trực tiếp">
                {eliminatingGaps.length === 0 ? (
                  <span className="flex items-center gap-2 text-success-ink">
                    <CheckCircle2 className="size-4" aria-hidden />
                    Không có điều kiện loại trực tiếp nào đang mở.
                  </span>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {eliminatingGaps.map((gap) => (
                      <li key={gap.id} className="flex flex-wrap items-center gap-2">
                        <ShieldAlert className="size-3.5 text-danger" aria-hidden />
                        <span className="font-medium">{gap.code}</span>
                        <span>{gap.title}</span>
                        <SeverityBadge severity={gap.severity} />
                      </li>
                    ))}
                  </ul>
                )}
              </BasisRow>

              <BasisRow label="Chi phí & nguồn lực dự kiến">
                <span>{tender.estimatedEffort}</span>
                <span className="mt-1 block text-[12.5px] text-muted-foreground">
                  Ước tính cho toàn bộ vòng chuẩn bị hồ sơ đến khi nộp; chưa gồm chi phí bảo đảm
                  dự thầu và bảo lãnh thực hiện hợp đồng.
                </span>
              </BasisRow>

              <BasisRow label="Khoảng trống cần khắc phục">
                {analysis.gaps.length === 0 ? (
                  <span className="text-success-ink">Không còn khoảng trống.</span>
                ) : (
                  <ul className="flex flex-col gap-1.5">
                    {analysis.gaps.map((gap) => (
                      <li key={gap.id} className="flex items-start gap-2">
                        <span
                          className={cn(
                            "mt-1.5 size-1.5 shrink-0 rounded-full",
                            gap.severity === "nghiem_trong"
                              ? "bg-danger"
                              : gap.severity === "cao"
                                ? "bg-warning"
                                : "bg-muted-foreground/50",
                          )}
                          aria-hidden
                        />
                        <span>
                          <span className="font-mono text-[11.5px] text-muted-foreground">
                            {gap.code}
                          </span>{" "}
                          {gap.title}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {analysis.gaps.length > 0 && (
                  <Button
                    variant="link"
                    size="sm"
                    className="mt-1 h-auto px-0"
                    onClick={() => onOpenTab("recommendations")}
                  >
                    Xem {analysis.recommendations.length} đề xuất xử lý
                    <ArrowRight data-icon="inline-end" />
                  </Button>
                )}
              </BasisRow>

              {analysis.jointVentureNames.length > 0 && (
                <BasisRow label="Liên danh">
                  {analysis.jointVentureNames.join(", ")} – năng lực và chứng chỉ của đối tác đã
                  được tính trong phán quyết.
                </BasisRow>
              )}
            </dl>
          </CardContent>
        </Card>

        <Card className="gap-3">
          <CardHeader>
            <CardTitle className="text-[15px] font-semibold">Lịch sử quyết định</CardTitle>
            <CardDescription className="text-[12.5px]">
              Mọi quyết định Bid/No-bid đều được lưu kèm người thực hiện và kết quả đánh giá tại
              thời điểm lưu.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 border-t border-border pt-3">
            {current.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">
                Chưa có quyết định nào cho gói thầu này.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {current.map((record) => (
                  <li
                    key={record.id}
                    className="flex flex-col gap-1 rounded-lg border border-border px-3 py-2.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <DecisionBadge decision={record.decision} />
                      <span className="font-mono text-[11.5px] text-muted-foreground">
                        {fmtDateTime(record.at)}
                      </span>
                      <span className="text-[12px] text-muted-foreground">· {record.by}</span>
                      <span className="ml-auto font-mono text-[11px] text-muted-foreground tabular">
                        Fit {record.fitAt} · {DECISION_SHORT[record.decision]}
                      </span>
                    </div>
                    {record.note && (
                      <p className="text-[12.5px] leading-relaxed text-foreground/85">
                        “{record.note}”
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-20">
        <Card className="gap-4">
          <CardHeader className="gap-2">
            <SectionLabel>Khuyến nghị của AI</SectionLabel>
            <div className="flex flex-wrap items-center gap-2.5">
              <AdvisoryBadge advisory={analysis.advisory} className="px-2.5 py-1 text-[12px]" />
              <span className="text-[13px] font-medium text-foreground">
                {ADVISORY_DESC[analysis.advisory]}
              </span>
            </div>
            <CardDescription className="text-[13px] leading-relaxed">
              {analysis.advisoryReason}
            </CardDescription>
          </CardHeader>

          <Separator />

          <CardContent className="flex flex-col gap-3.5">
            {saved && !editing ? (
              <div className="flex flex-col gap-3">
                {stale && (
                  <Alert className="border-warning/40 bg-warning-soft">
                    <RefreshCw aria-hidden />
                    <AlertTitle className="text-[13px] font-semibold text-warning-ink">
                      Kết quả đánh giá đã thay đổi sau khi lưu quyết định
                    </AlertTitle>
                    <AlertDescription className="text-[12.5px] leading-relaxed text-warning-ink/90">
                      Khi lưu: Fit {saved.fitAt}. Hiện tại: Fit {analysis.fitScore}. Khuyến nghị
                      hiện tại là{" "}
                      <span className="font-mono font-medium">
                        {DECISION_SHORT[aiDecision]}
                      </span>
                      . Bạn có thể xem lại quyết định.
                    </AlertDescription>
                  </Alert>
                )}
                <div className="flex flex-col gap-2 rounded-lg border border-success/25 bg-success-soft px-3.5 py-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 text-success" aria-hidden />
                    <span className="text-[13px] font-semibold text-success-ink">
                      Đã ghi nhận quyết định của bạn
                    </span>
                  </div>
                  <p className="text-[13px] leading-relaxed text-success-ink">
                    <span className="font-semibold">{DECISION_LABEL[saved.decision]}</span>
                    <span className="block text-[12px] text-success-ink/85">
                      {saved.by} · {fmtDateTime(saved.at)}
                    </span>
                  </p>
                  {saved.note && (
                    <p className="rounded-md bg-white/60 px-2.5 py-2 text-[12.5px] leading-relaxed text-success-ink">
                      “{saved.note}”
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setDecision(saved.decision);
                      setNote(saved.note);
                      setEditing(true);
                    }}
                  >
                    Điều chỉnh quyết định
                  </Button>
                  {aiDecision !== saved.decision && (
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setDecision(aiDecision);
                        setNote(
                          `Theo khuyến nghị của AI: ${DECISION_SHORT[aiDecision]} (Fit ${analysis.fitScore}).`,
                        );
                        setEditing(true);
                      }}
                    >
                      <Sparkles data-icon="inline-start" />
                      Dùng khuyến nghị mới
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-2">
                  <span className="text-[12.5px] font-medium text-foreground">
                    Quyết định của bạn
                  </span>
                  <div className="flex flex-col gap-2" role="group" aria-label="Chọn quyết định">
                    {DECISION_OPTIONS.map((option) => {
                      const active = decision === option.value;
                      return (
                        <Button
                          key={option.value}
                          type="button"
                          variant="outline"
                          aria-pressed={active}
                          onClick={() => setDecision(option.value)}
                          className={cn(
                            "h-auto w-full flex-col items-start gap-0.5 px-3 py-2.5 text-left whitespace-normal",
                            active &&
                              "border-primary bg-info-soft text-info-ink ring-2 ring-primary/25 hover:bg-info-soft hover:text-info-ink",
                          )}
                        >
                          <span className="font-mono text-[12px] font-semibold tracking-tight">
                            {DECISION_SHORT[option.value]}
                          </span>
                          <span
                            className={cn(
                              "text-[12px] leading-relaxed font-normal",
                              active ? "text-info-ink/85" : "text-muted-foreground",
                            )}
                          >
                            {option.desc}
                          </span>
                        </Button>
                      );
                    })}
                  </div>
                  {decision !== aiDecision && (
                    <button
                      type="button"
                      className="w-fit text-[12px] font-medium text-primary underline-offset-2 hover:underline"
                      onClick={() => setDecision(aiDecision)}
                    >
                      Chấp nhận khuyến nghị của AI ({DECISION_SHORT[aiDecision]})
                    </button>
                  )}
                </div>

                <Field>
                  <FieldLabel htmlFor="decision-note">Ghi chú lý do (tùy chọn)</FieldLabel>
                  <Textarea
                    id="decision-note"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="VD: Ưu tiên gói này vì chủ đầu tư quen thuộc; sẽ xác minh chứng chỉ MEP trước 20/01."
                    maxLength={500}
                    rows={3}
                  />
                  <FieldDescription>
                    Ghi chú được lưu cùng quyết định để đối chiếu khi học sau thầu.
                  </FieldDescription>
                </Field>

                <div className="flex flex-wrap items-center gap-2">
                  <Button onClick={submit} disabled={!decision} className="flex-1 sm:flex-none">
                    <Save data-icon="inline-start" />
                    Lưu quyết định
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => startAnalysis([tender.id], "reevaluate")}
                    disabled={running}
                  >
                    <RefreshCw
                      data-icon="inline-start"
                      className={cn(running && "animate-spin")}
                    />
                    Đánh giá lại trước khi chốt
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <DemoNote>
          BidPilot AI chỉ hỗ trợ ra quyết định. Kết luận đủ điều kiện và khuyến nghị Bid/No-bid
          không thay thế thẩm định pháp lý, thẩm định giá hay cam kết của doanh nghiệp. Người có
          thẩm quyền chịu trách nhiệm cuối cùng.
        </DemoNote>
      </div>
    </div>
  );
}
