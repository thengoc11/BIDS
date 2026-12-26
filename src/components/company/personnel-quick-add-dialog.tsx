"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info } from "lucide-react";
import { useBidPilot, type PersonnelDialogState } from "@/lib/store";
import {
  PersonnelFields,
  emptyPersonnelValue,
  formValueToPersonnel,
  validatePersonnelValue,
  type PersonnelFormValue,
} from "./personnel-form";

export function PersonnelQuickAddDialog() {
  const { personnelDialog } = useBidPilot();
  // Mounted only while a recommendation asks for a new person, so the form
  // state is initialized fresh on every open without a resetting effect.
  if (!personnelDialog) return null;
  return <QuickAddDialogInner dialog={personnelDialog} />;
}

function QuickAddDialogInner({ dialog }: { dialog: PersonnelDialogState }) {
  const { closePersonnelDialog, addPersonnelFromDialog, state } = useBidPilot();
  const [value, setValue] = useState<PersonnelFormValue>(() => emptyPersonnelValue(dialog.prefill));
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const validation = validatePersonnelValue(value);
    if (validation) {
      setError(validation);
      return;
    }
    addPersonnelFromDialog(formValueToPersonnel(value));
  };

  const nameExists =
    value.name.trim() !== "" &&
    state.company.personnel.some(
      (p) => p.name.toLowerCase() === value.name.trim().toLowerCase(),
    );

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) closePersonnelDialog();
      }}
    >
      <DialogContent className="max-h-[92svh] max-w-2xl sm:max-w-2xl gap-4 overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Bổ sung nhân sự chủ chốt</DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            {dialog.recommendationTitle ? `Theo đề xuất: ${dialog.recommendationTitle}. ` : ""}
            Thông tin được lưu vào Hồ sơ năng lực và đối chiếu lại ngay với các gói thầu đang
            theo dõi.
          </DialogDescription>
        </DialogHeader>

        {dialog.prefill.role && (
          <Alert className="border-primary/20 bg-info-soft/70">
            <Info aria-hidden />
            <AlertDescription className="text-[12.5px] leading-relaxed text-info-ink">
              AI gợi ý hồ sơ mẫu cho vị trí{" "}
              <strong className="font-medium">{dialog.prefill.role}</strong>
              {dialog.prefill.certificate ? " kèm chứng chỉ hành nghề còn hiệu lực" : ""}. Hãy
              kiểm tra lại thông tin thực tế của nhân sự trước khi lưu.
            </AlertDescription>
          </Alert>
        )}

        <PersonnelFields value={value} onChange={setValue} idPrefix="quick-personnel" />

        {nameExists && (
          <Alert>
            <Info aria-hidden />
            <AlertDescription className="text-[12.5px] leading-relaxed">
              Đã có nhân sự trùng tên trong hồ sơ. Nếu đây là bổ sung kinh nghiệm hoặc chứng chỉ
              cho người cũ, hãy chỉnh sửa ở mục Nhân sự chủ chốt thay vì thêm mới.
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <p role="alert" className="text-[13px] font-medium text-danger">
            {error}
          </p>
        )}

        <DialogFooter className="gap-2 sm:justify-end">
          <Button variant="outline" onClick={closePersonnelDialog}>
            Hủy
          </Button>
          <Button onClick={submit}>Lưu nhân sự</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
