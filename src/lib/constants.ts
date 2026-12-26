import type {
  Advisory,
  CertType,
  DecisionType,
  PersonCertType,
  RequirementCategory,
  RequirementLevel,
  Sector,
  Status,
} from "./types";

export const LEVEL_LABEL: Record<RequirementLevel, string> = {
  loai_truc_tiep: "Điều kiện loại trực tiếp",
  bat_buoc: "Điều kiện bắt buộc",
  cham_diem: "Tiêu chí chấm điểm",
};

export const LEVEL_ORDER: RequirementLevel[] = [
  "loai_truc_tiep",
  "bat_buoc",
  "cham_diem",
];

export const CATEGORY_LABEL: Record<RequirementCategory, string> = {
  nang_luc: "Năng lực & kinh nghiệm",
  nhan_su: "Nhân sự",
  tai_chinh: "Tài chính",
  phap_ly: "Pháp lý & hồ sơ",
  cham_diem: "Tiêu chí chấm điểm",
};

export const CATEGORY_ORDER: RequirementCategory[] = [
  "nang_luc",
  "nhan_su",
  "tai_chinh",
  "phap_ly",
  "cham_diem",
];

export const STATUS_LABEL: Record<Status, string> = {
  dat: "Đạt",
  khong_dat: "Không đạt",
  chua_chac: "Chưa chắc",
};

export const VERDICT_DESC: Record<Status, string> = {
  dat: "Có cơ sở đáp ứng điều kiện",
  khong_dat: "Có điều kiện chưa đáp ứng",
  chua_chac: "Thiếu thông tin hoặc cần xác minh",
};

export const ADVISORY_LABEL: Record<Advisory, string> = {
  bid: "BID",
  conditional: "CONDITIONAL BID",
  no_bid: "NO-BID",
};

export const ADVISORY_DESC: Record<Advisory, string> = {
  bid: "Nên tham gia",
  conditional: "Chỉ nên tham gia nếu xử lý được các điều kiện còn thiếu",
  no_bid: "Không nên theo đuổi",
};

export const DECISION_LABEL: Record<DecisionType, string> = {
  bid: "BID – Tham gia dự thầu",
  conditional_bid: "CONDITIONAL BID – Tham gia có điều kiện",
  no_bid: "NO-BID – Không theo đuổi",
};

export const DECISION_SHORT: Record<DecisionType, string> = {
  bid: "BID",
  conditional_bid: "CONDITIONAL BID",
  no_bid: "NO-BID",
};

export const CERT_TYPE_LABEL: Record<CertType, string> = {
  dan_dung: "Công trình dân dụng",
  cong_nghiep: "Công trình công nghiệp",
  giao_thong: "Công trình giao thông – cầu đường",
  iso_9001: "Hệ thống quản lý chất lượng ISO 9001:2015",
};

export const RANK_LABEL: Record<number, string> = {
  1: "Hạng I",
  2: "Hạng II",
  3: "Hạng III",
};

export const PERSON_CERT_LABEL: Record<PersonCertType, string> = {
  chi_huy_truong_dan_dung:
    "Chứng chỉ hành nghề Chỉ huy trưởng – Hạng I (dân dụng)",
  hanh_nghe_mep: "Chứng chỉ hành nghề Kỹ sư MEP (cơ điện công trình)",
  giam_sat_ket_cau: "Chứng chỉ hành nghề Giám sát kết cấu – Hạng I",
  giam_doc_du_an: "Chứng chỉ hành nghề Giám đốc dự án – Hạng I",
  chi_huy_truong_cau:
    "Chứng chỉ hành nghề Chỉ huy trưởng – Hạng I (cầu đường)",
};

export const DOC_LABEL: Record<string, string> = {
  bid_bond: "Bảo đảm dự thầu",
  bid_bond_facility: "Hạn mức bảo lãnh ngân hàng",
  legal_declaration: "Cam kết đủ điều kiện pháp lý",
  tax_clearance: "Xác nhận nghĩa vụ thuế",
};

export const SECTORS: Sector[] = ["Dân dụng", "Công nghiệp", "Giao thông"];

export const ANALYSIS_STATUS_LABEL = {
  cho_phan_tich: "Chờ xử lý",
  dang_phan_tich: "Đang phân tích",
  hoan_thanh: "Hoàn thành",
  loi: "Lỗi",
} as const;

export const SECTOR_COLOR: Record<Sector, string> = {
  "Dân dụng": "var(--chart-1)",
  "Công nghiệp": "var(--chart-2)",
  "Giao thông": "var(--chart-3)",
};

export const STATUS_HINT: Record<Status, string> = {
  dat: "Yêu cầu được đối chiếu và hồ sơ năng lực đáp ứng đầy đủ.",
  khong_dat: "Yêu cầu chưa được đáp ứng theo dữ liệu hiện có trong hồ sơ.",
  chua_chac:
    "Chưa đủ bằng chứng để kết luận, cần xác minh hoặc bổ sung hồ sơ.",
};
