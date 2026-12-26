"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { FileText, Info } from "lucide-react";

export function InfoHint({
  label,
  children,
  className,
}: {
  label: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={label}
            className={cn(
              "inline-flex size-5 items-center justify-center rounded-full text-muted-foreground/70 transition-colors hover:bg-muted hover:text-foreground",
              className,
            )}
          />
        }
      >
        <Info className="size-3.5" aria-hidden />
      </TooltipTrigger>
      <TooltipContent className="max-w-64 text-balance text-xs leading-relaxed">
        {children ?? label}
      </TooltipContent>
    </Tooltip>
  );
}

export function SectionLabel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ScoreMeter({
  value,
  className,
  trackClassName,
  fillClassName,
  label,
}: {
  value: number;
  className?: string;
  trackClassName?: string;
  fillClassName?: string;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="meter"
      aria-label={label ?? "Điểm"}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      className={cn("flex h-1.5 w-full items-center overflow-hidden rounded-full bg-muted", trackClassName, className)}
    >
      <div
        className={cn("h-full rounded-full bg-primary transition-[width] duration-500", fillClassName)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function PageRef({
  page,
  onClick,
  onDark = false,
  className,
}: {
  page: number;
  onClick: () => void;
  onDark?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      title={`Mở trang ${page} trong HSMT`}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-md border font-mono text-[11px] font-medium tabular transition-colors",
        onDark
          ? "border-white/15 bg-white/5 px-2 py-1 text-white/85 hover:bg-white/15 hover:text-white"
          : "border-border bg-background px-2 py-1 text-foreground/80 hover:border-primary/40 hover:bg-info-soft hover:text-info-ink",
        className,
      )}
    >
      <FileText className="size-3" aria-hidden />
      Tr. {page}
    </button>
  );
}

export function MetaItem({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <span className="text-[11.5px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span className="text-sm font-medium text-foreground">{children}</span>
    </div>
  );
}

export function DemoNote({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p className={cn("text-xs leading-relaxed text-muted-foreground/90", className)}>
      {children}
    </p>
  );
}
