import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export const metadata: Metadata = {
  title: "Tổng quan cơ hội đấu thầu",
};

export default function Page() {
  return <DashboardView />;
}
