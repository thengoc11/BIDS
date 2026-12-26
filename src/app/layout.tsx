import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/app-shell/app-shell";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BidPilotProvider } from "@/lib/store";

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "BidPilot AI – Sàng lọc & đủ điều kiện dự thầu",
    template: "%s · BidPilot AI",
  },
  description:
    "BidPilot AI đọc hồ sơ mời thầu, đối chiếu hồ sơ năng lực và trả lời: gói nào nên theo đuổi, có đủ điều kiện không, thiếu gì và cần làm gì tiếp theo – kèm trích dẫn trang gốc.",
  applicationName: "BidPilot AI",
};

// BidPilot is a client-state workspace whose layout reads the current route to
// highlight navigation and project context; every route renders per request.
export const instant = false;

export const viewport: Viewport = {
  themeColor: "#0b1b33",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${beVietnam.variable} ${plexMono.variable} h-full bg-background`}
    >
      <body className="min-h-full bg-background text-foreground">
        <BidPilotProvider>
          <TooltipProvider>
            <AppShell>{children}</AppShell>
          </TooltipProvider>
          <Toaster theme="light" position="top-right" duration={5200} />
        </BidPilotProvider>
      </body>
    </html>
  );
}
