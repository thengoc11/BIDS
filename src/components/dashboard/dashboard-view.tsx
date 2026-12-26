"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowUpRight, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { useBidPilot } from "@/lib/store";
import { computePortfolio } from "@/lib/portfolio";
import { KpiCards } from "./kpi-cards";
import { AdvisoryStrip } from "./advisory-strip";
import { PortfolioCharts } from "./portfolio-charts";
import { OpportunityTable } from "./opportunity-table";

export function DashboardView() {
  const { state, analyses, ranked } = useBidPilot();
  const stats = useMemo(
    () => computePortfolio(state, analyses, ranked),
    [state, analyses, ranked],
  );

  return (
    <PageContainer className="flex flex-col gap-5">
      <PageHeader
        title="Chọn đúng gói, không bị loại vì thiếu điều kiện"
        description="Đọc HSMT, đối chiếu hồ sơ năng lực và chấm điểm từng gói."
        actions={
          <>
            <Button
              variant="outline"
              render={<Link href="/tenders" />}
              nativeButton={false}
            >
              <Layers data-icon="inline-start" />
              Danh mục gói thầu
            </Button>
            <Button render={<Link href="/tenders?upload=1" />} nativeButton={false}>
              Tải lên HSMT
              <ArrowUpRight data-icon="inline-end" />
            </Button>
          </>
        }
      />

      <AdvisoryStrip stats={stats} />

      <KpiCards stats={stats} />

      <PortfolioCharts stats={stats} analyses={analyses} />

      <OpportunityTable state={state} ranked={ranked} />
    </PageContainer>
  );
}
