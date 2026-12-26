"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowUpRight, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DemoNote } from "@/components/shared/ui-bits";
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
    <PageContainer className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Tổng quan cơ hội đấu thầu"
        title="Chọn đúng gói, không bị loại vì thiếu điều kiện"
        description="BidPilot AI đọc hồ sơ mời thầu, đối chiếu với hồ sơ năng lực và cho biết gói nào nên theo đuổi, vì sao, còn thiếu gì và xử lý thế nào – mọi kết luận đều kèm trích dẫn trang nguồn."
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

      <PortfolioCharts stats={stats} state={state} analyses={analyses} />

      <OpportunityTable state={state} ranked={ranked} />

      <DemoNote>
        Dữ liệu demo: doanh nghiệp và 05 gói thầu là giả định. Phán quyết, Fit Score và đề xuất
        được sinh từ mô hình mô phỏng trên dữ liệu này, không phải kết quả thẩm định pháp lý.
      </DemoNote>
    </PageContainer>
  );
}
