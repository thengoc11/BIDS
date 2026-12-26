"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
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
import { useBidPilot } from "@/lib/store";
import { buildNewTender } from "@/lib/create-tender";
import { METHOD_OPTIONS, SECTOR_OPTIONS } from "@/lib/options";
import {
  DEMO_NOW_ISO,
  addDays,
  fromVietnamLocalInput,
  toVietnamLocalInput,
} from "@/lib/format";
import type { Sector } from "@/lib/types";

interface FormState {
  code: string;
  name: string;
  investor: string;
  sector: Sector;
  field: string;
  valueTy: string;
  location: string;
  province: string;
  deadlineLocal: string;
  contractDuration: string;
  selectionMethod: string;
}

function initialForm(defaultProvince: string): FormState {
  return {
    code: `IB2601-0${Math.floor(700 + Math.random() * 90)}`,
    name: "",
    investor: "",
    sector: "Dân dụng",
    field: "",
    valueTy: "",
    location: "",
    province: defaultProvince,
    deadlineLocal: toVietnamLocalInput(addDays(DEMO_NOW_ISO, 35)),
    contractDuration: "360 ngày",
    selectionMethod: "Đấu thầu rộng rãi trong nước",
  };
}

export function ManualTenderDialog({ onClose }: { onClose: () => void }) {
  const { state, addTender } = useBidPilot();
  // Mounted only while open, so the form starts from a fresh default each time.
  const [form, setForm] = useState<FormState>(() => initialForm(state.settings.defaultProvince));
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const submit = () => {
    if (busyRef.current) return;
    if (!form.name.trim()) return setError("Vui lòng nhập tên gói thầu.");
    if (!form.investor.trim()) return setError("Vui lòng nhập chủ đầu tư / bên mời thầu.");
    const value = Number(form.valueTy);
    if (!Number.isFinite(value) || value <= 0) return setError("Giá trị gói thầu phải lớn hơn 0.");
    if (!form.location.trim()) return setError("Vui lòng nhập địa điểm thực hiện.");
    if (!form.deadlineLocal) return setError("Vui lòng chọn hạn nộp hồ sơ.");
    if (state.tenders.some((t) => t.code.toLowerCase() === form.code.trim().toLowerCase())) {
      return setError("Mã gói thầu này đã tồn tại trong danh mục.");
    }
    busyRef.current = true;
    const id = `t-manual-${Date.now().toString(36)}`;
    const tender = buildNewTender({
      id,
      code: form.code.trim(),
      name: form.name.trim(),
      investor: form.investor.trim(),
      sector: form.sector,
      field: form.field.trim() || form.sector,
      value: Math.round(value * 1_000_000_000),
      location: form.location.trim(),
      province: form.province.trim() || state.settings.defaultProvince,
      deadline: fromVietnamLocalInput(form.deadlineLocal),
      contractDuration: form.contractDuration.trim() || "360 ngày",
      selectionMethod: form.selectionMethod,
      fileName: "HSMT_nhap-thu-cong.pdf",
      fileSize: 0,
      totalPages: 72,
      source: "manual",
    });
    addTender(tender);
    onClose();
  };

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="max-h-[92svh] max-w-2xl sm:max-w-2xl gap-4 overflow-y-auto">
        <DialogHeader>
          <SectionLabel>Nhập thủ công</SectionLabel>
          <DialogTitle className="text-lg">Thêm gói thầu vào danh mục</DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            Dùng khi chưa có tệp HSMT hoặc chỉ muốn theo dõi gói thầu. Sau khi lưu, gói ở trạng
            thái “Chờ xử lý” và có thể chạy phân tích AI từ danh mục.
          </DialogDescription>
        </DialogHeader>

        <FieldGroup className="gap-4">
          <div className="grid gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
            <Field>
              <FieldLabel htmlFor="manual-code">Mã gói thầu</FieldLabel>
              <Input
                id="manual-code"
                value={form.code}
                onChange={(event) => set("code", event.target.value)}
                className="font-mono"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="manual-name">
                Tên gói thầu <span className="text-danger">*</span>
              </FieldLabel>
              <Input
                id="manual-name"
                value={form.name}
                onChange={(event) => set("name", event.target.value)}
                placeholder="VD: Gói thầu số 01: Xây dựng nhà văn hóa xã…"
              />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="manual-investor">
              Chủ đầu tư / Bên mời thầu <span className="text-danger">*</span>
            </FieldLabel>
            <Input
              id="manual-investor"
              value={form.investor}
              onChange={(event) => set("investor", event.target.value)}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="manual-sector">Lĩnh vực</FieldLabel>
              <Select
                items={SECTOR_OPTIONS}
                value={form.sector}
                onValueChange={(next) => set("sector", (next ?? "Dân dụng") as Sector)}
              >
                <SelectTrigger id="manual-sector" className="w-full">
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
            <Field>
              <FieldLabel htmlFor="manual-field">Lĩnh vực chi tiết</FieldLabel>
              <Input
                id="manual-field"
                value={form.field}
                onChange={(event) => set("field", event.target.value)}
                placeholder="VD: Giáo dục, Y tế…"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="manual-value">
                Giá trị (tỷ đồng) <span className="text-danger">*</span>
              </FieldLabel>
              <Input
                id="manual-value"
                type="number"
                min={0}
                step="0.1"
                inputMode="decimal"
                value={form.valueTy}
                onChange={(event) => set("valueTy", event.target.value)}
                placeholder="VD: 45,5"
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="manual-location">
                Địa điểm thực hiện <span className="text-danger">*</span>
              </FieldLabel>
              <Input
                id="manual-location"
                value={form.location}
                onChange={(event) => set("location", event.target.value)}
                placeholder="Xã/phường, huyện, tỉnh"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="manual-province">Tỉnh / thành</FieldLabel>
              <Input
                id="manual-province"
                value={form.province}
                onChange={(event) => set("province", event.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="manual-deadline">
                Hạn nộp hồ sơ <span className="text-danger">*</span>
              </FieldLabel>
              <Input
                id="manual-deadline"
                type="datetime-local"
                value={form.deadlineLocal}
                onChange={(event) => set("deadlineLocal", event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="manual-duration">Thời gian thực hiện</FieldLabel>
              <Input
                id="manual-duration"
                value={form.contractDuration}
                onChange={(event) => set("contractDuration", event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="manual-method">Hình thức lựa chọn</FieldLabel>
              <Select
                items={METHOD_OPTIONS}
                value={form.selectionMethod}
                onValueChange={(next) => set("selectionMethod", next ?? "Đấu thầu rộng rãi trong nước")}
              >
                <SelectTrigger id="manual-method" className="w-full">
                  <SelectValue placeholder="Chọn hình thức" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {METHOD_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </div>
        </FieldGroup>

        {error && (
          <p role="alert" className="text-[13px] font-medium text-danger">
            {error}
          </p>
        )}

        <DialogFooter className="gap-2 sm:justify-end">
          <Button variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button onClick={submit}>Thêm vào danh mục</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
