"use client";

import {
  BadgeCheck,
  Banknote,
  Briefcase,
  Building2,
  Check,
  FileText,
  Handshake,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LevelBadge, StatusBadge } from "@/components/shared/status";
import { DemoNote, PageRef, SectionLabel } from "@/components/shared/ui-bits";
import { CATEGORY_LABEL, LEVEL_LABEL } from "@/lib/constants";
import { useBidPilot } from "@/lib/store";
import type { EvidenceRef, RequirementResult, Tender } from "@/lib/types";
import { cn } from "@/lib/utils";

const REF_ICON: Record<EvidenceRef["kind"], React.ComponentType<{ className?: string }>> = {
  project: Briefcase,
  certificate: BadgeCheck,
  personnel: Users,
  financial: Banknote,
  document: FileText,
  partner: Handshake,
};

const REF_LABEL: Record<EvidenceRef["kind"], string> = {
  project: "Hợp đồng / dự án",
  certificate: "Chứng chỉ",
  personnel: "Nhân sự",
  financial: "Báo cáo tài chính",
  document: "Hồ sơ pháp lý",
  partner: "Đối tác liên danh",
};

export function RequirementDetail({
  tender,
  result,
  className,
}: {
  tender: Tender;
  result: RequirementResult;
  className?: string;
}) {
  const { openViewer, applyFix } = useBidPilot();
  const req = result.requirement;
  const isScoring = req.level === "cham_diem";
  const nonDat = result.status !== "dat";

  const confirm = () => {
    applyFix(
      tender.id,
      {
        type: "confirm_requirement",
        tenderId: tender.id,
        requirementId: req.id,
        status: "dat",
        note: `Người dùng đã kiểm tra bản gốc trang ${req.page} và xác nhận đạt yêu cầu.`,
      },
      `Xác minh thủ công ${req.code} – ${req.title}`,
    );
  };

  return (
    <div className={cn("flex flex-col gap-5", className)}>
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] font-medium text-foreground">
            {req.code}
          </span>
          <StatusBadge status={result.status} />
          <span className="ml-auto font-mono text-[11px] text-muted-foreground tabular">
            Tin cậy {Math.round(result.confidence * 100)}%
          </span>
        </div>
        <h3 className="text-[16px] leading-snug font-semibold text-balance text-foreground">
          {req.title}
        </h3>
        <div className="flex flex-wrap items-center gap-1.5">
          <LevelBadge level={req.level} short />
          <span className="text-[12px] text-muted-foreground">{CATEGORY_LABEL[req.category]}</span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <SectionLabel>Nội dung yêu cầu trong HSMT</SectionLabel>
        <blockquote className="rounded-lg border border-border bg-muted/50 px-3.5 py-3 text-[13px] leading-relaxed text-foreground">
          “{req.quote}”
        </blockquote>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] text-muted-foreground">
            {req.section}
            {req.threshold ? ` · Ngưỡng: ${req.threshold}` : ""}
          </span>
          <PageRef
            page={req.page}
            onClick={() => openViewer({ tenderId: tender.id, page: req.page, requirementId: req.id })}
          />
        </div>
        <DemoNote>
          Trích xuất tự động từ trang {req.page} – độ tin cậy trích xuất{" "}
          {Math.round(req.extractionConfidence * 100)}%
          {req.extractionNote ? ` (${req.extractionNote})` : ""}.
        </DemoNote>
      </div>

      <div className="flex flex-col gap-2">
        <SectionLabel>Lập luận của AI</SectionLabel>
        <p className="text-[13px] leading-relaxed text-foreground/90">{result.explanation}</p>
      </div>

      <div className="flex flex-col gap-2">
        <SectionLabel>Bằng chứng đối chiếu</SectionLabel>
        <p className="rounded-lg border border-border bg-card px-3.5 py-3 text-[13px] leading-relaxed text-foreground">
          {result.evidence}
        </p>
        {result.refs.length > 0 && (
          <ul className="flex flex-col gap-1.5">
            {result.refs.map((ref, index) => {
              const Icon = REF_ICON[ref.kind];
              return (
                <li
                  key={`${ref.label}-${index}`}
                  className="flex items-start gap-2.5 rounded-lg bg-muted/50 px-3 py-2.5"
                >
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-card text-foreground ring-1 ring-border">
                    <Icon className="size-3.5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] leading-snug font-medium text-foreground">
                      {ref.label}
                    </p>
                    <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
                      {REF_LABEL[ref.kind]}
                      {ref.partner ? ` · ${ref.partner}` : ""} · {ref.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {result.scoreEstimate && (
        <div className="flex items-center justify-between rounded-lg border border-primary/20 bg-info-soft/60 px-3.5 py-2.5">
          <span className="text-[12.5px] font-medium text-info-ink">Điểm tự đánh giá của AI</span>
          <span className="font-mono text-[14px] font-semibold text-info-ink tabular">
            {result.scoreEstimate.value}/{result.scoreEstimate.max}
          </span>
        </div>
      )}

      {isScoring && (
        <DemoNote>
          Tiêu chí chấm điểm không ảnh hưởng phán quyết đủ điều kiện; điểm chỉ là ước tính để
          tham khảo khi phân bổ nguồn lực.
        </DemoNote>
      )}

      {result.humanVerified ? (
        <div className="flex items-start gap-2 rounded-lg border border-success/25 bg-success-soft px-3.5 py-2.5">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
          <p className="text-[12.5px] leading-relaxed text-success-ink">
            <span className="font-medium">Đã xác minh thủ công.</span> {result.overrideNote}
          </p>
        </div>
      ) : (
        nonDat &&
        !isScoring && (
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 px-3.5 py-3">
            <div className="flex items-center gap-2">
              <Building2 className="size-3.5 text-muted-foreground" aria-hidden />
              <span className="text-[12.5px] font-medium">Con người quyết định kết luận cuối</span>
            </div>
            <p className="text-[12px] leading-relaxed text-muted-foreground">
              Nếu đã đối chiếu bản gốc hoặc có tài liệu chứng minh ngoài hồ sơ số, bạn có thể xác
              nhận để AI tính lại phán quyết. Kết quả xác minh được lưu vết theo tên người thực hiện.
            </p>
            <Button variant="outline" size="sm" className="w-fit" onClick={confirm}>
              <Check data-icon="inline-start" />
              Xác nhận đã kiểm tra – Đạt
            </Button>
          </div>
        )
      )}

      <DemoNote>
        {LEVEL_LABEL[req.level]} · Trích dẫn trang {req.page} được đối chiếu từ bản trích lục HSMT.
      </DemoNote>
    </div>
  );
}
