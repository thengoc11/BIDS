"use client";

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
import { PERSON_CERT_LABEL } from "@/lib/constants";
import { PERSON_CERT_OPTIONS } from "@/lib/options";
import type { PersonCert, PersonCertType, Personnel } from "@/lib/types";

export interface PersonnelFormValue {
  name: string;
  role: string;
  yearsExperience: string;
  hasCert: boolean;
  certType: PersonCertType;
  certName: string;
  certNumber: string;
  certExpiry: string;
}

const CERT_TYPES: PersonCertType[] = [
  "chi_huy_truong_dan_dung",
  "hanh_nghe_mep",
  "giam_sat_ket_cau",
  "giam_doc_du_an",
  "chi_huy_truong_cau",
];

export function emptyPersonnelValue(prefill?: {
  role?: string;
  yearsExperience?: number;
  certificate?: PersonCert | null;
}): PersonnelFormValue {
  return {
    name: "",
    role: prefill?.role ?? "",
    yearsExperience: String(prefill?.yearsExperience ?? 8),
    hasCert: Boolean(prefill?.certificate),
    certType: prefill?.certificate?.type ?? "chi_huy_truong_dan_dung",
    certName: prefill?.certificate?.name ?? "",
    certNumber: prefill?.certificate?.number ?? "",
    certExpiry: prefill?.certificate?.expiryDate ?? "",
  };
}

export function personnelToFormValue(person: Personnel): PersonnelFormValue {
  return {
    name: person.name,
    role: person.role,
    yearsExperience: String(person.yearsExperience),
    hasCert: Boolean(person.certificate),
    certType: person.certificate?.type ?? "chi_huy_truong_dan_dung",
    certName: person.certificate?.name ?? "",
    certNumber: person.certificate?.number ?? "",
    certExpiry: person.certificate?.expiryDate ?? "",
  };
}

export function validatePersonnelValue(value: PersonnelFormValue): string | null {
  if (!value.name.trim()) return "Vui lòng nhập họ tên nhân sự.";
  if (!value.role.trim()) return "Vui lòng nhập vị trí đảm nhiệm.";
  const years = Number(value.yearsExperience);
  if (!Number.isFinite(years) || years < 0 || years > 60) {
    return "Kinh nghiệm phải là số từ 0 đến 60 năm.";
  }
  if (value.hasCert) {
    if (!value.certName.trim()) return "Vui lòng nhập tên chứng chỉ hành nghề.";
    if (!value.certExpiry) return "Vui lòng chọn ngày hết hạn của chứng chỉ.";
  }
  return null;
}

export function formValueToPersonnel(
  value: PersonnelFormValue,
  existing?: Personnel,
): Personnel {
  const certificate: PersonCert | null = value.hasCert
    ? {
        type: value.certType,
        name: value.certName.trim(),
        number: value.certNumber.trim() || undefined,
        issuedDate: existing?.certificate?.issuedDate,
        expiryDate: value.certExpiry,
        verified: true,
      }
    : null;

  return {
    id: existing?.id ?? `n-${Math.random().toString(36).slice(2, 8)}`,
    name: value.name.trim(),
    role: value.role.trim(),
    yearsExperience: Number(value.yearsExperience) || 0,
    certificate,
    note: existing?.note,
  };
}

export function PersonnelFields({
  value,
  onChange,
  idPrefix = "personnel",
}: {
  value: PersonnelFormValue;
  onChange: (next: PersonnelFormValue) => void;
  idPrefix?: string;
}) {
  const set = <K extends keyof PersonnelFormValue>(
    key: K,
    next: PersonnelFormValue[K],
  ) => onChange({ ...value, [key]: next });

  return (
    <FieldGroup className="gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={`${idPrefix}-name`}>
            Họ và tên <span className="text-danger">*</span>
          </FieldLabel>
          <Input
            id={`${idPrefix}-name`}
            value={value.name}
            onChange={(event) => set("name", event.target.value)}
            placeholder="VD: Nguyễn Văn An"
            aria-invalid={value.name.trim() === ""}
            autoComplete="off"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${idPrefix}-role`}>
            Vị trí đảm nhiệm <span className="text-danger">*</span>
          </FieldLabel>
          <Input
            id={`${idPrefix}-role`}
            value={value.role}
            onChange={(event) => set("role", event.target.value)}
            placeholder="VD: Kỹ sư giám sát kết cấu"
          />
          <FieldDescription>
            Tên vị trí được đối chiếu với yêu cầu nhân sự trong HSMT.
          </FieldDescription>
        </Field>
      </div>

      <Field>
        <FieldLabel htmlFor={`${idPrefix}-years`}>Số năm kinh nghiệm</FieldLabel>
        <Input
          id={`${idPrefix}-years`}
          type="number"
          min={0}
          max={60}
          inputMode="numeric"
          value={value.yearsExperience}
          onChange={(event) => set("yearsExperience", event.target.value)}
          className="w-32"
        />
      </Field>

      <Field orientation="horizontal">
        <Switch
          id={`${idPrefix}-hascert`}
          checked={value.hasCert}
          onCheckedChange={(checked) => {
            onChange({
              ...value,
              hasCert: checked,
              certName:
                checked && !value.certName
                  ? PERSON_CERT_LABEL[value.certType]
                  : value.certName,
            });
          }}
        />
        <FieldLabel htmlFor={`${idPrefix}-hascert`} className="flex-col items-start">
          Có chứng chỉ hành nghề còn hiệu lực
          <span className="text-xs font-normal text-muted-foreground">
            Bật để AI có bằng chứng kết luận Đạt cho điều kiện nhân sự có chứng chỉ.
          </span>
        </FieldLabel>
      </Field>

      {value.hasCert && (
        <div className="flex flex-col gap-4 rounded-lg border border-border bg-muted/40 p-3.5">
          <Field>
            <FieldLabel htmlFor={`${idPrefix}-certtype`}>Loại chứng chỉ</FieldLabel>
            <Select
              items={PERSON_CERT_OPTIONS}
              value={value.certType}
              onValueChange={(next) => {
                const type = next as PersonCertType;
                const wasAutoNamed =
                  !value.certName ||
                  CERT_TYPES.some((t) => PERSON_CERT_LABEL[t] === value.certName.trim());
                onChange({
                  ...value,
                  certType: type,
                  certName: wasAutoNamed ? PERSON_CERT_LABEL[type] : value.certName,
                });
              }}
            >
              <SelectTrigger id={`${idPrefix}-certtype`} className="w-full">
                <SelectValue placeholder="Chọn loại chứng chỉ" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {PERSON_CERT_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel htmlFor={`${idPrefix}-certname`}>Tên chứng chỉ</FieldLabel>
            <Input
              id={`${idPrefix}-certname`}
              value={value.certName}
              onChange={(event) => set("certName", event.target.value)}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor={`${idPrefix}-certnumber`}>Số hiệu</FieldLabel>
              <Input
                id={`${idPrefix}-certnumber`}
                value={value.certNumber}
                onChange={(event) => set("certNumber", event.target.value)}
                placeholder="VD: HN-12845"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${idPrefix}-certexpiry`}>
                Ngày hết hạn <span className="text-danger">*</span>
              </FieldLabel>
              <Input
                id={`${idPrefix}-certexpiry`}
                type="date"
                value={value.certExpiry}
                onChange={(event) => set("certExpiry", event.target.value)}
              />
            </Field>
          </div>
        </div>
      )}
    </FieldGroup>
  );
}
