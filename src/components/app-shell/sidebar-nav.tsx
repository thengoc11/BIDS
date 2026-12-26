"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useBidPilot } from "@/lib/store";
import {
  Building2,
  FileText,
  Layers,
  LayoutDashboard,
  Radar,
  Settings2,
  SquarePen,
} from "lucide-react";

function NavItem({
  href,
  label,
  icon: Icon,
  active,
  badge,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  badge?: React.ReactNode;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group/nav flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
        active
          ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
          : "text-sidebar-foreground hover:bg-white/5 hover:text-white",
      )}
    >
      <Icon
        className={cn(
          "size-4 shrink-0",
          active
            ? "text-sidebar-primary"
            : "text-sidebar-foreground/75 group-hover/nav:text-white",
        )}
      />
      <span className="flex-1 truncate">{label}</span>
      {badge}
    </Link>
  );
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="px-3 pt-5 pb-1.5 font-mono text-[10px] font-medium tracking-[0.18em] text-sidebar-foreground/50 uppercase">
      {children}
    </p>
  );
}

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { state, analyses, ranked } = useBidPilot();
  const analyzedTenders = state.tenders.filter((t) => t.analysesCount > 0 || t.status === "hoan_thanh");
  const focusId = ranked[0]?.tenderId ?? analyzedTenders[0]?.id;
  const inAnalysis = pathname.startsWith("/tenders/");

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className="px-5 pt-5 pb-3">
        <Link href="/" onClick={onNavigate} className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <Radar className="size-5" aria-hidden />
          </span>
          <span className="flex flex-col">
            <span className="font-heading text-[17px] leading-none font-semibold tracking-tight text-white">
              BidPilot <span className="text-sidebar-primary">AI</span>
            </span>
            <span className="mt-1 font-mono text-[9.5px] tracking-[0.15em] text-sidebar-foreground/60 uppercase">
              Bid triage engine
            </span>
          </span>
        </Link>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        <GroupLabel>Không gian làm việc</GroupLabel>
        <div className="flex flex-col gap-0.5">
          <NavItem
            href="/"
            label="Tổng quan"
            icon={LayoutDashboard}
            active={pathname === "/"}
            onNavigate={onNavigate}
          />
          <NavItem
            href="/tenders"
            label="Danh mục gói thầu"
            icon={Layers}
            active={pathname === "/tenders"}
            onNavigate={onNavigate}
            badge={
              <span className="rounded-md bg-white/10 px-1.5 font-mono text-[11px] text-sidebar-foreground">
                {state.tenders.length}
              </span>
            }
          />
        </div>

        <GroupLabel>Phân tích gói thầu</GroupLabel>
        <NavItem
          href={focusId ? `/tenders/${focusId}` : "/tenders"}
          label="Bảng phân tích"
          icon={SquarePen}
          active={inAnalysis}
          onNavigate={onNavigate}
        />
        {analyzedTenders.length > 0 && (
          <ul className="mt-1 flex flex-col gap-0.5 border-l border-sidebar-border/70 pl-3 ml-3">
            {analyzedTenders.map((tender) => {
              const analysis = analyses[tender.id];
              const href = `/tenders/${tender.id}`;
              const active = pathname === href;
              const dot =
                analysis?.verdict === "dat"
                  ? "bg-success"
                  : analysis?.verdict === "khong_dat"
                    ? "bg-danger"
                    : analysis?.verdict === "chua_chac"
                      ? "bg-warning"
                      : "bg-white/25";
              return (
                <li key={tender.id}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    title={`${tender.code} – ${tender.name}`}
                    className={cn(
                      "flex items-center gap-2 rounded-md px-2 py-1.5 text-[12.5px] leading-tight transition-colors",
                      active
                        ? "bg-sidebar-accent text-white"
                        : "text-sidebar-foreground/85 hover:bg-white/5 hover:text-white",
                    )}
                  >
                    <span className={cn("size-1.5 shrink-0 rounded-full", dot)} aria-hidden />
                    <span className="truncate">{tender.shortName}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        <GroupLabel>Nguồn lực & báo cáo</GroupLabel>
        <div className="flex flex-col gap-0.5">
          <NavItem
            href="/company"
            label="Hồ sơ năng lực"
            icon={Building2}
            active={pathname.startsWith("/company")}
            onNavigate={onNavigate}
          />
          <NavItem
            href="/reports"
            label="Báo cáo & lịch sử"
            icon={FileText}
            active={pathname.startsWith("/reports")}
            onNavigate={onNavigate}
          />
          <NavItem
            href="/settings"
            label="Cài đặt"
            icon={Settings2}
            active={pathname.startsWith("/settings")}
            onNavigate={onNavigate}
          />
        </div>
      </nav>

      <div className="border-t border-sidebar-border px-4 py-3.5">
        <p className="text-[11.5px] leading-relaxed text-sidebar-foreground/70">
          <span className="font-medium text-sidebar-foreground">Chế độ demo.</span> Dữ liệu
          mô phỏng, không dùng cho thẩm định pháp lý thực tế.
        </p>
        <p className="mt-2 font-mono text-[10px] tracking-wider text-sidebar-foreground/40 uppercase">
          BidPilot AI · v0.9.2
        </p>
      </div>
    </div>
  );
}
