"use client";

import { useRef, useState } from "react";
import { ChevronLeft, FileText, Plus, Trash2, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SectionLabel } from "@/components/shared/ui-bits";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { useBidPilot } from "@/lib/store";
import { buildNewTender } from "@/lib/create-tender";
import { SECTOR_OPTIONS } from "@/lib/options";
import {
  DEMO_NOW_ISO,
  addDays,
  fmtFileSize,
  fromVietnamLocalInput,
  toVietnamLocalInput,
} from "@/lib/format";
import type { Sector } from "@/lib/types";

interface DraftRow {
  key: string;
  fileName: string;
  fileSize: number;
  totalPages: number;
  name: string;
  investor: string;
  sector: Sector;
  valueTy: string;
  location: string;
  province: string;
  deadlineLocal: string;
  contractDuration: string;
}

const SAMPLE_FILES: { fileName: string; size: number; row: Omit<DraftRow, "key" | "fileName" | "fileSize" | "totalPages"> }[] = [
  {
    fileName: "HSMT_IB2601-0712_CaiTaoTruongTieuHocDongDa.pdf",
    size: 5_240_000,
    row: {
      name: "Gói thầu số 01: Cải tạo, nâng cấp Trường Tiểu học Đống Đa – khu nhà học 4 tầng",
      investor: "Ban Quản lý dự án Đầu tư xây dựng thành phố Vĩnh Yên",
      sector: "Dân dụng",
      valueTy: "42",
      location: "Phường Đống Đa, thành phố Vĩnh Yên, tỉnh Vĩnh Phúc",
      province: "Vĩnh Phúc",
      deadlineLocal: "2027-02-05T09:00",
      contractDuration: "360 ngày",
    },
  },
  {
    fileName: "HSMT_IB2601-0731_MoRongNhaXuongKhaiQuang.pdf",
    size: 7_860_000,
    row: {
      name: "Gói thầu số 02: Mở rộng nhà xưởng sản xuất KCN Khai Quang – giai đoạn 2",
      investor: "Công ty TNHH Cơ khí Thăng Long",
      sector: "Công nghiệp",
      valueTy: "78",
      location: "KCN Khai Quang, thành phố Vĩnh Yên, tỉnh Vĩnh Phúc",
      province: "Vĩnh Phúc",
      deadlineLocal: "2027-02-26T09:00",
      contractDuration: "420 ngày",
    },
  },
];

function nameFromFile(fileName: string): string {
  const base = fileName
    .replace(/\.[^.]+$/, "")
    .replace(/^HSMT[_-\s]*/i, "")
    .replace(/[_]+/g, " ")
    .trim();
  return base ? `Gói thầu: ${base}` : "";
}

function defaultDeadline(): string {
  return toVietnamLocalInput(addDays(DEMO_NOW_ISO, 30));
}

export function UploadDialog({ onClose }: { onClose: () => void }) {
  const { state, addTender, startAnalysis } = useBidPilot();
  const [step, setStep] = useState<1 | 2>(1);
  const [rows, setRows] = useState<DraftRow[]>([]);
  const [rejected, setRejected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const busyRef = useRef(false);

  const addDrafts = (incoming: DraftRow[]) => {
    setRows((prev) => {
      const existing = new Set(prev.map((r) => r.fileName));
      return [...prev, ...incoming.filter((r) => !existing.has(r.fileName))];
    });
  };

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const valid: DraftRow[] = [];
    const invalid: string[] = [];
    Array.from(fileList).forEach((file) => {
      const isPdf = file.name.toLowerCase().endsWith(".pdf");
      if (!isPdf || file.size === 0) {
        invalid.push(
          `${file.name} – ${!isPdf ? "không phải tệp PDF" : "tệp rỗng, không đọc được nội dung"}`,
        );
        return;
      }
      valid.push({
        key: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 7)}`,
        fileName: file.name,
        fileSize: file.size,
        totalPages: Math.max(24, Math.round(file.size / 64_000)),
        name: nameFromFile(file.name),
        investor: "",
        sector: "Dân dụng",
        valueTy: "",
        location: "",
        province: state.settings.defaultProvince,
        deadlineLocal: defaultDeadline(),
        contractDuration: "360 ngày",
      });
    });
    setRejected(invalid);
    addDrafts(valid);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const addSamples = () => {
    addDrafts(
      SAMPLE_FILES.map((sample, index) => ({
        key: `sample-${index}-${Date.now()}`,
        fileName: sample.fileName,
        fileSize: sample.size,
        totalPages: index === 0 ? 88 : 104,
        ...sample.row,
      })),
    );
    setRejected([]);
    setError(null);
  };

  const updateRow = <K extends keyof DraftRow>(key: string, field: K, value: DraftRow[K]) => {
    setRows((prev) => prev.map((row) => (row.key === key ? { ...row, [field]: value } : row)));
  };

  const removeRow = (key: string) => setRows((prev) => prev.filter((row) => row.key !== key));

  const validateRows = (): string | null => {
    if (rows.length === 0) return "Chưa có hồ sơ mời thầu nào được chọn.";
    for (const row of rows) {
      if (!row.name.trim()) return `Thiếu tên gói thầu cho tệp ${row.fileName}.`;
      if (!row.investor.trim()) return `Thiếu tên chủ đầu tư cho gói “${row.name}”.`;
      const value = Number(row.valueTy);
      if (!Number.isFinite(value) || value <= 0) return `Giá trị gói thầu chưa hợp lệ cho tệp ${row.fileName}.`;
      if (!row.location.trim()) return `Thiếu địa điểm thực hiện cho gói “${row.name}”.`;
      if (!row.deadlineLocal) return `Thiếu hạn nộp hồ sơ cho gói “${row.name}”.`;
    }
    return null;
  };

  const submit = () => {
    if (busyRef.current) return;
    const validation = validateRows();
    if (validation) {
      setError(validation);
      return;
    }
    busyRef.current = true;
    setSubmitting(true);
    setError(null);

    const createdIds: string[] = [];
    rows.forEach((row, index) => {
      const id = `t-upload-${Date.now().toString(36)}-${index}`;
      const value = Math.round(Number(row.valueTy) * 1_000_000_000);
      const tender = buildNewTender({
        id,
        code: `IB2601-${String(740 + Math.floor(Math.random() * 200)).padStart(4, "0")}`,
        name: row.name.trim(),
        investor: row.investor.trim(),
        sector: row.sector,
        field: row.sector,
        value,
        location: row.location.trim(),
        province: row.province.trim() || state.settings.defaultProvince,
        deadline: fromVietnamLocalInput(row.deadlineLocal),
        contractDuration: row.contractDuration || "360 ngày",
        fileName: row.fileName,
        fileSize: row.fileSize,
        totalPages: row.totalPages,
        source: "upload",
      });
      addTender(tender);
      createdIds.push(id);
    });

    onClose();
    startAnalysis(createdIds, "analyze");
  };

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="max-h-[92svh] max-w-3xl sm:max-w-3xl gap-4 overflow-y-auto">
        <DialogHeader>
          <SectionLabel>Nạp hồ sơ mời thầu · Bước {step}/2</SectionLabel>
          <DialogTitle className="text-lg">
            {step === 1
              ? "Chọn hồ sơ mời thầu (PDF)"
              : "Xác nhận thông tin gói thầu trước khi phân tích"}
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            {step === 1
              ? "Tải lên một hoặc nhiều tệp PDF. AI sẽ đọc cấu trúc, bóc tách điều kiện và gắn trích dẫn trang nguồn – không cần nhập tay nội dung HSMT."
              : "Thông tin dưới đây được gợi ý từ tệp và có thể chỉnh sửa. Hạn nộp hồ sơ được dùng để kiểm tra hiệu lực chứng chỉ và tiến độ chuẩn bị."}
          </DialogDescription>
        </DialogHeader>

        {step === 1 && (
          <div className="flex flex-col gap-4">
            <div
              className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/40 px-6 py-8 text-center"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                handleFiles(event.dataTransfer.files);
              }}
            >
              <span className="flex size-10 items-center justify-center rounded-lg bg-info-soft text-info-ink">
                <UploadCloud className="size-5" aria-hidden />
              </span>
              <p className="text-sm font-medium">Kéo thả tệp PDF vào đây hoặc chọn tệp</p>
              <p className="text-xs text-muted-foreground">
                Hỗ trợ nhiều tệp · dung lượng đề nghị dưới 50 MB mỗi tệp
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                <Button variant="default" size="sm" onClick={() => inputRef.current?.click()}>
                  <Plus data-icon="inline-start" />
                  Chọn tệp PDF
                </Button>
                <Button variant="outline" size="sm" onClick={addSamples}>
                  Nạp HSMT mẫu để demo
                </Button>
              </div>
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf,.pdf"
                multiple
                className="sr-only"
                aria-label="Chọn tệp hồ sơ mời thầu"
                onChange={(event) => handleFiles(event.target.files)}
              />
            </div>

            {rejected.length > 0 && (
              <Alert variant="destructive">
                <AlertDescription className="text-[12.5px] leading-relaxed">
                  <span className="font-medium">Không đọc được {rejected.length} tệp:</span>{" "}
                  {rejected.join("; ")}. Chỉ nhận tệp PDF có nội dung.
                </AlertDescription>
              </Alert>
            )}

            {rows.length > 0 && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <SectionLabel>Đã chọn ({rows.length})</SectionLabel>
                  <Button variant="ghost" size="sm" onClick={() => setRows([])}>
                    Xóa danh sách
                  </Button>
                </div>
                <ul className="flex flex-col gap-1.5">
                  {rows.map((row) => (
                    <li
                      key={row.key}
                      className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-info-soft text-info-ink">
                        <FileText className="size-4" aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium">{row.fileName}</p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {fmtFileSize(row.fileSize)} · ~{row.totalPages} trang
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Xóa ${row.fileName}`}
                        onClick={() => removeRow(row.key)}
                      >
                        <Trash2 />
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {state.settings.autoAnalyzeOnUpload && (
              <p className="text-[12px] leading-relaxed text-muted-foreground">
                Cài đặt hiện bật “Tự động phân tích sau khi tải lên” – bước xác nhận sẽ được bỏ
                qua nếu thông tin gợi ý hợp lệ.
              </p>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-4">
            {rows.map((row, index) => (
              <div
                key={row.key}
                className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="font-mono text-[11px] text-muted-foreground">
                      HSMT {index + 1}/{rows.length}
                    </span>
                    <span className="truncate font-mono text-[11.5px] text-muted-foreground">
                      · {row.fileName}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeRow(row.key)}
                    aria-label={`Bỏ tệp ${row.fileName}`}
                  >
                    <Trash2 data-icon="inline-start" />
                    Bỏ
                  </Button>
                </div>

                <FieldGroup className="gap-4">
                  <Field>
                    <FieldLabel htmlFor={`${row.key}-name`}>
                      Tên gói thầu <span className="text-danger">*</span>
                    </FieldLabel>
                    <Input
                      id={`${row.key}-name`}
                      value={row.name}
                      onChange={(event) => updateRow(row.key, "name", event.target.value)}
                    />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field>
                      <FieldLabel htmlFor={`${row.key}-investor`}>
                        Chủ đầu tư / Bên mời thầu <span className="text-danger">*</span>
                      </FieldLabel>
                      <Input
                        id={`${row.key}-investor`}
                        value={row.investor}
                        onChange={(event) => updateRow(row.key, "investor", event.target.value)}
                        placeholder="VD: Ban Quản lý dự án Đầu tư xây dựng huyện…"
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor={`${row.key}-sector`}>Lĩnh vực</FieldLabel>
                      <Select
                        items={SECTOR_OPTIONS}
                        value={row.sector}
                        onValueChange={(next) => updateRow(row.key, "sector", (next ?? "Dân dụng") as Sector)}
                      >
                        <SelectTrigger id={`${row.key}-sector`} className="w-full">
                          <SelectValue placeholder="Chọn lĩnh vực" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {SECTOR_OPTIONS.map((o) => (
                              <SelectItem key={o.value} value={o.value}>
                                {o.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <Field>
                      <FieldLabel htmlFor={`${row.key}-value`}>
                        Giá trị (tỷ đồng) <span className="text-danger">*</span>
                      </FieldLabel>
                      <Input
                        id={`${row.key}-value`}
                        type="number"
                        min={0}
                        step="0.1"
                        inputMode="decimal"
                        value={row.valueTy}
                        onChange={(event) => updateRow(row.key, "valueTy", event.target.value)}
                        placeholder="VD: 64,5"
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor={`${row.key}-deadline`}>
                        Hạn nộp hồ sơ <span className="text-danger">*</span>
                      </FieldLabel>
                      <Input
                        id={`${row.key}-deadline`}
                        type="datetime-local"
                        value={row.deadlineLocal}
                        onChange={(event) => updateRow(row.key, "deadlineLocal", event.target.value)}
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor={`${row.key}-duration`}>Thời gian thực hiện</FieldLabel>
                      <Input
                        id={`${row.key}-duration`}
                        value={row.contractDuration}
                        onChange={(event) => updateRow(row.key, "contractDuration", event.target.value)}
                      />
                    </Field>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
                    <Field>
                      <FieldLabel htmlFor={`${row.key}-location`}>
                        Địa điểm thực hiện <span className="text-danger">*</span>
                      </FieldLabel>
                      <Input
                        id={`${row.key}-location`}
                        value={row.location}
                        onChange={(event) => updateRow(row.key, "location", event.target.value)}
                        placeholder="Xã/phường, huyện, tỉnh"
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor={`${row.key}-province`}>Tỉnh / thành</FieldLabel>
                      <Input
                        id={`${row.key}-province`}
                        value={row.province}
                        onChange={(event) => updateRow(row.key, "province", event.target.value)}
                      />
                      <FieldDescription>Mặc định theo cài đặt doanh nghiệp.</FieldDescription>
                    </Field>
                  </div>
                </FieldGroup>
              </div>
            ))}

            <Alert className="border-primary/20 bg-info-soft/70">
              <AlertDescription className="text-[12.5px] leading-relaxed text-info-ink">
                Gói thầu mới sẽ được phân tích theo bộ điều kiện trích xuất mẫu của BidPilot
                (chứng chỉ năng lực, hợp đồng tương tự, nhân sự, tài chính, bảo đảm dự thầu) và
                đối chiếu với hồ sơ năng lực hiện tại của doanh nghiệp.
              </AlertDescription>
            </Alert>
          </div>
        )}

        {error && (
          <p role="alert" className="text-[13px] font-medium text-danger">
            {error}
          </p>
        )}

        <DialogFooter className="gap-2 sm:justify-between">
          {step === 1 ? (
            <>
              <Button variant="outline" onClick={onClose}>
                Hủy
              </Button>
              <Button
                disabled={rows.length === 0}
                onClick={() => {
                  const needsInfo = rows.filter(
                    (r) => !r.name.trim() || !r.investor.trim() || !r.valueTy || !r.location.trim(),
                  );
                  if (state.settings.autoAnalyzeOnUpload && needsInfo.length === 0) {
                    submit();
                  } else {
                    setStep(2);
                  }
                }}
              >
                Tiếp tục: xác nhận thông tin
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => setStep(1)}>
                <ChevronLeft data-icon="inline-start" />
                Quay lại
              </Button>
              <Button onClick={submit} disabled={submitting} className={cn(submitting && "opacity-70")}>
                Phân tích bằng AI ({rows.length} gói)
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
