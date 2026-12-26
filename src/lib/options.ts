import {
  CATEGORY_LABEL,
  CATEGORY_ORDER,
  CERT_TYPE_LABEL,
  PERSON_CERT_LABEL,
  RANK_LABEL,
  SECTORS,
} from "./constants";
import type { CertType, PersonCertType, RequirementCategory } from "./types";

export interface Option {
  value: string;
  label: string;
}

const ALL = "all";

export const SECTOR_OPTIONS: Option[] = SECTORS.map((sector) => ({
  value: sector,
  label: sector,
}));

export const SECTOR_FILTER_OPTIONS: Option[] = [
  { value: ALL, label: "Mọi lĩnh vực" },
  ...SECTOR_OPTIONS,
];

export const VALUE_BAND_OPTIONS: Option[] = [
  { value: ALL, label: "Mọi giá trị" },
  { value: "lt50", label: "Dưới 50 tỷ" },
  { value: "50to100", label: "50 – 100 tỷ" },
  { value: "gt100", label: "Trên 100 tỷ" },
];

export const TIME_WINDOW_OPTIONS: Option[] = [
  { value: ALL, label: "Mọi thời điểm" },
  { value: "30", label: "Trong 30 ngày" },
  { value: "60", label: "Trong 60 ngày" },
  { value: "90", label: "Trong 90 ngày" },
];

export const VERDICT_FILTER_OPTIONS: Option[] = [
  { value: ALL, label: "Mọi kết quả" },
  { value: "dat", label: "Đạt" },
  { value: "chua_chac", label: "Chưa chắc" },
  { value: "khong_dat", label: "Không đạt" },
];

export const STATUS_FILTER_OPTIONS: Option[] = [
  { value: ALL, label: "Mọi trạng thái" },
  { value: "dat", label: "Đạt" },
  { value: "chua_chac", label: "Chưa chắc" },
  { value: "khong_dat", label: "Không đạt" },
];

export const PROCESSING_FILTER_OPTIONS: Option[] = [
  { value: ALL, label: "Mọi trạng thái" },
  { value: "cho_phan_tich", label: "Chờ xử lý" },
  { value: "dang_phan_tich", label: "Đang phân tích" },
  { value: "hoan_thanh", label: "Hoàn thành" },
  { value: "loi", label: "Lỗi" },
];

export const SORT_OPTIONS: Option[] = [
  { value: "deadline", label: "Hạn nộp sớm nhất" },
  { value: "fit", label: "Fit Score cao nhất" },
  { value: "created", label: "Mới thêm gần đây" },
];

export const CATEGORY_FILTER_OPTIONS: Option[] = [
  { value: ALL, label: "Mọi nhóm yêu cầu" },
  ...CATEGORY_ORDER.map((category: RequirementCategory) => ({
    value: category,
    label: CATEGORY_LABEL[category],
  })),
];

export const METHOD_OPTIONS: Option[] = [
  { value: "Đấu thầu rộng rãi trong nước", label: "Đấu thầu rộng rãi trong nước" },
  { value: "Đấu thầu hạn chế", label: "Đấu thầu hạn chế" },
  { value: "Chỉ định thầu", label: "Chỉ định thầu" },
];

export const ROLE_OPTIONS: Option[] = [
  { value: "Tổng thầu", label: "Tổng thầu" },
  { value: "Thành viên liên danh", label: "Thành viên liên danh" },
  { value: "Nhà thầu phụ", label: "Nhà thầu phụ" },
];

export const PROJECT_STATUS_OPTIONS: Option[] = [
  { value: "Hoàn thành", label: "Hoàn thành" },
  { value: "Đang thực hiện", label: "Đang thực hiện" },
];

export const CERT_TYPE_OPTIONS: Option[] = (
  Object.keys(CERT_TYPE_LABEL) as CertType[]
).map((type) => ({ value: type, label: CERT_TYPE_LABEL[type] }));

export const RANK_OPTIONS: Option[] = [
  { value: "none", label: "Không áp dụng" },
  { value: "1", label: RANK_LABEL[1] },
  { value: "2", label: RANK_LABEL[2] },
  { value: "3", label: RANK_LABEL[3] },
];

export const PERSON_CERT_OPTIONS: Option[] = (
  Object.keys(PERSON_CERT_LABEL) as PersonCertType[]
).map((type) => ({ value: type, label: PERSON_CERT_LABEL[type] }));
