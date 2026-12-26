"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Bell, Download, FileDown, RotateCcw, ShieldCheck, Sliders, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DemoNote, SectionLabel } from "@/components/shared/ui-bits";
import { useBidPilot } from "@/lib/store";
import { downloadJSON } from "@/lib/report-export";
import { DEMO_NOW_ISO, fmtDate } from "@/lib/format";
import type { Settings } from "@/lib/types";

function SwitchRow({
  id,
  title,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Field orientation="horizontal" className="items-start gap-3">
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
        className="mt-0.5"
      />
      <FieldLabel htmlFor={id} className="flex-col items-start gap-0.5 font-normal">
        <span className="text-[13px] font-medium text-foreground">{title}</span>
        <span className="text-[12px] leading-relaxed font-normal text-muted-foreground">
          {description}
        </span>
      </FieldLabel>
    </Field>
  );
}

function clampNumber(value: string, min: number, max: number, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

export function SettingsView() {
  const { state, updateSettings, resetDemo } = useBidPilot();
  const { settings, company } = state;
  const [resetOpen, setResetOpen] = useState(false);

  const patch = (next: Partial<Settings>, message?: string) => {
    updateSettings(next);
    if (message) toast.success("Đã cập nhật cài đặt", { description: message });
  };

  const exportJson = () => {
    downloadJSON(`BidPilot_DemoData_${fmtDate(DEMO_NOW_ISO).replace(/\//g, "")}.json`, {
      exportedAt: DEMO_NOW_ISO,
      note: "Dữ liệu demo BidPilot AI – không dùng cho thẩm định pháp lý.",
      company: state.company,
      tenders: state.tenders,
      jointVentures: state.jointVentures,
      decisions: state.decisions,
      history: state.history,
      activity: state.activity,
      settings: state.settings,
    });
    toast.success("Đã xuất dữ liệu demo (JSON)");
  };

  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Cài đặt"
        title="Cấu hình không gian làm việc"
        description={`Áp dụng cho ${company.shortName}. Thay đổi được lưu ngay trong phiên làm việc và ảnh hưởng tới cảnh báo, phân tích và nội dung báo cáo.`}
      />

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <div className="flex flex-col gap-5">
          <Card className="gap-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
                <Sliders className="size-4 text-primary" aria-hidden />
                Doanh nghiệp & dữ liệu mặc định
              </CardTitle>
              <CardDescription className="text-[12.5px]">
                Dùng khi tạo gói thầu mới từ HSMT tải lên hoặc nhập thủ công.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 border-t border-border pt-4">
              <Field>
                <FieldLabel htmlFor="set-province">Tỉnh / thành mặc định</FieldLabel>
                <Input
                  id="set-province"
                  value={settings.defaultProvince}
                  onChange={(event) => patch({ defaultProvince: event.target.value })}
                  className="max-w-xs"
                />
                <FieldDescription>
                  Tự điền vào trường “Tỉnh / thành” khi thêm gói thầu mới.
                </FieldDescription>
              </Field>
              <Separator />
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <SectionLabel>Đơn vị tiền tệ</SectionLabel>
                  <p className="text-[13px] font-medium">VNĐ (hiển thị triệu / tỷ đồng)</p>
                </div>
                <div className="flex flex-col gap-1">
                  <SectionLabel>Ngôn ngữ báo cáo</SectionLabel>
                  <p className="text-[13px] font-medium">Tiếng Việt</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="gap-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
                <Bell className="size-4 text-primary" aria-hidden />
                Ngưỡng cảnh báo & nhắc việc
              </CardTitle>
              <CardDescription className="text-[12.5px]">
                Điều khiển các cảnh báo hiển thị trên thanh thông báo và trong hồ sơ năng lực.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 border-t border-border pt-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="set-cert-days">
                    Cảnh báo chứng chỉ sắp hết hạn (ngày)
                  </FieldLabel>
                  <Input
                    id="set-cert-days"
                    type="number"
                    min={0}
                    max={180}
                    value={settings.certWarningDays}
                    onChange={(event) =>
                      patch({
                        certWarningDays: clampNumber(event.target.value, 0, 180, settings.certWarningDays),
                      })
                    }
                    className="w-28 font-mono"
                  />
                  <FieldDescription>
                    Chứng chỉ hết hạn trong khoảng này sẽ được đánh dấu “Sắp hết hạn”.
                  </FieldDescription>
                </Field>
                <Field>
                  <FieldLabel htmlFor="set-deadline-days">
                    Nhắc hạn đóng thầu trước (ngày)
                  </FieldLabel>
                  <Input
                    id="set-deadline-days"
                    type="number"
                    min={0}
                    max={90}
                    value={settings.deadlineReminderDays}
                    onChange={(event) =>
                      patch({
                        deadlineReminderDays: clampNumber(
                          event.target.value,
                          0,
                          90,
                          settings.deadlineReminderDays,
                        ),
                      })
                    }
                    className="w-28 font-mono"
                  />
                  <FieldDescription>
                    Gói thầu có hạn nộp trong khoảng này sẽ xuất hiện trong thông báo.
                  </FieldDescription>
                </Field>
              </div>
              <Separator />
              <SwitchRow
                id="set-notify-cert"
                title="Thông báo chứng chỉ hết hạn / sắp hết hạn"
                description="Hiển thị trên biểu tượng chuông ở thanh trên cùng và trong Hồ sơ năng lực."
                checked={settings.notifyCertExpiry}
                onCheckedChange={(checked) => patch({ notifyCertExpiry: checked })}
              />
              <SwitchRow
                id="set-notify-deadline"
                title="Thông báo hạn đóng thầu sắp tới"
                description="Nhắc trước hạn nộp theo số ngày ở trên."
                checked={settings.notifyDeadline}
                onCheckedChange={(checked) => patch({ notifyDeadline: checked })}
              />
              <SwitchRow
                id="set-notify-digest"
                title="Bản tin tổng hợp hằng tuần (demo)"
                description="Trong bản prototype, tùy chọn này chỉ lưu trạng thái – chưa gửi email thật."
                checked={settings.notifyWeeklyDigest}
                onCheckedChange={(checked) => patch({ notifyWeeklyDigest: checked })}
              />
            </CardContent>
          </Card>

          <Card className="gap-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
                <Sparkles className="size-4 text-primary" aria-hidden />
                Phân tích & kiểm chứng
              </CardTitle>
              <CardDescription className="text-[12.5px]">
                Các lớp kiểm chứng giúp hạn chế kết luận sai của AI.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 border-t border-border pt-4">
              <SwitchRow
                id="set-ocr"
                title="Đọc OCR cho hồ sơ scan chất lượng thấp"
                description="Trích xuất nội dung từ bản scan, đồng thời gắn cảnh báo độ tin cậy khi nội dung mờ."
                checked={settings.ocrEnabled}
                onCheckedChange={(checked) => patch({ ocrEnabled: checked })}
              />
              <SwitchRow
                id="set-verify-numbers"
                title="Kiểm chứng số liệu, ngày tháng bằng rule engine"
                description="Ngưỡng giá trị, số năm, ngày hiệu lực chứng chỉ được kiểm tra lại bằng quy tắc cứng thay vì chỉ dựa vào suy luận của mô hình."
                checked={settings.verifyNumbers}
                onCheckedChange={(checked) => patch({ verifyNumbers: checked })}
              />
              <SwitchRow
                id="set-human-approval"
                title="Bắt buộc con người phê duyệt trước khi chốt quyết định"
                description="Mọi quyết định Bid/No-bid phải do người dùng lưu kèm tên người thực hiện; AI không tự động quyết định thay doanh nghiệp."
                checked={settings.humanApprovalRequired}
                onCheckedChange={(checked) => patch({ humanApprovalRequired: checked })}
                disabled
              />
              <SwitchRow
                id="set-auto-analyze"
                title="Tự động phân tích sau khi tải HSMT"
                description="Bỏ qua bước xác nhận thông tin nếu thông tin gợi ý từ tệp đã đầy đủ và bắt đầu phân tích ngay."
                checked={settings.autoAnalyzeOnUpload}
                onCheckedChange={(checked) =>
                  patch(
                    { autoAnalyzeOnUpload: checked },
                    checked
                      ? "HSMT tải lên sẽ được phân tích ngay sau bước chọn tệp."
                      : undefined,
                  )
                }
              />
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-5">
          <Card className="gap-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
                <FileDown className="size-4 text-primary" aria-hidden />
                Nội dung báo cáo PDF
              </CardTitle>
              <CardDescription className="text-[12.5px]">
                Áp dụng cho báo cáo phân tích gói thầu được xuất từ màn hình Phân tích và Báo cáo.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 border-t border-border pt-4">
              <SwitchRow
                id="set-report-evidence"
                title="Kèm bằng chứng đối chiếu cho từng yêu cầu"
                description="Thêm cột “Bằng chứng đối chiếu” vào bảng yêu cầu trong báo cáo."
                checked={settings.reportIncludeEvidence}
                onCheckedChange={(checked) => patch({ reportIncludeEvidence: checked })}
              />
              <SwitchRow
                id="set-report-citations"
                title="Kèm trích dẫn mục và trang nguồn"
                description="Thêm cột “Trích dẫn nguồn” (mục HSMT, ngưỡng, trang) để tra cứu lại."
                checked={settings.reportIncludeCitations}
                onCheckedChange={(checked) => patch({ reportIncludeCitations: checked })}
              />
              <SwitchRow
                id="set-report-gaps"
                title="Kèm phân tích khoảng trống & rủi ro"
                description="Thêm mục 3 với nguyên nhân, ảnh hưởng và mức độ nghiêm trọng của từng khoảng trống."
                checked={settings.reportIncludeGaps}
                onCheckedChange={(checked) => patch({ reportIncludeGaps: checked })}
              />
            </CardContent>
          </Card>

          <Card className="gap-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
                <ShieldCheck className="size-4 text-primary" aria-hidden />
                Mô hình AI
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 border-t border-border pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[13px] font-medium">{settings.aiModel}</span>
                <Badge variant="secondary" className="rounded-md">
                  Mô phỏng cục bộ
                </Badge>
                <Badge variant="outline" className="rounded-md border-border">
                  Không gửi dữ liệu ra ngoài
                </Badge>
              </div>
              <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                Trong bản prototype, kết quả phân tích được sinh từ bộ quy tắc đối chiếu và kịch
                bản mô phỏng chạy hoàn toàn trong trình duyệt. Khi tích hợp mô hình thật, phần
                suy luận điều kiện có thể thay bằng mô hình ngôn ngữ chạy nội bộ (vLLM/Ollama) để
                giữ dữ liệu doanh nghiệp trong hạ tầng riêng.
              </p>
              <Separator />
              <div className="flex flex-col gap-1.5">
                <SectionLabel>Ngữ cảnh đánh giá</SectionLabel>
                <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                  Ngày tham chiếu của dữ liệu demo:{" "}
                  <span className="font-mono text-foreground">{fmtDate(DEMO_NOW_ISO)}</span>. Hạn
                  nộp, ngày hết hạn chứng chỉ và số ngày còn lại được tính theo mốc này để dữ liệu
                  demo luôn nhất quán.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="gap-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
                <Download className="size-4 text-primary" aria-hidden />
                Dữ liệu demo
              </CardTitle>
              <CardDescription className="text-[12.5px]">
                Dữ liệu demo được lưu trong phiên làm việc hiện tại; tải lại trang sẽ đưa danh
                mục về trạng thái ban đầu.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 border-t border-border pt-4">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12.5px]">
                <dt className="text-muted-foreground">Gói thầu</dt>
                <dd className="text-right font-mono tabular">{state.tenders.length}</dd>
                <dt className="text-muted-foreground">Dự án / chứng chỉ / nhân sự</dt>
                <dd className="text-right font-mono tabular">
                  {company.projects.length} / {company.certificates.length} /{" "}
                  {company.personnel.length}
                </dd>
                <dt className="text-muted-foreground">Liên danh đang ghi nhận</dt>
                <dd className="text-right font-mono tabular">{state.jointVentures.length}</dd>
                <dt className="text-muted-foreground">Quyết định đã lưu</dt>
                <dd className="text-right font-mono tabular">{state.decisions.length}</dd>
              </dl>
              <Separator />
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={exportJson}>
                  <Download data-icon="inline-start" />
                  Xuất dữ liệu demo (JSON)
                </Button>
                <Button variant="outline" onClick={() => setResetOpen(true)}>
                  <RotateCcw data-icon="inline-start" />
                  Đặt lại dữ liệu demo
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <DemoNote>
        BidPilot AI bản demo – mọi thành phần phân tích, cảnh báo và báo cáo đều chạy trên dữ liệu
        mô phỏng. Không sử dụng kết quả cho thẩm định pháp lý hoặc quyết định đấu thầu thực tế.
      </DemoNote>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Đặt lại toàn bộ dữ liệu demo?"
        description="Gói thầu, hồ sơ năng lực, liên danh, quyết định và lịch sử phân tích sẽ trở về trạng thái ban đầu. Thao tác này không thể hoàn tác."
        confirmLabel="Đặt lại dữ liệu"
        onConfirm={resetDemo}
      />
    </PageContainer>
  );
}
