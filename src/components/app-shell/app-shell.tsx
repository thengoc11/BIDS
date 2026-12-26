"use client";

import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { SidebarNav } from "./sidebar-nav";
import { Topbar } from "./topbar";
import { HsmtViewer } from "@/components/analysis/hsmt-viewer";
import { AnalysisRunDialog } from "@/components/analysis/analysis-run-dialog";
import { PersonnelQuickAddDialog } from "@/components/company/personnel-quick-add-dialog";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-svh bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Bỏ qua điều hướng
      </a>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        <SidebarNav />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-72 max-w-[85vw] border-sidebar-border bg-sidebar p-0 data-[side=left]:w-72 data-[side=left]:sm:max-w-[288px]"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Điều hướng BidPilot AI</SheetTitle>
          </SheetHeader>
          <SidebarNav onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-h-svh flex-col lg:pl-64">
        <Topbar onOpenMenu={() => setMobileOpen(true)} />
        <main id="main-content" className="flex-1">
          {children}
        </main>
      </div>

      <HsmtViewer />
      <AnalysisRunDialog />
      <PersonnelQuickAddDialog />
    </div>
  );
}
