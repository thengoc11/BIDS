"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Bell,
  Building2,
  ChevronDown,
  FileText,
  Layers,
  Menu,
  Settings2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { CURRENT_USER, useBidPilot } from "@/lib/store";
import { CERT_TYPE_LABEL, RANK_LABEL } from "@/lib/constants";
import { daysFromNow, fmtDate, isStillValid } from "@/lib/format";

const PAGE_TITLE: Record<string, string> = {
  "/": "Tổng quan",
  "/tenders": "Danh mục gói thầu",
  "/company": "Hồ sơ năng lực doanh nghiệp",
  "/reports": "Báo cáo & lịch sử phân tích",
  "/settings": "Cài đặt",
};

interface Notice {
  id: string;
  tone: "danger" | "warning" | "info";
  title: string;
  detail: string;
  href: string;
}

export function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { state, analyses, run } = useBidPilot();
  const [notifOpen, setNotifOpen] = useState(false);

  const title = pathname.startsWith("/tenders/")
    ? "Phân tích gói thầu"
    : (PAGE_TITLE[pathname] ?? "BidPilot AI");

  const notices = useMemo<Notice[]>(() => {
    const items: Notice[] = [];
    const { company, settings } = state;

    for (const cert of settings.notifyCertExpiry ? company.certificates : []) {
      const short = `${CERT_TYPE_LABEL[cert.type]}${cert.rank ? ` ${RANK_LABEL[cert.rank]}` : ""}`;
      if (!isStillValid(cert.expiryDate)) {
        items.push({
          id: `cert-expired-${cert.id}`,
          tone: "danger",
          title: `${short} đã hết hạn`,
          detail: `Hết hạn ngày ${fmtDate(cert.expiryDate)} – cần gia hạn trước khi nộp hồ sơ.`,
          href: "/company?tab=certificates",
        });
      } else {
        const days = daysFromNow(cert.expiryDate);
        if (days <= settings.certWarningDays) {
          items.push({
            id: `cert-soon-${cert.id}`,
            tone: "warning",
            title: `${short} sắp hết hạn`,
            detail: `Chỉ còn ${days} ngày (hết hạn ${fmtDate(cert.expiryDate)}).`,
            href: "/company?tab=certificates",
          });
        }
      }
    }

    for (const tender of state.tenders) {
      const analysis = analyses[tender.id];
      if (!analysis) continue;
      if (
        settings.notifyDeadline &&
        analysis.daysToDeadline >= 0 &&
        analysis.daysToDeadline <= settings.deadlineReminderDays
      ) {
        items.push({
          id: `deadline-${tender.id}`,
          tone: analysis.daysToDeadline <= 7 ? "danger" : "warning",
          title: `Gói ${tender.code} đóng thầu sau ${analysis.daysToDeadline} ngày`,
          detail: `${tender.shortName} – hạn nộp ${fmtDate(tender.deadline)}.`,
          href: `/tenders/${tender.id}`,
        });
      }
      if (analysis.gaps.length > 0 && analysis.advisory !== "no_bid") {
        const worst = analysis.gaps[0];
        items.push({
          id: `gap-${tender.id}`,
          tone: worst.level === "loai_truc_tiep" ? "warning" : "info",
          title: `Gói ${tender.code}: còn ${analysis.gaps.length} khoảng trống`,
          detail: worst.title,
          href: `/tenders/${tender.id}?tab=gaps`,
        });
      }
    }

    return items.slice(0, 6);
  }, [state, analyses]);

  const analyzingCount = state.tenders.filter((t) => t.status === "dang_phan_tich").length;
  const aiBusy = Boolean(run && !run.done) || analyzingCount > 0;

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background/90 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onOpenMenu}
        aria-label="Mở menu điều hướng"
      >
        <Menu />
      </Button>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium text-foreground">{title}</p>
        <p className="hidden truncate text-[11.5px] text-muted-foreground sm:block">
          {state.company.name} · {state.company.region}
        </p>
      </div>

      <div
        className="hidden items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground md:inline-flex"
        role="status"
        aria-live="polite"
      >
        <span className="relative flex size-2">
          {aiBusy && (
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/60" />
          )}
          <span
            className={cn(
              "relative inline-flex size-2 rounded-full",
              aiBusy ? "bg-primary" : "bg-success",
            )}
          />
        </span>
        <span className="font-medium text-foreground">
          {aiBusy
            ? `AI đang phân tích ${analyzingCount || 1} gói`
            : "AI sẵn sàng"}
        </span>
        <span className="hidden font-mono text-[10.5px] text-muted-foreground lg:inline">
          {state.settings.aiModel}
        </span>
      </div>

      <Popover open={notifOpen} onOpenChange={setNotifOpen}>
        <PopoverTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              aria-label={`Thông báo (${notices.length})`}
            />
          }
        >
          <Bell />
          {notices.length > 0 && (
            <span className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-danger font-mono text-[9px] font-semibold text-white">
              {notices.length}
            </span>
          )}
        </PopoverTrigger>
        <PopoverContent align="end" className="w-88 max-w-[calc(100vw-2rem)] p-0">
          <PopoverHeader className="border-b border-border px-4 py-3">
            <PopoverTitle className="text-sm font-semibold">Thông báo</PopoverTitle>
            <p className="text-xs text-muted-foreground">
              {notices.length > 0
                ? `${notices.length} nội dung cần bạn chú ý`
                : "Không có cảnh báo nào"}
            </p>
          </PopoverHeader>
          {notices.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">
              Mọi thứ đang ổn. Chưa có cảnh báo nào.
            </p>
          ) : (
            <ul className="max-h-88 overflow-y-auto py-1">
              {notices.map((notice) => (
                <li key={notice.id}>
                  <Link
                    href={notice.href}
                    onClick={() => setNotifOpen(false)}
                    className="flex gap-3 px-4 py-2.5 transition-colors hover:bg-muted/70"
                  >
                    <span
                      className={cn(
                        "mt-1.5 size-1.5 shrink-0 rounded-full",
                        notice.tone === "danger"
                          ? "bg-danger"
                          : notice.tone === "warning"
                            ? "bg-warning"
                            : "bg-primary",
                      )}
                      aria-hidden
                    />
                    <span className="min-w-0">
                      <span className="block text-[13px] leading-snug font-medium text-foreground">
                        {notice.title}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                        {notice.detail}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </PopoverContent>
      </Popover>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="ghost" className="h-9 gap-2 px-1.5 sm:px-2" aria-label="Tài khoản người dùng" />
          }
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-ink font-mono text-[11px] font-semibold text-white">
            {CURRENT_USER.initials}
          </span>
          <span className="hidden flex-col items-start leading-tight sm:flex">
            <span className="text-[13px] font-medium">{CURRENT_USER.name}</span>
            <span className="text-[11px] text-muted-foreground">{CURRENT_USER.title}</span>
          </span>
          <ChevronDown className="text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel>
            <span className="block text-sm font-medium text-foreground">{CURRENT_USER.name}</span>
            <span className="block text-xs font-normal text-muted-foreground">
              {CURRENT_USER.title} · {state.company.shortName}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => router.push("/company")}>
              <Building2 /> Hồ sơ năng lực doanh nghiệp
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/tenders")}>
              <Layers /> Danh mục gói thầu
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/reports")}>
              <FileText /> Báo cáo & lịch sử
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/settings")}>
              <Settings2 /> Cài đặt
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <p className="px-2 py-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
            Tài khoản demo – không có phiên đăng nhập thật trong bản prototype.
          </p>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
