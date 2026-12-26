"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Ellipsis,
  FileDown,
  FileText,
  Handshake,
  Pencil,
  Plus,
  ShieldCheck,
  TriangleAlert,
  Users,
  Wallet,
} from "lucide-react";
import { Bar, BarChart, XAxis, YAxis } from "recharts";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DemoNote, MetaItem, SectionLabel } from "@/components/shared/ui-bits";
import { cn } from "@/lib/utils";
import { useBidPilot } from "@/lib/store";
import { CERT_TYPE_LABEL, RANK_LABEL } from "@/lib/constants";
import { DEMO_NOW_ISO, daysFromNow, fmtTY, isStillValid } from "@/lib/format";
import { exportCompanyReport } from "@/lib/report-export";
import type {
  Certificate,
  FinancialYear,
  Partner,
  Personnel,
  Project,
} from "@/lib/types";
import {
  CertificateDialog,
  CompanyInfoDialog,
  FinancialDialog,
  PartnerDialog,
  PersonnelEditDialog,
  ProjectDialog,
} from "./company-dialogs";

type CompanyTab = "overview" | "projects" | "certificates" | "personnel" | "partners";

const TABS: CompanyTab[] = ["overview", "projects", "certificates", "personnel", "partners"];

const CHART_CONFIG: ChartConfig = {
  revenue: { label: "Doanh thu thuần (tỷ đồng)", color: "var(--chart-1)" },
};

function certStatus(cert: Certificate, warningDays: number) {
  if (!isStillValid(cert.expiryDate, DEMO_NOW_ISO)) {
    return { tone: "expired" as const, label: "Hết hạn", days: daysFromNow(cert.expiryDate) };
  }
  const days = daysFromNow(cert.expiryDate);
  if (days <= warningDays) {
    return { tone: "expiring" as const, label: `Sắp hết hạn · còn ${days} ngày`, days };
  }
  return { tone: "valid" as const, label: "Còn hiệu lực", days };
}

export function CompanyView({ initialTab }: { initialTab?: string }) {
  const {
    state,
    removeProject,
    removeCertificate,
    removePersonnel,
    removePartner,
  } = useBidPilot();
  const company = state.company;
  const { settings } = state;

  const [tab, setTab] = useState<CompanyTab>(
    TABS.includes(initialTab as CompanyTab) ? (initialTab as CompanyTab) : "overview",
  );

  const [infoOpen, setInfoOpen] = useState(false);
  const [projectDialog, setProjectDialog] = useState<{ initial: Project | null } | null>(null);
  const [certDialog, setCertDialog] = useState<{ initial: Certificate | null } | null>(null);
  const [personnelDialog, setPersonnelDialog] = useState<{ initial: Personnel | null } | null>(null);
  const [partnerDialog, setPartnerDialog] = useState<{ initial: Partner | null } | null>(null);
  const [financeDialog, setFinanceDialog] = useState<{ initial: FinancialYear | null } | null>(null);
  const [confirm, setConfirm] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);
  const [exporting, setExporting] = useState(false);

  const financials = useMemo(
    () => [...company.financials].sort((a, b) => a.year - b.year),
    [company.financials],
  );
  const latestFinance = financials[financials.length - 1];
  const prevFinance = financials[financials.length - 2];
  const growth =
    latestFinance && prevFinance && prevFinance.revenue > 0
      ? Math.round(
          ((latestFinance.revenue - prevFinance.revenue) / prevFinance.revenue) * 100,
        )
      : null;

  const projectsValue = company.projects.reduce((sum, p) => sum + p.value, 0);
  const validCerts = company.certificates.filter((c) => isStillValid(c.expiryDate, DEMO_NOW_ISO));
  const expiredCerts = company.certificates.filter((c) => !isStillValid(c.expiryDate, DEMO_NOW_ISO));
  const expiringCerts = company.certificates.filter((c) => {
    if (!isStillValid(c.expiryDate, DEMO_NOW_ISO)) return false;
    return daysFromNow(c.expiryDate) <= settings.certWarningDays;
  });
  const missingCertPersonnel = company.personnel.filter((p) => !p.certificate);
  const activeTenders = state.tenders.filter((t) => t.status === "hoan_thanh");
  const jvPartners = new Set(state.jointVentures.map((j) => j.partnerId));

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportCompanyReport(state);
    } finally {
      setExporting(false);
    }
  };

  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Hồ sơ năng lực doanh nghiệp"
        title={company.name}
        description={company.description}
        actions={
          <>
            <Button variant="outline" onClick={() => setInfoOpen(true)}>
              <Pencil data-icon="inline-start" />
              Chỉnh sửa thông tin
            </Button>
            <Button onClick={handleExport} disabled={exporting}>
              <FileDown data-icon="inline-start" />
              {exporting ? "Đang xuất…" : "Xuất báo cáo năng lực"}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="gap-1.5 px-4 py-4">
          <span className="text-[12.5px] font-medium text-muted-foreground">Dự án & hợp đồng</span>
          <p className="font-mono text-[26px] leading-none font-semibold tabular">
            {company.projects.length}
          </p>
          <span className="text-[11.5px] text-muted-foreground">
            Tổng giá trị {fmtTY(projectsValue)}
          </span>
        </Card>
        <Card className="gap-1.5 px-4 py-4">
          <span className="text-[12.5px] font-medium text-muted-foreground">
            Chứng chỉ năng lực
          </span>
          <p className="font-mono text-[26px] leading-none font-semibold tabular">
            {validCerts.length}
            <span className="ml-1 font-sans text-sm font-normal text-muted-foreground">
              / {company.certificates.length}
            </span>
          </p>
          <span className="text-[11.5px] text-muted-foreground">Còn hiệu lực tại ngày đánh giá</span>
        </Card>
        <Card className="gap-1.5 px-4 py-4">
          <span className="text-[12.5px] font-medium text-muted-foreground">Nhân sự chủ chốt</span>
          <p className="font-mono text-[26px] leading-none font-semibold tabular">
            {company.personnel.length}
          </p>
          <span className="text-[11.5px] text-muted-foreground">
            {missingCertPersonnel.length} người chưa có chứng chỉ hành nghề
          </span>
        </Card>
        <Card className="gap-1.5 border-transparent bg-ink px-4 py-4 text-white ring-ink">
          <span className="text-[12.5px] font-medium text-white/70">
            Doanh thu thuần {latestFinance?.year ?? ""}
          </span>
          <p className="font-mono text-[26px] leading-none font-semibold tabular">
            {latestFinance ? fmtTY(latestFinance.revenue, 0).replace(" tỷ", "") : "—"}
            <span className="ml-1 font-sans text-[13px] font-medium text-white/70">tỷ ₫</span>
          </p>
          <span className="text-[11.5px] text-white/65">
            {growth !== null ? `${growth >= 0 ? "+" : ""}${growth}% so với năm trước` : "Chưa có số liệu so sánh"}
          </span>
        </Card>
      </div>

      {(expiredCerts.length > 0 || expiringCerts.length > 0 || missingCertPersonnel.length > 0) && (
        <div className="flex flex-col gap-2.5">
          {expiredCerts.map((cert) => (
            <Alert key={cert.id} variant="destructive" className="border-danger/30 bg-danger-soft">
              <TriangleAlert aria-hidden />
              <AlertTitle className="text-[13.5px] font-semibold text-danger-ink">
                {cert.name} đã hết hạn
              </AlertTitle>
              <AlertDescription className="text-[12.5px] leading-relaxed text-danger-ink/90">
                Hết hạn ngày {cert.expiryDate.split("-").reverse().join("/")}. Các gói thầu yêu
                cầu chứng chỉ này còn hiệu lực tại thời điểm đóng thầu sẽ bị đánh giá Không đạt.
              </AlertDescription>
              <AlertAction>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCertDialog({ initial: cert })}
                >
                  Gia hạn / cập nhật
                </Button>
              </AlertAction>
            </Alert>
          ))}
          {expiringCerts.map((cert) => (
            <Alert key={cert.id} className="border-warning/40 bg-warning-soft">
              <AlertTriangle aria-hidden className="text-warning" />
              <AlertTitle className="text-[13.5px] font-semibold text-warning-ink">
                {cert.name} sắp hết hạn – còn {daysFromNow(cert.expiryDate)} ngày
              </AlertTitle>
              <AlertDescription className="text-[12.5px] leading-relaxed text-warning-ink/90">
                Hết hạn ngày {cert.expiryDate.split("-").reverse().join("/")}. Nên hoàn tất hồ sơ
                gia hạn trước hạn đóng thầu của các gói đang theo dõi
                {activeTenders.length > 0 ? ` (${activeTenders.length} gói đã phân tích)` : ""}.
              </AlertDescription>
              <AlertAction>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCertDialog({ initial: cert })}
                >
                  Cập nhật
                </Button>
              </AlertAction>
            </Alert>
          ))}
          {missingCertPersonnel.length > 0 && (
            <Alert className="border-border bg-card">
              <AlertTriangle aria-hidden />
              <AlertTitle className="text-[13.5px] font-semibold">
                {missingCertPersonnel.length} nhân sự chủ chốt chưa có chứng chỉ hành nghề trong hồ sơ
              </AlertTitle>
              <AlertDescription className="text-[12.5px] leading-relaxed">
                {missingCertPersonnel.map((p) => `${p.name} (${p.role})`).join(", ")} – điều kiện
                nhân sự có chứng chỉ sẽ được đánh giá “Chưa chắc” cho đến khi bổ sung.
              </AlertDescription>
              <AlertAction>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPersonnelDialog({ initial: missingCertPersonnel[0] })}
                >
                  Bổ sung chứng chỉ
                </Button>
              </AlertAction>
            </Alert>
          )}
        </div>
      )}

      <Tabs value={tab} onValueChange={(value) => setTab(value as CompanyTab)} className="gap-5">
        <TabsList
          variant="line"
          className="h-auto w-full justify-start gap-1 overflow-x-auto border-b border-border p-0 group-data-horizontal/tabs:h-auto"
        >
          <TabsTrigger value="overview" className="shrink-0 px-3 py-2.5 text-[13px]">
            Thông tin & tài chính
          </TabsTrigger>
          <TabsTrigger value="projects" className="shrink-0 px-3 py-2.5 text-[13px]">
            Dự án & hợp đồng · {company.projects.length}
          </TabsTrigger>
          <TabsTrigger value="certificates" className="shrink-0 px-3 py-2.5 text-[13px]">
            Chứng chỉ & giấy phép · {company.certificates.length}
          </TabsTrigger>
          <TabsTrigger value="personnel" className="shrink-0 px-3 py-2.5 text-[13px]">
            Nhân sự chủ chốt · {company.personnel.length}
          </TabsTrigger>
          <TabsTrigger value="partners" className="shrink-0 px-3 py-2.5 text-[13px]">
            Đối tác & liên danh · {company.partners.length}
          </TabsTrigger>
        </TabsList>

        {/* ------------------------------ Overview ------------------------------ */}
        <TabsContent value="overview">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
            <Card className="gap-3">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
                  <Building2 className="size-4 text-primary" aria-hidden />
                  Thông tin doanh nghiệp
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-border pt-4">
                <MetaItem label="Mã số doanh nghiệp">
                  <span className="font-mono">{company.taxCode}</span>
                </MetaItem>
                <MetaItem label="Năm thành lập">{company.foundedYear}</MetaItem>
                <MetaItem label="Lĩnh vực hoạt động">{company.field}</MetaItem>
                <MetaItem label="Số lao động">{company.employees} người</MetaItem>
                <MetaItem label="Địa bàn hoạt động">{company.region}</MetaItem>
                <MetaItem label="Vốn điều lệ">{fmtTY(company.charterCapital)}</MetaItem>
                <MetaItem label="Người đại diện" className="col-span-2">
                  {company.representative}
                </MetaItem>
                <MetaItem label="Ngân hàng bảo lãnh" className="col-span-2">
                  {company.credit.bank} · Hạn mức {fmtTY(company.credit.limit)}
                  <span className="mt-0.5 block text-[11.5px] font-normal text-muted-foreground">
                    {company.credit.note}
                  </span>
                </MetaItem>
              </CardContent>
            </Card>

            <Card className="gap-3">
              <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
                    <Wallet className="size-4 text-primary" aria-hidden />
                    Năng lực tài chính
                  </CardTitle>
                  <CardDescription className="mt-1 text-[12.5px]">
                    Doanh thu thuần, lợi nhuận và hệ số thanh toán theo báo cáo tài chính đã kiểm
                    toán.
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFinanceDialog({ initial: null })}
                >
                  <Plus data-icon="inline-start" />
                  Bổ sung năm
                </Button>
              </CardHeader>
              <CardContent className="flex flex-col gap-4 border-t border-border pt-4">
                <ChartContainer
                  config={CHART_CONFIG}
                  className="aspect-auto h-[168px] w-full"
                  initialDimension={{ width: 420, height: 168 }}
                >
                  <BarChart
                    data={financials.map((f) => ({
                      year: String(f.year),
                      revenue: Math.round(f.revenue / 1_000_000_000),
                    }))}
                    margin={{ top: 8, right: 4, bottom: 0, left: 4 }}
                  >
                    <XAxis dataKey="year" tickLine={false} axisLine={false} tickMargin={6} />
                    <YAxis hide />
                    <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
                    <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[4, 4, 0, 0]} barSize={36} />
                  </BarChart>
                </ChartContainer>
                <div className="overflow-x-auto">
                  <Table className="min-w-[520px]">
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="pl-0">Năm</TableHead>
                        <TableHead className="text-right">Doanh thu</TableHead>
                        <TableHead className="text-right">Lợi nhuận</TableHead>
                        <TableHead className="text-right">Vốn chủ sở hữu</TableHead>
                        <TableHead className="text-right">Thanh toán nhanh</TableHead>
                        <TableHead className="w-10 pr-0">
                          <span className="sr-only">Sửa</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {financials.map((row) => (
                        <TableRow key={row.year}>
                          <TableCell className="pl-0 font-mono text-[13px] font-medium">
                            {row.year}
                          </TableCell>
                          <TableCell className="text-right font-mono text-[12.5px] tabular">
                            {fmtTY(row.revenue)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-[12.5px] tabular">
                            {fmtTY(row.profit)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-[12.5px] tabular">
                            {fmtTY(row.equity)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-[12.5px] tabular">
                            {row.quickRatio.toFixed(2)}
                          </TableCell>
                          <TableCell className="pr-0 text-right">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Sửa số liệu năm ${row.year}`}
                              onClick={() => setFinanceDialog({ initial: row })}
                            >
                              <Pencil />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {latestFinance && (
                  <p className="text-[12px] leading-relaxed text-muted-foreground">
                    Hệ số thanh toán nhanh {latestFinance.year}:{" "}
                    <span className="font-mono font-medium text-foreground">
                      {latestFinance.quickRatio.toFixed(2)}
                    </span>{" "}
                    · Tổng tài sản {fmtTY(latestFinance.totalAssets)}. Báo cáo tài chính đầy đủ:{" "}
                    <span className="font-medium text-foreground">BCTC_{latestFinance.year}_da-kiem-toan.pdf</span>
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ------------------------------ Projects ------------------------------ */}
        <TabsContent value="projects">
          <Card className="gap-4">
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div>
                <CardTitle className="text-[15px] font-semibold">Dự án & hợp đồng đã thực hiện</CardTitle>
                <CardDescription className="mt-1 text-[12.5px]">
                  Là bằng chứng cho điều kiện “hợp đồng tương tự”. Cập nhật giá trị, năm hoàn
                  thành và lĩnh vực để AI đối chiếu đúng ngưỡng.
                </CardDescription>
              </div>
              <Button size="sm" onClick={() => setProjectDialog({ initial: null })}>
                <Plus data-icon="inline-start" />
                Thêm dự án
              </Button>
            </CardHeader>
            <CardContent className="px-0">
              <div className="overflow-x-auto">
                <Table className="min-w-[980px]">
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-4 sm:pl-6">Dự án / hợp đồng</TableHead>
                      <TableHead>Lĩnh vực</TableHead>
                      <TableHead className="text-right">Giá trị</TableHead>
                      <TableHead>Thời gian</TableHead>
                      <TableHead>Vai trò</TableHead>
                      <TableHead>Tài liệu</TableHead>
                      <TableHead className="w-12 pr-4 sm:pr-6">
                        <span className="sr-only">Thao tác</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {company.projects.map((project) => (
                      <TableRow key={project.id} className="align-top">
                        <TableCell className="max-w-[320px] py-3 pl-4 whitespace-normal sm:pl-6">
                          <span className="text-[13.5px] leading-snug font-medium">
                            {project.name}
                          </span>
                          <span className="mt-1 block text-[11.5px] text-muted-foreground">
                            {project.client}
                            {project.location ? ` · ${project.location}` : ""}
                          </span>
                          {project.note && (
                            <span className="mt-1 block text-[11.5px] leading-relaxed text-muted-foreground">
                              {project.note}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="py-3 whitespace-nowrap">
                          <Badge variant="secondary" className="rounded-md">
                            {project.sector}
                          </Badge>
                          {project.grade && (
                            <span className="mt-1 block text-[11.5px] text-muted-foreground">
                              {project.grade}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="py-3 text-right font-mono text-[13px] font-medium whitespace-nowrap tabular">
                          {fmtTY(project.value)}
                        </TableCell>
                        <TableCell className="py-3 font-mono text-[12.5px] whitespace-nowrap tabular">
                          {project.startYear}–{project.endYear ?? "nay"}
                          <span className="mt-1 block font-sans text-[11.5px] text-muted-foreground">
                            {project.status}
                          </span>
                        </TableCell>
                        <TableCell className="py-3 text-[12.5px] whitespace-nowrap">
                          {project.role}
                        </TableCell>
                        <TableCell className="max-w-[220px] py-3 whitespace-normal">
                          <span className="flex items-start gap-1.5 text-[12px] leading-snug text-foreground/85">
                            <FileText className="mt-0.5 size-3 shrink-0 text-muted-foreground" aria-hidden />
                            <span>{project.documents.join("; ") || "Chưa có tài liệu"}</span>
                          </span>
                          <span
                            className={cn(
                              "mt-1.5 inline-flex items-center gap-1 text-[11.5px] font-medium",
                              project.verified ? "text-success-ink" : "text-warning-ink",
                            )}
                          >
                            {project.verified ? (
                              <ShieldCheck className="size-3" aria-hidden />
                            ) : (
                              <AlertTriangle className="size-3" aria-hidden />
                            )}
                            {project.verified ? "Đã xác minh" : "Chưa xác minh"}
                          </span>
                        </TableCell>
                        <TableCell className="py-3 pr-4 sm:pr-6">
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Thao tác cho dự án ${project.name}`}
                                />
                              }
                            >
                              <Ellipsis />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44">
                              <DropdownMenuGroup>
                                <DropdownMenuItem onClick={() => setProjectDialog({ initial: project })}>
                                  <Pencil /> Sửa dự án
                                </DropdownMenuItem>
                              </DropdownMenuGroup>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() =>
                                  setConfirm({
                                    title: "Xóa dự án khỏi hồ sơ năng lực?",
                                    description: `“${project.name}” sẽ bị xóa khỏi bằng chứng đối chiếu. Các gói thầu đang theo dõi được đánh giá lại ngay sau đó.`,
                                    confirmLabel: "Xóa dự án",
                                    onConfirm: () => removeProject(project.id),
                                  })
                                }
                              >
                                Xóa dự án
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ------------------------------ Certificates ------------------------------ */}
        <TabsContent value="certificates">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-semibold tracking-tight">Chứng chỉ & giấy phép</h2>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  Cảnh báo hết hạn được tính trước {settings.certWarningDays} ngày so với ngày
                  hiện tại; hiệu lực so với ngày đóng thầu được kiểm tra riêng cho từng gói.
                </p>
              </div>
              <Button size="sm" onClick={() => setCertDialog({ initial: null })}>
                <Plus data-icon="inline-start" />
                Thêm chứng chỉ
              </Button>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              {company.certificates.map((cert) => {
                const status = certStatus(cert, settings.certWarningDays);
                return (
                  <Card key={cert.id} className="gap-3">
                    <CardHeader className="gap-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {CERT_TYPE_LABEL[cert.type]}
                            {cert.rank ? ` · ${RANK_LABEL[cert.rank]}` : ""}
                          </span>
                          <CardTitle className="mt-1 text-[15px] leading-snug font-semibold">
                            {cert.name}
                          </CardTitle>
                        </div>
                        <Badge
                          variant="outline"
                          className={cn(
                            "shrink-0 gap-1 rounded-md border font-medium",
                            status.tone === "valid" && "border-success/25 bg-success-soft text-success-ink",
                            status.tone === "expiring" && "border-warning/30 bg-warning-soft text-warning-ink",
                            status.tone === "expired" && "border-danger/25 bg-danger-soft text-danger-ink",
                          )}
                        >
                          {status.tone === "valid" ? (
                            <CheckCircle2 aria-hidden />
                          ) : (
                            <AlertTriangle aria-hidden />
                          )}
                          {status.label}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                        <MetaItem label="Số hiệu">
                          <span className="font-mono text-[12.5px]">{cert.number}</span>
                        </MetaItem>
                        <MetaItem label="Cơ quan cấp">
                          <span className="text-[12.5px]">{cert.issuer || "—"}</span>
                        </MetaItem>
                        <MetaItem label="Ngày cấp">
                          <span className="font-mono text-[12.5px]">
                            {cert.issuedDate.split("-").reverse().join("/")}
                          </span>
                        </MetaItem>
                        <MetaItem label="Hết hạn">
                          <span className="font-mono text-[12.5px]">
                            {cert.expiryDate.split("-").reverse().join("/")}
                          </span>
                        </MetaItem>
                      </dl>
                      {cert.note && (
                        <p className="rounded-md bg-muted/50 px-2.5 py-2 text-[12px] leading-relaxed text-muted-foreground">
                          {cert.note}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                        {cert.file && (
                          <span className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground">
                            <FileText className="size-3.5" aria-hidden />
                            {cert.file}
                          </span>
                        )}
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 text-[11.5px] font-medium",
                            cert.verified ? "text-success-ink" : "text-warning-ink",
                          )}
                        >
                          <BadgeCheck className="size-3.5" aria-hidden />
                          {cert.verified ? "Đã xác minh" : "Chưa xác minh"}
                        </span>
                        <div className="ml-auto flex items-center gap-1.5">
                          <Button size="sm" variant="outline" onClick={() => setCertDialog({ initial: cert })}>
                            {status.tone === "valid" ? "Sửa" : "Gia hạn / cập nhật"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Xóa chứng chỉ ${cert.name}`}
                            onClick={() =>
                              setConfirm({
                                title: "Xóa chứng chỉ khỏi hồ sơ?",
                                description: `“${cert.name}” sẽ không còn được dùng để đối chiếu điều kiện năng lực.`,
                                confirmLabel: "Xóa chứng chỉ",
                                onConfirm: () => removeCertificate(cert.id),
                              })
                            }
                          >
                            <Ellipsis />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </TabsContent>

        {/* ------------------------------ Personnel ------------------------------ */}
        <TabsContent value="personnel">
          <Card className="gap-4">
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div>
                <CardTitle className="text-[15px] font-semibold">Nhân sự chủ chốt</CardTitle>
                <CardDescription className="mt-1 text-[12.5px]">
                  Mỗi nhân sự gồm vai trò, số năm kinh nghiệm và chứng chỉ hành nghề (nếu có) –
                  dùng để đối chiếu điều kiện nhân sự của gói thầu.
                </CardDescription>
              </div>
              <Button size="sm" onClick={() => setPersonnelDialog({ initial: null })}>
                <Plus data-icon="inline-start" />
                Thêm nhân sự
              </Button>
            </CardHeader>
            <CardContent className="px-0">
              <div className="overflow-x-auto">
                <Table className="min-w-[820px]">
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-4 sm:pl-6">Họ và tên</TableHead>
                      <TableHead>Vị trí đảm nhiệm</TableHead>
                      <TableHead className="text-right">Kinh nghiệm</TableHead>
                      <TableHead>Chứng chỉ hành nghề</TableHead>
                      <TableHead className="w-20 pr-4 sm:pr-6">
                        <span className="sr-only">Thao tác</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {company.personnel.map((person) => {
                      const cert = person.certificate;
                      const valid = cert ? isStillValid(cert.expiryDate, DEMO_NOW_ISO) : false;
                      return (
                        <TableRow key={person.id} className="align-top">
                          <TableCell className="py-3 pl-4 sm:pl-6">
                            <span className="flex items-center gap-2.5">
                              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-[11px] font-semibold text-foreground">
                                {person.name
                                  .split(" ")
                                  .slice(-2)
                                  .map((w) => w[0])
                                  .join("")}
                              </span>
                              <span>
                                <span className="block text-[13.5px] font-medium">{person.name}</span>
                                {person.note && (
                                  <span className="mt-0.5 block max-w-[260px] text-[11.5px] leading-relaxed text-muted-foreground">
                                    {person.note}
                                  </span>
                                )}
                              </span>
                            </span>
                          </TableCell>
                          <TableCell className="py-3 text-[13px]">{person.role}</TableCell>
                          <TableCell className="py-3 text-right font-mono text-[13px] tabular">
                            {person.yearsExperience} năm
                          </TableCell>
                          <TableCell className="max-w-[320px] py-3 whitespace-normal">
                            {cert ? (
                              <>
                                <span className="block text-[12.5px] leading-snug font-medium">
                                  {cert.name}
                                </span>
                                <span
                                  className={cn(
                                    "mt-1 block text-[11.5px]",
                                    valid ? "text-muted-foreground" : "font-medium text-danger-ink",
                                  )}
                                >
                                  {cert.number ? `Số ${cert.number} · ` : ""}
                                  {valid
                                    ? `Hiệu lực đến ${(cert.expiryDate ?? "").split("-").reverse().join("/")}`
                                    : "Đã hết hạn"}
                                  {!cert.verified ? " · chưa xác minh" : ""}
                                </span>
                              </>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-md bg-warning-soft px-2 py-1 text-[11.5px] font-medium text-warning-ink">
                                <AlertTriangle className="size-3" aria-hidden />
                                Chưa có chứng chỉ trong hồ sơ
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="py-3 pr-4 sm:pr-6">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Sửa nhân sự ${person.name}`}
                                onClick={() => setPersonnelDialog({ initial: person })}
                              >
                                <Pencil />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Xóa nhân sự ${person.name}`}
                                onClick={() =>
                                  setConfirm({
                                    title: "Xóa nhân sự khỏi hồ sơ?",
                                    description: `${person.name} (${person.role}) sẽ bị xóa khỏi bằng chứng đối chiếu nhân sự.`,
                                    confirmLabel: "Xóa nhân sự",
                                    onConfirm: () => removePersonnel(person.id),
                                  })
                                }
                              >
                                <Ellipsis />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ------------------------------ Partners ------------------------------ */}
        <TabsContent value="partners">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-semibold tracking-tight">Đối tác & liên danh</h2>
                <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-muted-foreground">
                  Khi một đề xuất liên danh được ghi nhận cho gói thầu, dự án, chứng chỉ và nhân
                  sự của đối tác sẽ được tính vào phán quyết đủ điều kiện của gói đó.
                </p>
              </div>
              <Button size="sm" onClick={() => setPartnerDialog({ initial: null })}>
                <Plus data-icon="inline-start" />
                Thêm đối tác
              </Button>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              {company.partners.map((partner) => (
                <Card key={partner.id} className="gap-3">
                  <CardHeader className="gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-info-soft text-info-ink">
                          <Handshake className="size-4" aria-hidden />
                        </span>
                        <div className="min-w-0">
                          <CardTitle className="text-[15px] leading-snug font-semibold">
                            {partner.name}
                          </CardTitle>
                          <span className="mt-0.5 block text-[12px] text-muted-foreground">
                            {partner.field} · {partner.region}
                          </span>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Sửa đối tác ${partner.name}`}
                          onClick={() => setPartnerDialog({ initial: partner })}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Xóa đối tác ${partner.name}`}
                          onClick={() =>
                            setConfirm({
                              title: "Xóa đối tác khỏi hồ sơ?",
                              description: `${partner.name} sẽ không còn xuất hiện trong đề xuất liên danh và liên danh đang ghi nhận (nếu có) sẽ bị gỡ.`,
                              confirmLabel: "Xóa đối tác",
                              onConfirm: () => removePartner(partner.id),
                            })
                          }
                        >
                          <Ellipsis />
                        </Button>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary" className="rounded-md">
                        {partner.relationship}
                      </Badge>
                      {jvPartners.has(partner.id) && (
                        <Badge
                          variant="outline"
                          className="rounded-md border-primary/25 bg-info-soft text-info-ink"
                        >
                          Đang tính trong liên danh
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    <p className="text-[12.5px] leading-relaxed text-foreground/85">{partner.note}</p>
                    <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-3">
                      <SectionLabel>Năng lực có thể huy động</SectionLabel>
                      <ul className="flex flex-col gap-1.5 text-[12px] leading-relaxed text-foreground/85">
                        {partner.projects.map((project) => (
                          <li key={project.id} className="flex items-start gap-2">
                            <BadgeCheck className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
                            <span>
                              Dự án: {project.name} – {fmtTY(project.value)} ({project.sector},{" "}
                              {project.startYear}
                              {project.endYear ? `–${project.endYear}` : ""})
                            </span>
                          </li>
                        ))}
                        {partner.certificates.map((cert) => (
                          <li key={cert.id} className="flex items-start gap-2">
                            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
                            <span>{partnerCertText(cert)}</span>
                          </li>
                        ))}
                        {partner.personnel.map((person) => (
                          <li key={person.id} className="flex items-start gap-2">
                            <Users className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
                            <span>
                              Nhân sự: {person.name} – {person.role}, {person.yearsExperience} năm
                              {person.certificate ? " (có chứng chỉ hành nghề)" : ""}
                            </span>
                          </li>
                        ))}
                        {partner.projects.length === 0 &&
                          partner.certificates.length === 0 &&
                          partner.personnel.length === 0 && (
                            <li className="text-muted-foreground">
                              Chưa khai báo năng lực chi tiết cho đối tác này.
                            </li>
                          )}
                      </ul>
                    </div>
                    <p className="text-[12px] text-muted-foreground">
                      Đầu mối: <span className="text-foreground/85">{partner.contact || "—"}</span>
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <DemoNote>
        Hồ sơ năng lực là nguồn dữ liệu duy nhất để AI đối chiếu điều kiện. Thay đổi bất kỳ mục
        nào ở đây sẽ tự động tính lại phán quyết và Fit Score cho toàn bộ gói thầu đang theo dõi –
        không cần chạy lại phân tích thủ công.
      </DemoNote>

      <CompanyInfoDialog open={infoOpen} onOpenChange={setInfoOpen} company={company} />
      <ProjectDialog
        open={Boolean(projectDialog)}
        onOpenChange={(open) => !open && setProjectDialog(null)}
        initial={projectDialog?.initial}
      />
      <CertificateDialog
        open={Boolean(certDialog)}
        onOpenChange={(open) => !open && setCertDialog(null)}
        initial={certDialog?.initial}
      />
      <PersonnelEditDialog
        open={Boolean(personnelDialog)}
        onOpenChange={(open) => !open && setPersonnelDialog(null)}
        initial={personnelDialog?.initial}
      />
      <PartnerDialog
        open={Boolean(partnerDialog)}
        onOpenChange={(open) => !open && setPartnerDialog(null)}
        initial={partnerDialog?.initial}
      />
      <FinancialDialog
        open={Boolean(financeDialog)}
        onOpenChange={(open) => !open && setFinanceDialog(null)}
        initial={financeDialog?.initial}
        existingYears={financials.map((f) => f.year)}
      />
      <ConfirmDialog
        open={Boolean(confirm)}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={confirm?.title ?? ""}
        description={confirm?.description ?? ""}
        confirmLabel={confirm?.confirmLabel}
        onConfirm={() => confirm?.onConfirm()}
      />
    </PageContainer>
  );
}

function partnerCertText(cert: Certificate): string {
  return `Chứng chỉ: ${cert.name}${cert.rank ? ` – ${RANK_LABEL[cert.rank]}` : ""}${
    cert.expiryDate ? `, hiệu lực đến ${cert.expiryDate.split("-").reverse().join("/")}` : ""
  }`;
}
