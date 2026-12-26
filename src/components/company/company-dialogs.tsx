"use client";

/*
 * These dialogs stay mounted while closed, so each one re-seeds its form from the
 * record being edited whenever `open` flips to true. Resetting synchronous state on
 * open is the intended behaviour here (no external system to synchronise with).
 */
/* eslint-disable react-hooks/set-state-in-effect -- reset controlled form when dialog opens */

import { useEffect, useState } from "react";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  CERT_TYPE_OPTIONS,
  PROJECT_STATUS_OPTIONS,
  RANK_OPTIONS,
  ROLE_OPTIONS,
  SECTOR_OPTIONS,
} from "@/lib/options";
import { useBidPilot } from "@/lib/store";
import type {
  Certificate,
  CertType,
  Company,
  FinancialYear,
  Partner,
  Personnel,
  Project,
  ProjectRole,
  Sector,
} from "@/lib/types";
import {
  PersonnelFields,
  formValueToPersonnel,
  personnelToFormValue,
  validatePersonnelValue,
  type PersonnelFormValue,
} from "./personnel-form";

function ErrorText({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="text-[13px] font-medium text-danger">
      {error}
    </p>
  );
}

function toTy(value: number): string {
  return value ? String(Math.round((value / 1_000_000_000) * 100) / 100) : "";
}

/* ------------------------------ Company info ------------------------------ */

interface CompanyForm {
  name: string;
  shortName: string;
  taxCode: string;
  field: string;
  region: string;
  foundedYear: string;
  employees: string;
  charterCapitalTy: string;
  representative: string;
  description: string;
  creditBank: string;
  creditLimitTy: string;
  creditNote: string;
}

export function CompanyInfoDialog({
  open,
  onOpenChange,
  company,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  company: Company;
}) {
  const { updateCompany } = useBidPilot();
  const [form, setForm] = useState<CompanyForm | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm({
        name: company.name,
        shortName: company.shortName,
        taxCode: company.taxCode,
        field: company.field,
        region: company.region,
        foundedYear: String(company.foundedYear),
        employees: String(company.employees),
        charterCapitalTy: toTy(company.charterCapital),
        representative: company.representative,
        description: company.description,
        creditBank: company.credit.bank,
        creditLimitTy: toTy(company.credit.limit),
        creditNote: company.credit.note,
      });
      setError(null);
    }
  }, [open, company]);

  if (!form) return null;
  const set = <K extends keyof CompanyForm>(key: K, value: CompanyForm[K]) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

  const submit = () => {
    if (!form.name.trim()) return setError("Vui lòng nhập tên doanh nghiệp.");
    if (!form.taxCode.trim()) return setError("Vui lòng nhập mã số doanh nghiệp.");
    const founded = Number(form.foundedYear);
    if (!Number.isFinite(founded) || founded < 1950 || founded > 2030) {
      return setError("Năm thành lập chưa hợp lệ.");
    }
    updateCompany(
      {
        name: form.name.trim(),
        shortName: form.shortName.trim() || form.name.trim(),
        taxCode: form.taxCode.trim(),
        field: form.field.trim(),
        region: form.region.trim(),
        foundedYear: founded,
        employees: Math.max(0, Math.round(Number(form.employees) || 0)),
        charterCapital: Math.round((Number(form.charterCapitalTy) || 0) * 1_000_000_000),
        representative: form.representative.trim(),
        description: form.description.trim(),
        credit: {
          bank: form.creditBank.trim(),
          limit: Math.round((Number(form.creditLimitTy) || 0) * 1_000_000_000),
          note: form.creditNote.trim(),
        },
      },
      "Cập nhật thông tin doanh nghiệp",
    );
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] max-w-2xl sm:max-w-2xl gap-4 overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Chỉnh sửa thông tin doanh nghiệp</DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            Thông tin này được dùng làm dữ liệu đối chiếu khi đánh giá năng lực tài chính và tư
            cách hợp lệ.
          </DialogDescription>
        </DialogHeader>

        <FieldGroup className="gap-4">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
            <Field>
              <FieldLabel htmlFor="ci-name">
                Tên doanh nghiệp <span className="text-danger">*</span>
              </FieldLabel>
              <Input id="ci-name" value={form.name} onChange={(e) => set("name", e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="ci-tax">
                Mã số doanh nghiệp <span className="text-danger">*</span>
              </FieldLabel>
              <Input
                id="ci-tax"
                value={form.taxCode}
                onChange={(e) => set("taxCode", e.target.value)}
                className="font-mono"
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="ci-field">Lĩnh vực hoạt động</FieldLabel>
              <Input id="ci-field" value={form.field} onChange={(e) => set("field", e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="ci-region">Địa bàn hoạt động</FieldLabel>
              <Input
                id="ci-region"
                value={form.region}
                onChange={(e) => set("region", e.target.value)}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="ci-founded">Năm thành lập</FieldLabel>
              <Input
                id="ci-founded"
                type="number"
                value={form.foundedYear}
                onChange={(e) => set("foundedYear", e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="ci-employees">Số lao động</FieldLabel>
              <Input
                id="ci-employees"
                type="number"
                min={0}
                value={form.employees}
                onChange={(e) => set("employees", e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="ci-capital">Vốn điều lệ (tỷ đồng)</FieldLabel>
              <Input
                id="ci-capital"
                type="number"
                min={0}
                step="0.1"
                value={form.charterCapitalTy}
                onChange={(e) => set("charterCapitalTy", e.target.value)}
              />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="ci-representative">Người đại diện theo pháp luật</FieldLabel>
            <Input
              id="ci-representative"
              value={form.representative}
              onChange={(e) => set("representative", e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="ci-description">Mô tả năng lực</FieldLabel>
            <Textarea
              id="ci-description"
              rows={3}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_150px]">
            <Field>
              <FieldLabel htmlFor="ci-bank">Ngân hàng bảo lãnh</FieldLabel>
              <Input
                id="ci-bank"
                value={form.creditBank}
                onChange={(e) => set("creditBank", e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="ci-limit">Hạn mức (tỷ đồng)</FieldLabel>
              <Input
                id="ci-limit"
                type="number"
                min={0}
                step="0.1"
                value={form.creditLimitTy}
                onChange={(e) => set("creditLimitTy", e.target.value)}
              />
            </Field>
          </div>
        </FieldGroup>

        <ErrorText error={error} />

        <DialogFooter className="gap-2 sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button onClick={submit}>Lưu thông tin</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------ Project ------------------------------ */

interface ProjectForm {
  name: string;
  client: string;
  location: string;
  sector: Sector;
  valueTy: string;
  startYear: string;
  endYear: string;
  role: ProjectRole;
  grade: string;
  status: Project["status"];
  documents: string;
  verified: boolean;
  note: string;
}

export function ProjectDialog({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: Project | null;
}) {
  const { addProject, updateProject } = useBidPilot();
  const [form, setForm] = useState<ProjectForm | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm({
        name: initial?.name ?? "",
        client: initial?.client ?? "",
        location: initial?.location ?? "",
        sector: initial?.sector ?? "Dân dụng",
        valueTy: initial ? toTy(initial.value) : "",
        startYear: initial ? String(initial.startYear) : "2024",
        endYear: initial?.endYear ? String(initial.endYear) : "",
        role: initial?.role ?? "Tổng thầu",
        grade: initial?.grade ?? "",
        status: initial?.status ?? "Hoàn thành",
        documents: initial?.documents.join(", ") ?? "",
        verified: initial?.verified ?? true,
        note: initial?.note ?? "",
      });
      setError(null);
    }
  }, [open, initial]);

  if (!form) return null;
  const set = <K extends keyof ProjectForm>(key: K, value: ProjectForm[K]) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

  const submit = () => {
    if (!form.name.trim()) return setError("Vui lòng nhập tên dự án / hợp đồng.");
    const value = Number(form.valueTy);
    if (!Number.isFinite(value) || value <= 0) return setError("Giá trị hợp đồng phải lớn hơn 0.");
    const startYear = Number(form.startYear);
    if (!Number.isFinite(startYear) || startYear < 1990 || startYear > 2030) {
      return setError("Năm bắt đầu chưa hợp lệ.");
    }
    let endYear: number | undefined;
    if (form.endYear.trim()) {
      endYear = Number(form.endYear);
      if (!Number.isFinite(endYear) || endYear < startYear) {
        return setError("Năm hoàn thành phải sau hoặc bằng năm bắt đầu.");
      }
    }
    const project: Project = {
      id: initial?.id ?? `p-${Math.random().toString(36).slice(2, 8)}`,
      name: form.name.trim(),
      client: form.client.trim(),
      location: form.location.trim(),
      value: Math.round(value * 1_000_000_000),
      startYear,
      endYear,
      role: form.role,
      sector: form.sector,
      grade: form.grade.trim() || undefined,
      status: form.status,
      documents: form.documents
        .split(",")
        .map((d) => d.trim())
        .filter(Boolean),
      verified: form.verified,
      note: form.note.trim() || undefined,
    };
    if (initial) updateProject(project);
    else addProject(project);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] max-w-2xl sm:max-w-2xl gap-4 overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? "Chỉnh sửa dự án / hợp đồng" : "Thêm dự án / hợp đồng"}</DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            Dự án là bằng chứng cho điều kiện “hợp đồng tương tự”. Giá trị, năm thực hiện và lĩnh
            vực được dùng để đối chiếu ngưỡng trong HSMT.
          </DialogDescription>
        </DialogHeader>

        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor="pr-name">
              Tên dự án / hợp đồng <span className="text-danger">*</span>
            </FieldLabel>
            <Input id="pr-name" value={form.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="pr-client">Chủ đầu tư</FieldLabel>
              <Input
                id="pr-client"
                value={form.client}
                onChange={(e) => set("client", e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="pr-location">Địa điểm</FieldLabel>
              <Input
                id="pr-location"
                value={form.location}
                onChange={(e) => set("location", e.target.value)}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="pr-sector">Lĩnh vực</FieldLabel>
              <Select
                items={SECTOR_OPTIONS}
                value={form.sector}
                onValueChange={(v) => set("sector", (v ?? "Dân dụng") as Sector)}
              >
                <SelectTrigger id="pr-sector" className="w-full">
                  <SelectValue placeholder="Lĩnh vực" />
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
              <FieldLabel htmlFor="pr-value">
                Giá trị (tỷ đồng) <span className="text-danger">*</span>
              </FieldLabel>
              <Input
                id="pr-value"
                type="number"
                min={0}
                step="0.1"
                value={form.valueTy}
                onChange={(e) => set("valueTy", e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="pr-grade">Cấp công trình</FieldLabel>
              <Input
                id="pr-grade"
                value={form.grade}
                onChange={(e) => set("grade", e.target.value)}
                placeholder="VD: Cấp II"
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <Field>
              <FieldLabel htmlFor="pr-start">Năm bắt đầu</FieldLabel>
              <Input
                id="pr-start"
                type="number"
                value={form.startYear}
                onChange={(e) => set("startYear", e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="pr-end">Năm hoàn thành</FieldLabel>
              <Input
                id="pr-end"
                type="number"
                value={form.endYear}
                onChange={(e) => set("endYear", e.target.value)}
                placeholder="Đang thực hiện"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="pr-role">Vai trò</FieldLabel>
              <Select
                items={ROLE_OPTIONS}
                value={form.role}
                onValueChange={(v) => set("role", (v ?? "Tổng thầu") as ProjectRole)}
              >
                <SelectTrigger id="pr-role" className="w-full">
                  <SelectValue placeholder="Vai trò" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {ROLE_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="pr-status">Trạng thái</FieldLabel>
              <Select
                items={PROJECT_STATUS_OPTIONS}
                value={form.status}
                onValueChange={(v) => set("status", (v ?? "Hoàn thành") as Project["status"])}
              >
                <SelectTrigger id="pr-status" className="w-full">
                  <SelectValue placeholder="Trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {PROJECT_STATUS_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="pr-docs">Tài liệu chứng minh</FieldLabel>
            <Input
              id="pr-docs"
              value={form.documents}
              onChange={(e) => set("documents", e.target.value)}
              placeholder="VD: Hợp đồng 145/2022/HĐ-HT, Biên bản nghiệm thu 12/NT-2024"
            />
            <FieldDescription>Phân tách nhiều tài liệu bằng dấu phẩy.</FieldDescription>
          </Field>
          <Field orientation="horizontal">
            <Switch
              id="pr-verified"
              checked={form.verified}
              onCheckedChange={(checked) => set("verified", checked)}
            />
            <FieldLabel htmlFor="pr-verified">Tài liệu đã được xác minh</FieldLabel>
          </Field>
        </FieldGroup>

        <ErrorText error={error} />

        <DialogFooter className="gap-2 sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button onClick={submit}>{initial ? "Lưu thay đổi" : "Thêm dự án"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------ Certificate ------------------------------ */

interface CertForm {
  name: string;
  type: CertType;
  rank: string;
  number: string;
  issuer: string;
  issuedDate: string;
  expiryDate: string;
  verified: boolean;
  note: string;
}

export function CertificateDialog({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: Certificate | null;
}) {
  const { addCertificate, updateCertificate } = useBidPilot();
  const [form, setForm] = useState<CertForm | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm({
        name: initial?.name ?? "",
        type: initial?.type ?? "dan_dung",
        rank: initial?.rank ? String(initial.rank) : "none",
        number: initial?.number ?? "",
        issuer: initial?.issuer ?? "",
        issuedDate: initial?.issuedDate ?? "",
        expiryDate: initial?.expiryDate ?? "",
        verified: initial?.verified ?? true,
        note: initial?.note ?? "",
      });
      setError(null);
    }
  }, [open, initial]);

  if (!form) return null;
  const set = <K extends keyof CertForm>(key: K, value: CertForm[K]) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

  const isIso = form.type === "iso_9001";

  const submit = () => {
    if (!form.name.trim()) return setError("Vui lòng nhập tên chứng chỉ.");
    if (!form.number.trim()) return setError("Vui lòng nhập số hiệu chứng chỉ.");
    if (!form.issuedDate) return setError("Vui lòng chọn ngày cấp.");
    if (!form.expiryDate) return setError("Vui lòng chọn ngày hết hạn.");
    if (form.expiryDate <= form.issuedDate) {
      return setError("Ngày hết hạn phải sau ngày cấp.");
    }
    const certificate: Certificate = {
      id: initial?.id ?? `c-${Math.random().toString(36).slice(2, 8)}`,
      name: form.name.trim(),
      type: form.type,
      rank: isIso || form.rank === "none" ? undefined : Number(form.rank),
      number: form.number.trim(),
      issuer: form.issuer.trim(),
      issuedDate: form.issuedDate,
      expiryDate: form.expiryDate,
      verified: form.verified,
      file: initial?.file,
      note: form.note.trim() || undefined,
    };
    if (initial) updateCertificate(certificate);
    else addCertificate(certificate);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] max-w-2xl sm:max-w-2xl gap-4 overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {initial ? "Chỉnh sửa chứng chỉ" : "Thêm chứng chỉ / giấy phép"}
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            Ngày hết hạn được so sánh với hạn đóng thầu của từng gói để xác định chứng chỉ còn
            hiệu lực hay không.
          </DialogDescription>
        </DialogHeader>

        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor="ce-name">
              Tên chứng chỉ <span className="text-danger">*</span>
            </FieldLabel>
            <Input id="ce-name" value={form.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_150px]">
            <Field>
              <FieldLabel htmlFor="ce-type">Loại chứng chỉ</FieldLabel>
              <Select
                items={CERT_TYPE_OPTIONS}
                value={form.type}
                onValueChange={(v) => set("type", (v ?? "dan_dung") as CertType)}
              >
                <SelectTrigger id="ce-type" className="w-full">
                  <SelectValue placeholder="Loại chứng chỉ" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {CERT_TYPE_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="ce-rank">Hạng năng lực</FieldLabel>
              <Select
                items={RANK_OPTIONS}
                value={isIso ? "none" : form.rank}
                onValueChange={(v) => set("rank", v ?? "none")}
              >
                <SelectTrigger id="ce-rank" className="w-full" disabled={isIso}>
                  <SelectValue placeholder="Hạng" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {RANK_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="ce-number">
                Số hiệu <span className="text-danger">*</span>
              </FieldLabel>
              <Input
                id="ce-number"
                value={form.number}
                onChange={(e) => set("number", e.target.value)}
                className="font-mono"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="ce-issuer">Cơ quan cấp</FieldLabel>
              <Input
                id="ce-issuer"
                value={form.issuer}
                onChange={(e) => set("issuer", e.target.value)}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="ce-issued">
                Ngày cấp <span className="text-danger">*</span>
              </FieldLabel>
              <Input
                id="ce-issued"
                type="date"
                value={form.issuedDate}
                onChange={(e) => set("issuedDate", e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="ce-expiry">
                Ngày hết hạn <span className="text-danger">*</span>
              </FieldLabel>
              <Input
                id="ce-expiry"
                type="date"
                value={form.expiryDate}
                onChange={(e) => set("expiryDate", e.target.value)}
              />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="ce-note">Ghi chú</FieldLabel>
            <Input id="ce-note" value={form.note} onChange={(e) => set("note", e.target.value)} />
          </Field>
          <Field orientation="horizontal">
            <Switch
              id="ce-verified"
              checked={form.verified}
              onCheckedChange={(checked) => set("verified", checked)}
            />
            <FieldLabel htmlFor="ce-verified">Đã xác minh bản gốc</FieldLabel>
          </Field>
        </FieldGroup>

        <ErrorText error={error} />

        <DialogFooter className="gap-2 sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button onClick={submit}>{initial ? "Lưu thay đổi" : "Thêm chứng chỉ"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------ Personnel edit ------------------------------ */

export function PersonnelEditDialog({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: Personnel | null;
}) {
  const { addPersonnel, updatePersonnel } = useBidPilot();
  const [value, setValue] = useState<PersonnelFormValue | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setValue(initial ? personnelToFormValue(initial) : emptyPersonnel());
      setError(null);
    }
  }, [open, initial]);

  if (!value) return null;

  const submit = () => {
    const validation = validatePersonnelValue(value);
    if (validation) return setError(validation);
    const person = formValueToPersonnel(value, initial ?? undefined);
    if (initial) updatePersonnel(person);
    else addPersonnel(person);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] max-w-2xl sm:max-w-2xl gap-4 overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? "Chỉnh sửa nhân sự chủ chốt" : "Thêm nhân sự chủ chốt"}</DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            Vai trò và số năm kinh nghiệm được đối chiếu với yêu cầu nhân sự trong HSMT. Bật
            chứng chỉ hành nghề để AI có bằng chứng kết luận Đạt.
          </DialogDescription>
        </DialogHeader>
        <PersonnelFields value={value} onChange={setValue} idPrefix="edit-personnel" />
        <ErrorText error={error} />
        <DialogFooter className="gap-2 sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button onClick={submit}>{initial ? "Lưu thay đổi" : "Thêm nhân sự"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function emptyPersonnel(): PersonnelFormValue {
  return {
    name: "",
    role: "",
    yearsExperience: "8",
    hasCert: false,
    certType: "chi_huy_truong_dan_dung",
    certName: "",
    certNumber: "",
    certExpiry: "",
  };
}

/* ------------------------------ Partner ------------------------------ */

interface PartnerForm {
  name: string;
  field: string;
  region: string;
  relationship: string;
  contact: string;
  note: string;
}

export function PartnerDialog({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: Partner | null;
}) {
  const { addPartner, updatePartner } = useBidPilot();
  const [form, setForm] = useState<PartnerForm | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm({
        name: initial?.name ?? "",
        field: initial?.field ?? "",
        region: initial?.region ?? "",
        relationship: initial?.relationship ?? "Đối tác tiềm năng",
        contact: initial?.contact ?? "",
        note: initial?.note ?? "",
      });
      setError(null);
    }
  }, [open, initial]);

  if (!form) return null;
  const set = <K extends keyof PartnerForm>(key: K, value: PartnerForm[K]) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

  const submit = () => {
    if (!form.name.trim()) return setError("Vui lòng nhập tên đối tác.");
    const partner: Partner = {
      id: initial?.id ?? `pt-${Math.random().toString(36).slice(2, 8)}`,
      name: form.name.trim(),
      field: form.field.trim(),
      region: form.region.trim(),
      relationship: form.relationship.trim(),
      contact: form.contact.trim(),
      note: form.note.trim(),
      projects: initial?.projects ?? [],
      certificates: initial?.certificates ?? [],
      personnel: initial?.personnel ?? [],
    };
    if (initial) updatePartner(partner);
    else addPartner(partner);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] max-w-xl sm:max-w-xl gap-4 overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? "Chỉnh sửa đối tác" : "Thêm đối tác liên danh"}</DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            Đối tác xuất hiện trong đề xuất liên danh. Năng lực của đối tác (dự án, chứng chỉ,
            nhân sự) được dùng để mô phỏng phương án liên danh.
          </DialogDescription>
        </DialogHeader>
        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor="pa-name">
              Tên đối tác <span className="text-danger">*</span>
            </FieldLabel>
            <Input id="pa-name" value={form.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="pa-field">Lĩnh vực năng lực</FieldLabel>
              <Input
                id="pa-field"
                value={form.field}
                onChange={(e) => set("field", e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="pa-region">Địa bàn</FieldLabel>
              <Input
                id="pa-region"
                value={form.region}
                onChange={(e) => set("region", e.target.value)}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="pa-relationship">Quan hệ hợp tác</FieldLabel>
              <Input
                id="pa-relationship"
                value={form.relationship}
                onChange={(e) => set("relationship", e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="pa-contact">Đầu mối liên hệ</FieldLabel>
              <Input
                id="pa-contact"
                value={form.contact}
                onChange={(e) => set("contact", e.target.value)}
              />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="pa-note">Ghi chú năng lực</FieldLabel>
            <Textarea
              id="pa-note"
              rows={3}
              value={form.note}
              onChange={(e) => set("note", e.target.value)}
            />
          </Field>
        </FieldGroup>
        <ErrorText error={error} />
        <DialogFooter className="gap-2 sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button onClick={submit}>{initial ? "Lưu thay đổi" : "Thêm đối tác"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------ Financial year ------------------------------ */

interface FinanceForm {
  year: string;
  revenueTy: string;
  profitTy: string;
  assetsTy: string;
  equityTy: string;
  quickRatio: string;
}

export function FinancialDialog({
  open,
  onOpenChange,
  initial,
  existingYears,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: FinancialYear | null;
  existingYears: number[];
}) {
  const { addFinancialYear, updateFinancialYear } = useBidPilot();
  const [form, setForm] = useState<FinanceForm | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm({
        year: initial ? String(initial.year) : String(Math.max(new Date().getFullYear(), ...existingYears) + 1),
        revenueTy: initial ? toTy(initial.revenue) : "",
        profitTy: initial ? toTy(initial.profit) : "",
        assetsTy: initial ? toTy(initial.totalAssets) : "",
        equityTy: initial ? toTy(initial.equity) : "",
        quickRatio: initial ? String(initial.quickRatio) : "",
      });
      setError(null);
    }
  }, [open, initial, existingYears]);

  if (!form) return null;
  const set = <K extends keyof FinanceForm>(key: K, value: FinanceForm[K]) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

  const submit = () => {
    const year = Number(form.year);
    if (!Number.isFinite(year) || year < 2000 || year > 2100) return setError("Năm tài chính chưa hợp lệ.");
    const revenue = Number(form.revenueTy);
    if (!Number.isFinite(revenue) || revenue <= 0) return setError("Doanh thu thuần phải lớn hơn 0.");
    if (!initial && existingYears.includes(year)) {
      return setError("Đã có số liệu cho năm này – hãy chọn năm khác.");
    }
    const row: FinancialYear = {
      year,
      revenue: Math.round(revenue * 1_000_000_000),
      profit: Math.round((Number(form.profitTy) || 0) * 1_000_000_000),
      totalAssets: Math.round((Number(form.assetsTy) || 0) * 1_000_000_000),
      equity: Math.round((Number(form.equityTy) || 0) * 1_000_000_000),
      quickRatio: Number(form.quickRatio) || 0,
    };
    if (initial) updateFinancialYear(row);
    else addFinancialYear(row);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] max-w-lg sm:max-w-lg gap-4 overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {initial ? `Số liệu tài chính năm ${initial.year}` : "Bổ sung số liệu tài chính"}
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            Doanh thu thuần được đối chiếu với ngưỡng tài chính trong HSMT; hệ số thanh toán
            nhanh dùng để đánh giá khả năng thực hiện hợp đồng.
          </DialogDescription>
        </DialogHeader>
        <FieldGroup className="gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="fi-year">Năm</FieldLabel>
              <Input
                id="fi-year"
                type="number"
                value={form.year}
                disabled={Boolean(initial)}
                onChange={(e) => set("year", e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="fi-revenue">
                Doanh thu thuần (tỷ đồng) <span className="text-danger">*</span>
              </FieldLabel>
              <Input
                id="fi-revenue"
                type="number"
                min={0}
                step="0.1"
                value={form.revenueTy}
                onChange={(e) => set("revenueTy", e.target.value)}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="fi-profit">Lợi nhuận (tỷ)</FieldLabel>
              <Input
                id="fi-profit"
                type="number"
                step="0.1"
                value={form.profitTy}
                onChange={(e) => set("profitTy", e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="fi-assets">Tổng tài sản (tỷ)</FieldLabel>
              <Input
                id="fi-assets"
                type="number"
                step="0.1"
                value={form.assetsTy}
                onChange={(e) => set("assetsTy", e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="fi-equity">Vốn chủ sở hữu (tỷ)</FieldLabel>
              <Input
                id="fi-equity"
                type="number"
                step="0.1"
                value={form.equityTy}
                onChange={(e) => set("equityTy", e.target.value)}
              />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="fi-ratio">Hệ số khả năng thanh toán nhanh</FieldLabel>
            <Input
              id="fi-ratio"
              type="number"
              step="0.01"
              min={0}
              value={form.quickRatio}
              onChange={(e) => set("quickRatio", e.target.value)}
              className="w-32"
            />
          </Field>
        </FieldGroup>
        <ErrorText error={error} />
        <DialogFooter className="gap-2 sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button onClick={submit}>{initial ? "Lưu thay đổi" : "Thêm năm tài chính"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
