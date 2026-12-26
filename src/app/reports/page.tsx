import type { Metadata } from "next";
import { ReportsView } from "@/components/reports/reports-view";

export const metadata: Metadata = {
  title: "Báo cáo & lịch sử phân tích",
};

export default function Page() {
  return <ReportsView />;
}
