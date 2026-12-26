import type { Metadata } from "next";
import { PipelineView } from "@/components/pipeline/pipeline-view";

export const metadata: Metadata = {
  title: "Danh mục gói thầu",
};

// The upload deep link (?upload=1) is read server-side to open the upload dialog.
export const instant = false;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return <PipelineView initialUpload={params.upload === "1"} />;
}
