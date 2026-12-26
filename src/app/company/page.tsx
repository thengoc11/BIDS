import type { Metadata } from "next";
import { CompanyView } from "@/components/company/company-view";

export const metadata: Metadata = {
  title: "Hồ sơ năng lực doanh nghiệp",
};

// The ?tab= deep link (from notifications) selects the initial profile tab.
export const instant = false;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const tab = typeof query.tab === "string" ? query.tab : undefined;
  return <CompanyView initialTab={tab} />;
}
