import type { Metadata } from "next";
import { TenderAnalysisView } from "@/components/analysis/tender-analysis-view";

export const metadata: Metadata = {
  title: "Phân tích gói thầu",
};

// Route params are read server-side to seed client state for the analysis workspace.
export const instant = false;

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const tab = typeof query.tab === "string" ? query.tab : undefined;
  const requirementId = typeof query.req === "string" ? query.req : undefined;
  return (
    <TenderAnalysisView
      tenderId={id}
      initialTab={tab}
      initialRequirementId={requirementId}
    />
  );
}
