import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  ADVISORY_LABEL,
  DECISION_SHORT,
  LEVEL_LABEL,
  STATUS_LABEL,
} from "@/lib/constants";
import type {
  Advisory,
  DecisionType,
  Gap,
  RequirementLevel,
  Status,
} from "@/lib/types";
import { CheckCircle2, CircleHelp, ShieldAlert, XCircle } from "lucide-react";

const STATUS_STYLE: Record<Status, string> = {
  dat: "border-success/25 bg-success-soft text-success-ink",
  khong_dat: "border-danger/25 bg-danger-soft text-danger-ink",
  chua_chac: "border-warning/30 bg-warning-soft text-warning-ink",
};

export function StatusIcon({
  status,
  className,
}: {
  status: Status;
  className?: string;
}) {
  const Icon =
    status === "dat" ? CheckCircle2 : status === "khong_dat" ? XCircle : CircleHelp;
  return <Icon className={cn("size-3.5 shrink-0", className)} aria-hidden />;
}

export function StatusBadge({
  status,
  className,
  compact = false,
}: {
  status: Status;
  className?: string;
  compact?: boolean;
}) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1 rounded-md border font-medium",
        compact && "h-auto px-1.5 py-0.5 text-[11px]",
        STATUS_STYLE[status],
        className,
      )}
    >
      <StatusIcon status={status} />
      {STATUS_LABEL[status]}
    </Badge>
  );
}

const ADVISORY_STYLE: Record<Advisory, string> = {
  bid: "border-success/30 bg-success-soft text-success-ink",
  conditional: "border-primary/25 bg-info-soft text-info-ink",
  no_bid: "border-danger/25 bg-danger-soft text-danger-ink",
};

export function AdvisoryBadge({
  advisory,
  className,
}: {
  advisory: Advisory;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-md border font-mono text-[11px] font-medium tracking-tight",
        ADVISORY_STYLE[advisory],
        className,
      )}
    >
      {ADVISORY_LABEL[advisory]}
    </Badge>
  );
}

export function DecisionBadge({
  decision,
  className,
}: {
  decision: DecisionType;
  className?: string;
}) {
  const advisory: Advisory =
    decision === "bid" ? "bid" : decision === "conditional_bid" ? "conditional" : "no_bid";
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-md border font-mono text-[11px] font-medium",
        ADVISORY_STYLE[advisory],
        className,
      )}
    >
      {DECISION_SHORT[decision]}
    </Badge>
  );
}

const LEVEL_STYLE: Record<RequirementLevel, string> = {
  loai_truc_tiep: "border-danger/30 bg-danger-soft text-danger-ink",
  bat_buoc: "border-border bg-muted text-foreground",
  cham_diem: "border-primary/20 bg-info-soft text-info-ink",
};

export function LevelBadge({
  level,
  className,
  short = false,
}: {
  level: RequirementLevel;
  className?: string;
  short?: boolean;
}) {
  const shortLabel: Record<RequirementLevel, string> = {
    loai_truc_tiep: "Loại trực tiếp",
    bat_buoc: "Bắt buộc",
    cham_diem: "Chấm điểm",
  };
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-md border px-1.5 text-[11px] font-medium",
        LEVEL_STYLE[level],
        className,
      )}
    >
      {level === "loai_truc_tiep" && <ShieldAlert className="size-3" aria-hidden />}
      {short ? shortLabel[level] : LEVEL_LABEL[level]}
    </Badge>
  );
}

const SEVERITY_STYLE: Record<Gap["severity"], string> = {
  nghiem_trong: "border-danger/30 bg-danger-soft text-danger-ink",
  cao: "border-warning/30 bg-warning-soft text-warning-ink",
  trung_binh: "border-border bg-muted text-muted-foreground",
};

const SEVERITY_LABEL: Record<Gap["severity"], string> = {
  nghiem_trong: "Nghiêm trọng",
  cao: "Cao",
  trung_binh: "Trung bình",
};

export function SeverityBadge({
  severity,
  className,
}: {
  severity: Gap["severity"];
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-md border px-1.5 text-[11px] font-medium",
        SEVERITY_STYLE[severity],
        className,
      )}
    >
      {SEVERITY_LABEL[severity]}
    </Badge>
  );
}
