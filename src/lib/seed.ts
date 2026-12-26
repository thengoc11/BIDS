import type {
  Certificate,
  Company,
  CompanyDocument,
  HsmtDocument,
  HsmtPage,
  Partner,
  Personnel,
  Project,
  Requirement,
  Settings,
  Tender,
  TenderChecklistItem,
} from "./types";
import { fmtDeadline, fmtTY, fmtVND } from "./format";

/* ------------------------------------------------------------------ */
/* Company                                                            */
/* ------------------------------------------------------------------ */

const projects: Project[] = [
  {
    id: "p-01",
    name: "Chung cư An Lạc 18 tầng",
    client: "Công ty CP Địa ốc An Lạc",
    location: "Phường Đống Đa, Vĩnh Yên, Vĩnh Phúc",
    value: 186_000_000_000,
    startYear: 2022,
    endYear: 2024,
    role: "Tổng thầu",
    sector: "Dân dụng",
    grade: "Cấp II",
    status: "Hoàn thành",
    documents: ["Hợp đồng 145/2022/HĐ-HT", "Biên bản nghiệm thu 12/NT-2024"],
    verified: true,
    note: "Nhà ở cao tầng, 2 khối, có tầng hầm 2 tầng.",
  },
  {
    id: "p-02",
    name: "Nhà máy cơ khí Thăng Long – nhà xưởng",
    client: "Công ty TNHH Cơ khí Thăng Long",
    location: "KCN Khai Quang, Vĩnh Yên, Vĩnh Phúc",
    value: 92_000_000_000,
    startYear: 2023,
    endYear: 2024,
    role: "Tổng thầu",
    sector: "Công nghiệp",
    grade: "Cấp II",
    status: "Hoàn thành",
    documents: ["Hợp đồng 088/2023/HĐ-HT", "Biên bản nghiệm thu 03/NT-2024"],
    verified: true,
    note: "Nhà xưởng tiền chế nhịp 24 m, diện tích 11.500 m².",
  },
  {
    id: "p-03",
    name: "Trường THPT Lê Quý Đôn – khối nhà học",
    client: "Ban QLDA Đầu tư xây dựng huyện Vĩnh Tường",
    location: "Thị trấn Vĩnh Tường, Vĩnh Phúc",
    value: 48_000_000_000,
    startYear: 2021,
    endYear: 2022,
    role: "Tổng thầu",
    sector: "Dân dụng",
    grade: "Cấp III",
    status: "Hoàn thành",
    documents: ["Hợp đồng 061/2021/HĐ-HT", "Biên bản nghiệm thu 09/NT-2022"],
    verified: true,
  },
  {
    id: "p-04",
    name: "Cầu vượt nội đồng Vĩnh Tường và đường dẫn",
    client: "Ban QLDA Đầu tư xây dựng công trình giao thông tỉnh Vĩnh Phúc",
    location: "Huyện Vĩnh Tường, Vĩnh Phúc",
    value: 35_000_000_000,
    startYear: 2023,
    endYear: 2023,
    role: "Tổng thầu",
    sector: "Giao thông",
    grade: "Cấp III",
    status: "Hoàn thành",
    documents: ["Hợp đồng 102/2022/HĐ-HT", "Biên bản nghiệm thu 07/NT-2023"],
    verified: true,
    note: "Cầu bê tông cốt thép 3 nhịp, chiều dài 54 m.",
  },
  {
    id: "p-05",
    name: "Trung tâm thương mại Hà Đông – giai đoạn 1",
    client: "Công ty CP Thương mại Hà Đông",
    location: "Quận Hà Đông, Hà Nội",
    value: 71_000_000_000,
    startYear: 2024,
    endYear: 2025,
    role: "Tổng thầu",
    sector: "Dân dụng",
    grade: "Cấp II",
    status: "Hoàn thành",
    documents: ["Hợp đồng 034/2024/HĐ-HT", "Biên bản nghiệm thu 05/NT-2025"],
    verified: true,
  },
];

const certificates: Certificate[] = [
  {
    id: "c-01",
    name: "Chứng chỉ năng lực hoạt động xây dựng – Công trình dân dụng",
    type: "dan_dung",
    rank: 1,
    number: "145/2021/CCXD",
    issuer: "Sở Xây dựng tỉnh Vĩnh Phúc",
    issuedDate: "2021-03-15",
    expiryDate: "2028-03-15",
    verified: true,
    file: "CC_nang_luc_dan_dung_hangI.pdf",
  },
  {
    id: "c-02",
    name: "Chứng chỉ năng lực hoạt động xây dựng – Công trình công nghiệp",
    type: "cong_nghiep",
    rank: 2,
    number: "061/2020/CCXD",
    issuer: "Sở Xây dựng tỉnh Vĩnh Phúc",
    issuedDate: "2020-06-20",
    expiryDate: "2027-06-20",
    verified: true,
    file: "CC_nang_luc_cong_nghiep_hangII.pdf",
  },
  {
    id: "c-03",
    name: "Chứng chỉ năng lực hoạt động xây dựng – Công trình giao thông (cầu, đường bộ)",
    type: "giao_thong",
    rank: 2,
    number: "214/2022/CCXD",
    issuer: "Sở Xây dựng tỉnh Vĩnh Phúc",
    issuedDate: "2022-01-05",
    expiryDate: "2027-01-05",
    verified: true,
    file: "CC_nang_luc_giao_thong_hangII.pdf",
    note: "Đang chuẩn bị hồ sơ gia hạn – cần nộp trước ngày 05/01/2027.",
  },
  {
    id: "c-04",
    name: "Giấy chứng nhận Hệ thống quản lý chất lượng ISO 9001:2015",
    type: "iso_9001",
    number: "VN21/09214",
    issuer: "Tổ chức chứng nhận QUACERT",
    issuedDate: "2023-12-01",
    expiryDate: "2026-11-30",
    verified: true,
    file: "ISO9001_2023.pdf",
    note: "Đã hết hạn, chưa hoàn tất đánh giá giám sát lại.",
  },
];

const personnel: Personnel[] = [
  {
    id: "n-01",
    name: "Nguyễn Văn Hùng",
    role: "Giám đốc dự án",
    yearsExperience: 18,
    certificate: {
      type: "giam_doc_du_an",
      name: "Chứng chỉ hành nghề Giám đốc dự án – Hạng I",
      number: "HN-11820",
      issuedDate: "2022-08-20",
      expiryDate: "2027-08-20",
      verified: true,
    },
    note: "Tổng giám đốc công ty, phụ trách các dự án dân dụng quy mô lớn.",
  },
  {
    id: "n-02",
    name: "Trần Thị Mai",
    role: "Chỉ huy trưởng công trình",
    yearsExperience: 12,
    certificate: {
      type: "chi_huy_truong_dan_dung",
      name: "Chứng chỉ hành nghề Chỉ huy trưởng – Hạng I (dân dụng)",
      number: "HN-10475",
      issuedDate: "2023-04-10",
      expiryDate: "2028-04-10",
      verified: true,
    },
  },
  {
    id: "n-03",
    name: "Lê Anh Tuấn",
    role: "Kỹ sư giám sát kết cấu",
    yearsExperience: 9,
    certificate: {
      type: "giam_sat_ket_cau",
      name: "Chứng chỉ hành nghề Giám sát kết cấu – Hạng I",
      number: "HN-12903",
      issuedDate: "2023-09-30",
      expiryDate: "2027-09-30",
      verified: true,
    },
  },
  {
    id: "n-04",
    name: "Phạm Quốc Bảo",
    role: "Kỹ sư MEP (cơ điện công trình)",
    yearsExperience: 7,
    certificate: null,
    note: "Chưa tìm thấy chứng chỉ hành nghề trong hồ sơ số – cần bổ sung bản scan.",
  },
  {
    id: "n-05",
    name: "Hoàng Thị Lan",
    role: "Kỹ sư QS – Cán bộ đấu thầu",
    yearsExperience: 6,
    certificate: null,
  },
];

const partners: Partner[] = [
  {
    id: "pt-01",
    name: "Công ty CP Xây dựng Đại Phát",
    field: "Nhà xưởng công nghiệp & dân dụng",
    region: "Bắc Ninh – Vĩnh Phúc",
    relationship: "Đã liên danh 02 gói năm 2024",
    note: "Có kinh nghiệm nhà xưởng nhịp lớn, sẵn sàng liên danh với tỷ lệ 35–40%.",
    contact: "Ông Trần Đức Phát – Tổng giám đốc",
    projects: [
      {
        id: "pt-01-p1",
        name: "Nhà xưởng KCN Bình Xuyên – Công ty Cao Phong",
        client: "Công ty TNHH Đầu tư Hạ tầng Cao Phong",
        location: "KCN Bá Thiên, Bình Xuyên, Vĩnh Phúc",
        value: 156_000_000_000,
        startYear: 2023,
        endYear: 2024,
        role: "Tổng thầu",
        sector: "Công nghiệp",
        grade: "Cấp II",
        status: "Hoàn thành",
        documents: ["Hợp đồng 041/2023/HĐ-ĐP", "Biên bản nghiệm thu 15/NT-2024"],
        verified: true,
      },
    ],
    certificates: [
      {
        id: "pt-01-c1",
        name: "Chứng chỉ năng lực hoạt động xây dựng – Công trình công nghiệp",
        type: "cong_nghiep",
        rank: 1,
        number: "032/2022/CCXD",
        issuer: "Sở Xây dựng tỉnh Bắc Ninh",
        issuedDate: "2022-09-12",
        expiryDate: "2029-09-12",
        verified: true,
      },
    ],
    personnel: [],
  },
  {
    id: "pt-02",
    name: "Công ty TNHH Hạ tầng Sông Hồng",
    field: "Cầu đường bộ",
    region: "Phú Thọ – Vĩnh Phúc",
    relationship: "Đối tác tiềm năng – chưa liên danh",
    note: "Chuyên thi công cầu, có thiết bị thi công nhịp lớn và nhân sự chủ chốt ngành cầu.",
    contact: "Ông Vũ Đình Khoa – Giám đốc kỹ thuật",
    projects: [
      {
        id: "pt-02-p1",
        name: "Cầu Hồng Hà vượt sông Lô và đường dẫn",
        client: "Sở Giao thông vận tải tỉnh Phú Thọ",
        location: "Huyện Lâm Thao, Phú Thọ",
        value: 82_000_000_000,
        startYear: 2022,
        endYear: 2024,
        role: "Tổng thầu",
        sector: "Giao thông",
        grade: "Cấp III",
        status: "Hoàn thành",
        documents: ["Hợp đồng 027/2022/HĐ-SH", "Biên bản nghiệm thu 11/NT-2024"],
        verified: true,
      },
    ],
    certificates: [
      {
        id: "pt-02-c1",
        name: "Chứng chỉ năng lực hoạt động xây dựng – Công trình giao thông (cầu, đường bộ)",
        type: "giao_thong",
        rank: 2,
        number: "071/2024/CCXD",
        issuer: "Sở Xây dựng tỉnh Phú Thọ",
        issuedDate: "2024-04-20",
        expiryDate: "2029-04-20",
        verified: true,
      },
    ],
    personnel: [
      {
        id: "pt-02-n1",
        name: "Vũ Đình Khoa",
        role: "Chỉ huy trưởng cầu",
        yearsExperience: 15,
        certificate: {
          type: "chi_huy_truong_cau",
          name: "Chứng chỉ hành nghề Chỉ huy trưởng – Hạng I (cầu đường)",
          number: "PT-09182",
          issuedDate: "2023-11-30",
          expiryDate: "2028-11-30",
          verified: true,
        },
      },
    ],
  },
  {
    id: "pt-03",
    name: "Công ty CP Cơ điện Thăng Long",
    field: "MEP – cơ điện công trình",
    region: "Hà Nội",
    relationship: "Nhà thầu phụ quen thuộc (04 gói)",
    note: "Thi công cơ điện, HVAC, PCCC cho công trình dân dụng và nhà xưởng.",
    contact: "Bà Lê Thị Hòa – Giám đốc kinh doanh",
    projects: [],
    certificates: [],
    personnel: [
      {
        id: "pt-03-n1",
        name: "Lê Văn Phong",
        role: "Kỹ sư MEP (cơ điện công trình)",
        yearsExperience: 11,
        certificate: {
          type: "hanh_nghe_mep",
          name: "Chứng chỉ hành nghề – Thiết kế/giám sát lắp đặt máy, thiết bị",
          number: "HN-11560",
          issuedDate: "2023-02-15",
          expiryDate: "2028-02-15",
          verified: true,
        },
      },
    ],
  },
];

const documents: CompanyDocument[] = [
  {
    key: "legal_declaration",
    name: "Cam kết không đang trong quá trình giải thể, phá sản; không bị cấm tham gia đấu thầu",
    status: "valid",
    number: "05A/HT-2026",
    issuedDate: "2026-12-05",
    note: "Bản cam kết theo Mẫu số 05A, ký bởi người đại diện theo pháp luật.",
    file: "CamKet_PhapLy_05A_2026.pdf",
  },
  {
    key: "tax_clearance",
    name: "Xác nhận hoàn thành nghĩa vụ thuế năm 2025",
    status: "valid",
    number: "1842/CCT-VP",
    issuedDate: "2026-03-18",
    note: "Cục Thuế tỉnh Vĩnh Phúc xác nhận không còn nợ thuế.",
    file: "XacNhanThue_2025.pdf",
  },
  {
    key: "bid_bond_facility",
    name: "Hạn mức bảo lãnh dự thầu và thực hiện hợp đồng",
    status: "valid",
    number: "HM-2026/HT",
    issuedDate: "2026-01-10",
    expiryDate: "2027-12-31",
    note: "Ngân hàng TMCP Đầu tư và Phát triển Việt Nam – chi nhánh Vĩnh Phúc, hạn mức 25 tỷ đồng.",
    file: "HanMucBaoLanh_BIDV_2026.pdf",
  },
];

export const SEED_COMPANY: Company = {
  name: "Công ty Cổ phần Xây dựng Hải Thịnh",
  shortName: "Hải Thịnh",
  taxCode: "2500 478 216",
  field: "Xây dựng dân dụng & công nghiệp",
  region: "Vĩnh Phúc và các tỉnh miền Bắc",
  foundedYear: 2009,
  employees: 78,
  charterCapital: 60_000_000_000,
  representative: "Nguyễn Văn Hùng – Tổng giám đốc",
  description:
    "Nhà thầu xây dựng quy mô vừa, tập trung vào công trình dân dụng (trường học, nhà ở, trung tâm thương mại) và nhà xưởng công nghiệp tại Vĩnh Phúc và các tỉnh lân cận. Năng lực nổi bật: thi công dân dụng hạng I và công nghiệp hạng II.",
  financials: [
    { year: 2023, revenue: 118_000_000_000, profit: 6_200_000_000, totalAssets: 96_000_000_000, equity: 41_000_000_000, quickRatio: 1.18 },
    { year: 2024, revenue: 131_000_000_000, profit: 7_600_000_000, totalAssets: 104_000_000_000, equity: 46_000_000_000, quickRatio: 1.26 },
    { year: 2025, revenue: 142_000_000_000, profit: 8_900_000_000, totalAssets: 118_000_000_000, equity: 52_000_000_000, quickRatio: 1.32 },
  ],
  credit: {
    bank: "BIDV – Chi nhánh Vĩnh Phúc",
    limit: 25_000_000_000,
    note: "Hạn mức bảo lãnh 25 tỷ; dư nợ bảo lãnh hiện tại 3,2 tỷ.",
  },
  projects,
  certificates,
  personnel,
  partners,
  documents,
};

export const SEED_SETTINGS: Settings = {
  defaultProvince: "Vĩnh Phúc",
  certWarningDays: 45,
  deadlineReminderDays: 14,
  ocrEnabled: true,
  verifyNumbers: true,
  humanApprovalRequired: true,
  reportIncludeEvidence: true,
  reportIncludeGaps: true,
  reportIncludeCitations: true,
  autoAnalyzeOnUpload: false,
  notifyCertExpiry: true,
  notifyDeadline: true,
  notifyWeeklyDigest: false,
  aiModel: "BidPilot Reasoner 0.9 (demo)",
};

/* ------------------------------------------------------------------ */
/* HSMT builder                                                       */
/* ------------------------------------------------------------------ */

interface HsmtInput {
  code: string;
  name: string;
  investor: string;
  value: number;
  deadline: string;
  selectionMethod: string;
  contractDuration: string;
  fileName: string;
  totalPages: number;
  isScan?: boolean;
}

const LEVEL_LEAD = {
  loai_truc_tiep:
    "Nhà thầu phải đáp ứng đầy đủ các điều kiện dưới đây. Hồ sơ dự thầu không đáp ứng sẽ bị loại tại bước kiểm tra tính hợp lệ và không được xem xét tiếp.",
  bat_buoc:
    "Nhà thầu cần đáp ứng các yêu cầu bắt buộc sau đây để hồ sơ dự thầu được đánh giá hợp lệ.",
  cham_diem:
    "Các tiêu chí dưới đây được dùng để chấm điểm kỹ thuật theo thang điểm tối đa 100 điểm; không dùng để loại hồ sơ.",
};

export function buildHsmt(input: HsmtInput, reqs: Requirement[]): HsmtDocument {
  const pages: HsmtPage[] = [];

  pages.push({
    page: 1,
    heading: "HỒ SƠ MỜI THẦU – TRANG THÔNG TIN",
    blocks: [
      { kind: "p", text: `Gói thầu: ${input.name}` },
      {
        kind: "table",
        headers: ["Thông tin", "Nội dung"],
        rows: [
          ["Mã gói thầu", input.code],
          ["Bên mời thầu", input.investor],
          ["Giá gói thầu", fmtVND(input.value)],
          ["Hạn đóng thầu", fmtDeadline(input.deadline)],
          ["Hình thức lựa chọn nhà thầu", input.selectionMethod],
          ["Thời gian thực hiện hợp đồng", input.contractDuration],
        ],
      },
      {
        kind: "p",
        text: "Tài liệu này là bản trích lục phục vụ trình diễn sản phẩm BidPilot AI, được dựng từ dữ liệu mô phỏng và không có giá trị pháp lý.",
      },
    ],
  });

  const byPage = new Map<number, Requirement[]>();
  for (const r of reqs) {
    const list = byPage.get(r.page) ?? [];
    list.push(r);
    byPage.set(r.page, list);
  }

  for (const page of Array.from(byPage.keys()).sort((a, b) => a - b)) {
    const list = byPage.get(page)!;
    const first = list[0];
    const blocks: HsmtPage["blocks"] = [
      {
        kind: "p",
        text: "Căn cứ Luật Đấu thầu số 22/2023/QH15; Nghị định số 24/2024/NĐ-CP ngày 27/02/2024 của Chính phủ quy định chi tiết một số điều của Luật Đấu thầu về lựa chọn nhà thầu.",
      },
    ];
    let currentLevel = "";
    for (const r of list) {
      if (r.level !== currentLevel) {
        currentLevel = r.level;
        blocks.push({ kind: "p", text: LEVEL_LEAD[r.level] });
      }
      blocks.push({ kind: "quote", text: r.quote, reqIds: [r.id] });
    }
    if (input.isScan) {
      blocks.push({
        kind: "p",
        text: "[Trang scan chất lượng thấp – một số dòng không nhận dạng được đầy đủ]",
      });
    }
    pages.push({ page, heading: first.section, blocks });
  }

  return {
    fileName: input.fileName,
    totalPages: input.totalPages,
    pages,
    isScan: input.isScan,
  };
}

/* ------------------------------------------------------------------ */
/* Requirement sets                                                   */
/* ------------------------------------------------------------------ */

const REQS_A: Requirement[] = [
  {
    id: "a-01",
    code: "YC-01",
    level: "loai_truc_tiep",
    category: "nang_luc",
    title: "Chứng chỉ năng lực hạng II trở lên – công trình dân dụng",
    content:
      "Nhà thầu phải có chứng chỉ năng lực hoạt động xây dựng hạng II trở lên đối với công trình dân dụng, còn hiệu lực tại thời điểm đóng thầu.",
    quote:
      "Nhà thầu phải có chứng chỉ năng lực hoạt động xây dựng hạng II trở lên đối với công trình dân dụng, còn hiệu lực đến thời điểm đóng thầu theo quy định tại Điều 54 Nghị định số 24/2024/NĐ-CP.",
    threshold: "Hạng II trở lên · còn hiệu lực đến 28/01/2027",
    page: 11,
    section: "Mục 2.1 – Điều kiện về năng lực hoạt động xây dựng",
    rule: { kind: "certificate", certType: "dan_dung", minRank: 2, label: "Chứng chỉ năng lực hạng II trở lên – công trình dân dụng", shortLabel: "Chứng chỉ năng lực dân dụng hạng II trở lên" },
    extractionConfidence: 0.96,
  },
  {
    id: "a-02",
    code: "YC-02",
    level: "loai_truc_tiep",
    category: "phap_ly",
    title: "Không đang giải thể, phá sản; không bị cấm tham gia đấu thầu",
    content:
      "Nhà thầu không đang trong quá trình giải thể, phá sản và không bị cấm tham gia hoạt động đấu thầu theo quy định của pháp luật.",
    quote:
      "Nhà thầu phải độc lập về pháp lý và độc lập về tài chính với chủ đầu tư, bên mời thầu; không đang trong quá trình giải thể, phá sản; không bị cấm tham gia hoạt động đấu thầu theo quy định của pháp luật.",
    page: 10,
    section: "Mục 2.1 – Điều kiện về tư cách hợp lệ",
    rule: { kind: "document", docKey: "legal_declaration", label: "Cam kết đủ điều kiện pháp lý" },
    extractionConfidence: 0.94,
  },
  {
    id: "a-03",
    code: "YC-03",
    level: "loai_truc_tiep",
    category: "nang_luc",
    title: "Hợp đồng tương tự: công trình dân dụng cấp III trở lên, giá trị ≥ 40 tỷ",
    content:
      "Nhà thầu có tối thiểu 01 hợp đồng tương tự đang thực hiện hoặc đã hoàn thành: công trình dân dụng cấp III trở lên, giá trị hợp đồng từ 40 tỷ đồng trở lên, trong 05 năm gần nhất tính đến ngày đóng thầu.",
    quote:
      "Nhà thầu có tối thiểu 01 (một) hợp đồng tương tự đang thực hiện hoặc đã hoàn thành: công trình dân dụng cấp III trở lên, giá trị hợp đồng từ 40.000.000.000 đồng trở lên, được thực hiện trong 05 (năm) năm gần nhất tính đến ngày đóng thầu.",
    threshold: "≥ 01 hợp đồng · ≥ 40 tỷ · 05 năm gần nhất",
    page: 12,
    section: "Mục 2.2 – Điều kiện về năng lực và kinh nghiệm",
    rule: { kind: "project", sector: "Dân dụng", minValue: 40_000_000_000, withinYears: 5, minCount: 1 },
    extractionConfidence: 0.93,
  },
  {
    id: "a-04",
    code: "YC-04",
    level: "bat_buoc",
    category: "nang_luc",
    title: "Tối thiểu 02 hợp đồng tương tự dân dụng giá trị ≥ 20 tỷ",
    content:
      "Nhà thầu có tối thiểu 02 hợp đồng tương tự công trình dân dụng, giá trị từ 20 tỷ đồng trở lên, thực hiện trong 05 năm gần nhất.",
    quote:
      "Nhà thầu có tối thiểu 02 (hai) hợp đồng tương tự công trình dân dụng, giá trị hợp đồng từ 20.000.000.000 đồng trở lên, được thực hiện trong 05 (năm) năm gần nhất tính đến ngày đóng thầu.",
    threshold: "≥ 02 hợp đồng · ≥ 20 tỷ",
    page: 12,
    section: "Mục 2.2 – Điều kiện về năng lực và kinh nghiệm",
    rule: { kind: "project", sector: "Dân dụng", minValue: 20_000_000_000, withinYears: 5, minCount: 2 },
    extractionConfidence: 0.93,
  },
  {
    id: "a-05",
    code: "YC-05",
    level: "bat_buoc",
    category: "nhan_su",
    title: "Chỉ huy trưởng có chứng chỉ hành nghề hạng I, ≥ 10 năm kinh nghiệm",
    content:
      "Nhân sự chủ chốt đảm nhận vị trí Chỉ huy trưởng công trình phải có chứng chỉ hành nghề hạng I và tối thiểu 10 năm kinh nghiệm thi công công trình dân dụng.",
    quote:
      "Nhân sự chủ chốt đảm nhận vị trí Chỉ huy trưởng công trình phải có chứng chỉ hành nghề hoạt động xây dựng hạng I và tối thiểu 10 (mười) năm kinh nghiệm thi công công trình dân dụng.",
    threshold: "01 nhân sự · ≥ 10 năm · chứng chỉ hạng I",
    page: 33,
    section: "Mục 2.3 – Yêu cầu về nhân sự chủ chốt",
    rule: { kind: "personnel", role: "Chỉ huy trưởng", minCount: 1, minYears: 10, requiredCert: "chi_huy_truong_dan_dung", certLabel: "Chứng chỉ hành nghề Chỉ huy trưởng – Hạng I (dân dụng)" },
    extractionConfidence: 0.91,
  },
  {
    id: "a-06",
    code: "YC-06",
    level: "bat_buoc",
    category: "nhan_su",
    title: "Kỹ sư MEP có chứng chỉ hành nghề, ≥ 05 năm kinh nghiệm",
    content:
      "Nhân sự chủ chốt phụ trách phần cơ điện (MEP) phải có chứng chỉ hành nghề hoạt động xây dựng và tối thiểu 05 năm kinh nghiệm.",
    quote:
      "Nhà thầu phải bố trí tối thiểu 01 (một) kỹ sư cơ điện (MEP) có chứng chỉ hành nghề hoạt động xây dựng về thiết kế, giám sát lắp đặt máy và thiết bị, có kinh nghiệm tối thiểu 05 (năm) năm.",
    threshold: "01 nhân sự MEP · ≥ 05 năm · có chứng chỉ hành nghề",
    page: 34,
    section: "Mục 2.3 – Yêu cầu về nhân sự chủ chốt",
    rule: { kind: "personnel", role: "MEP", minCount: 1, minYears: 5, requiredCert: "hanh_nghe_mep", certLabel: "Chứng chỉ hành nghề Kỹ sư MEP (cơ điện công trình)" },
    extractionConfidence: 0.89,
  },
  {
    id: "a-07",
    code: "YC-07",
    level: "bat_buoc",
    category: "phap_ly",
    title: "Bảo đảm dự thầu 1% giá gói thầu bằng thư bảo lãnh ngân hàng",
    content:
      "Nhà thầu nộp bảo đảm dự thầu bằng thư bảo lãnh của ngân hàng, trị giá 1% giá gói thầu (645.000.000 đồng), hiệu lực tối thiểu 30 ngày sau ngày đóng thầu.",
    quote:
      "Bảo đảm dự thầu được thực hiện bằng thư bảo lãnh của tổ chức tín dụng trong nước hoặc chi nhánh ngân hàng nước ngoài được thành lập theo quy định của pháp luật Việt Nam, với giá trị bằng 1% giá gói thầu (645.000.000 đồng), có hiệu lực tối thiểu 30 ngày sau ngày đóng thầu.",
    threshold: "645.000.000 ₫ · hiệu lực ≥ 30 ngày sau đóng thầu",
    page: 9,
    section: "Mục 1.3 – Bảo đảm dự thầu",
    rule: { kind: "document", docKey: "bid_bond", label: "Bảo đảm dự thầu" },
    extractionConfidence: 0.92,
  },
  {
    id: "a-08",
    code: "YC-08",
    level: "bat_buoc",
    category: "tai_chinh",
    title: "Doanh thu thuần năm 2025 tối thiểu 100 tỷ đồng",
    content:
      "Nhà thầu có doanh thu thuần năm 2025 tối thiểu 100 tỷ đồng theo báo cáo tài chính đã kiểm toán.",
    quote:
      "Nhà thầu có doanh thu thuần của năm 2025 tối thiểu 100.000.000.000 đồng, được xác định theo báo cáo tài chính năm đã được kiểm toán hoặc báo cáo quyết toán thuế.",
    threshold: "≥ 100 tỷ đồng · năm 2025",
    page: 24,
    section: "Mục 2.4 – Yêu cầu về tài chính",
    rule: { kind: "financial", metric: "revenue_year", year: 2025, minValue: 100_000_000_000, label: "Doanh thu thuần năm 2025" },
    extractionConfidence: 0.95,
  },
  {
    id: "a-09",
    code: "YC-09",
    level: "cham_diem",
    category: "cham_diem",
    title: "Kinh nghiệm thực hiện công trình tương tự",
    content:
      "Tiêu chí chấm điểm về kinh nghiệm thực hiện công trình tương tự, tối đa 10 điểm.",
    quote:
      "Tiêu chí kinh nghiệm thực hiện công trình tương tự: đánh giá theo số lượng và quy mô hợp đồng tương tự đã hoàn thành, tối đa 10 điểm.",
    threshold: "Tối đa 10 điểm",
    page: 41,
    section: "Mục 3.1 – Tiêu chí đánh giá về kỹ thuật",
    rule: { kind: "scoring", maxPoints: 10, estimate: 9, note: "03 hợp đồng dân dụng ≥ 20 tỷ trong 5 năm, trong đó 01 hợp đồng cấp II – ước tính 9/10 điểm." },
    extractionConfidence: 0.9,
  },
  {
    id: "a-10",
    code: "YC-10",
    level: "cham_diem",
    category: "cham_diem",
    title: "Nhân sự chủ chốt và tiến độ thi công",
    content:
      "Tiêu chí chấm điểm về bố trí nhân sự chủ chốt và tiến độ thi công đề xuất, tối đa 8 điểm.",
    quote:
      "Tiêu chí về nhân sự chủ chốt và tiến độ thi công: đánh giá theo kinh nghiệm nhân sự và tiến độ cam kết so với yêu cầu, tối đa 8 điểm.",
    threshold: "Tối đa 8 điểm",
    page: 42,
    section: "Mục 3.1 – Tiêu chí đánh giá về kỹ thuật",
    rule: { kind: "scoring", maxPoints: 8, estimate: 6, note: "Nhân sự chủ chốt đáp ứng; tiến độ cam kết 540 ngày kèm dự phòng – ước tính 6/8 điểm." },
    extractionConfidence: 0.9,
  },
];

const REQS_B: Requirement[] = [
  {
    id: "b-01",
    code: "YC-01",
    level: "loai_truc_tiep",
    category: "nang_luc",
    title: "Chứng chỉ năng lực hạng II trở lên – công trình công nghiệp",
    content:
      "Nhà thầu có chứng chỉ năng lực hoạt động xây dựng hạng II trở lên đối với công trình công nghiệp, còn hiệu lực đến ngày đóng thầu.",
    quote:
      "Nhà thầu phải có chứng chỉ năng lực hoạt động xây dựng hạng II trở lên đối với công trình công nghiệp, còn hiệu lực đến thời điểm đóng thầu.",
    threshold: "Hạng II trở lên · còn hiệu lực đến 12/02/2027",
    page: 14,
    section: "Mục 2.1 – Điều kiện về năng lực hoạt động xây dựng",
    rule: { kind: "certificate", certType: "cong_nghiep", minRank: 2, label: "Chứng chỉ năng lực hạng II trở lên – công trình công nghiệp", shortLabel: "Chứng chỉ năng lực công nghiệp hạng II trở lên" },
    extractionConfidence: 0.95,
  },
  {
    id: "b-02",
    code: "YC-02",
    level: "loai_truc_tiep",
    category: "nang_luc",
    title: "Hợp đồng tương tự nhà xưởng công nghiệp ≥ 120 tỷ trong 07 năm",
    content:
      "Nhà thầu có tối thiểu 01 hợp đồng tương tự thi công nhà xưởng công nghiệp, giá trị từ 120 tỷ đồng trở lên, thực hiện trong 07 năm gần nhất.",
    quote:
      "Nhà thầu có tối thiểu 01 (một) hợp đồng tương tự thi công nhà xưởng công nghiệp có giá trị từ 120.000.000.000 đồng trở lên, được thực hiện trong 07 (bảy) năm gần nhất tính đến ngày đóng thầu.",
    threshold: "≥ 01 hợp đồng · ≥ 120 tỷ · 07 năm gần nhất",
    page: 15,
    section: "Mục 2.2 – Điều kiện về năng lực và kinh nghiệm",
    rule: { kind: "project", sector: "Công nghiệp", minValue: 120_000_000_000, withinYears: 7, minCount: 1 },
    extractionConfidence: 0.92,
  },
  {
    id: "b-03",
    code: "YC-03",
    level: "loai_truc_tiep",
    category: "phap_ly",
    title: "Tư cách hợp lệ và cam kết không bị cấm tham gia đấu thầu",
    content:
      "Nhà thầu độc lập về pháp lý, tài chính với bên mời thầu; không đang giải thể, phá sản; không bị cấm tham gia đấu thầu.",
    quote:
      "Nhà thầu phải độc lập về pháp lý và độc lập về tài chính với chủ đầu tư, bên mời thầu; không đang trong quá trình giải thể, phá sản; không bị cấm tham gia hoạt động đấu thầu.",
    page: 11,
    section: "Mục 2.1 – Điều kiện về tư cách hợp lệ",
    rule: { kind: "document", docKey: "legal_declaration", label: "Cam kết đủ điều kiện pháp lý" },
    extractionConfidence: 0.94,
  },
  {
    id: "b-04",
    code: "YC-04",
    level: "bat_buoc",
    category: "tai_chinh",
    title: "Doanh thu thuần bình quân 03 năm ≥ 80 tỷ đồng",
    content:
      "Doanh thu thuần bình quân 03 năm gần nhất (2023–2025) tối thiểu 80 tỷ đồng/năm.",
    quote:
      "Nhà thầu có doanh thu thuần bình quân của 03 (ba) năm gần nhất tối thiểu 80.000.000.000 đồng/năm theo báo cáo tài chính đã kiểm toán.",
    threshold: "≥ 80 tỷ đồng/năm · bình quân 2023–2025",
    page: 27,
    section: "Mục 2.4 – Yêu cầu về tài chính",
    rule: { kind: "financial", metric: "revenue_avg", years: 3, minValue: 80_000_000_000, label: "Doanh thu thuần bình quân 03 năm" },
    extractionConfidence: 0.94,
  },
  {
    id: "b-05",
    code: "YC-05",
    level: "bat_buoc",
    category: "phap_ly",
    title: "Bảo đảm dự thầu 1% giá gói thầu bằng thư bảo lãnh",
    content:
      "Bảo đảm dự thầu bằng thư bảo lãnh ngân hàng trị giá 890.000.000 đồng, hiệu lực tối thiểu 30 ngày sau ngày đóng thầu.",
    quote:
      "Bảo đảm dự thầu bằng thư bảo lãnh của tổ chức tín dụng, giá trị 890.000.000 đồng (1% giá gói thầu), hiệu lực tối thiểu 30 ngày sau ngày đóng thầu.",
    threshold: "890.000.000 ₫ · hiệu lực ≥ 30 ngày",
    page: 10,
    section: "Mục 1.3 – Bảo đảm dự thầu",
    rule: { kind: "document", docKey: "bid_bond", label: "Bảo đảm dự thầu" },
    extractionConfidence: 0.92,
  },
  {
    id: "b-06",
    code: "YC-06",
    level: "bat_buoc",
    category: "nhan_su",
    title: "Chỉ huy trưởng công trình ≥ 08 năm kinh nghiệm",
    content:
      "Bố trí Chỉ huy trưởng công trình có tối thiểu 08 năm kinh nghiệm thi công công trình công nghiệp.",
    quote:
      "Nhà thầu bố trí tối thiểu 01 (một) Chỉ huy trưởng công trình có tối thiểu 08 (tám) năm kinh nghiệm thi công công trình công nghiệp.",
    threshold: "01 nhân sự · ≥ 08 năm",
    page: 35,
    section: "Mục 2.3 – Yêu cầu về nhân sự chủ chốt",
    rule: { kind: "personnel", role: "Chỉ huy trưởng", minCount: 1, minYears: 8 },
    extractionConfidence: 0.9,
  },
  {
    id: "b-07",
    code: "YC-07",
    level: "cham_diem",
    category: "cham_diem",
    title: "Tiến độ thi công đề xuất",
    content: "Tiêu chí tiến độ thi công đề xuất so với yêu cầu của HSMT, tối đa 12 điểm.",
    quote:
      "Tiêu chí tiến độ thi công đề xuất: đánh giá mức độ đáp ứng và rút ngắn tiến độ so với yêu cầu, tối đa 12 điểm.",
    threshold: "Tối đa 12 điểm",
    page: 44,
    section: "Mục 3.1 – Tiêu chí đánh giá về kỹ thuật",
    rule: { kind: "scoring", maxPoints: 12, estimate: 10, note: "Có kinh nghiệm nhà xưởng tương tự, tiến độ 420 ngày – ước tính 10/12 điểm." },
    extractionConfidence: 0.89,
  },
  {
    id: "b-08",
    code: "YC-08",
    level: "cham_diem",
    category: "cham_diem",
    title: "Biện pháp thi công nhà xưởng nhịp lớn",
    content: "Tiêu chí biện pháp thi công kết cấu nhịp lớn, tối đa 15 điểm.",
    quote:
      "Tiêu chí biện pháp thi công kết cấu nhịp lớn: đánh giá giải pháp kỹ thuật, thiết bị và kinh nghiệm nhịp ≥ 30 m, tối đa 15 điểm.",
    threshold: "Tối đa 15 điểm",
    page: 45,
    section: "Mục 3.1 – Tiêu chí đánh giá về kỹ thuật",
    rule: { kind: "scoring", maxPoints: 15, estimate: 10, note: "Chưa có hợp đồng nhịp ≥ 30 m – ước tính 10/15 điểm." },
    extractionConfidence: 0.89,
  },
];

const REQS_C: Requirement[] = [
  {
    id: "c-01",
    code: "YC-01",
    level: "loai_truc_tiep",
    category: "nang_luc",
    title: "Chứng chỉ năng lực hạng II trở lên – công trình giao thông",
    content:
      "Nhà thầu có chứng chỉ năng lực hoạt động xây dựng hạng II trở lên đối với công trình giao thông (cầu, đường bộ), còn hiệu lực tại thời điểm đóng thầu.",
    quote:
      "Nhà thầu phải có chứng chỉ năng lực hoạt động xây dựng hạng II trở lên đối với công trình giao thông (cầu, đường bộ), còn hiệu lực đến thời điểm đóng thầu.",
    threshold: "Hạng II trở lên · còn hiệu lực đến 10/02/2027",
    page: 13,
    section: "Mục 2.1 – Điều kiện về năng lực hoạt động xây dựng",
    rule: { kind: "certificate", certType: "giao_thong", minRank: 2, label: "Chứng chỉ năng lực hạng II trở lên – công trình giao thông", shortLabel: "Chứng chỉ năng lực giao thông hạng II trở lên" },
    extractionConfidence: 0.95,
  },
  {
    id: "c-02",
    code: "YC-02",
    level: "loai_truc_tiep",
    category: "nang_luc",
    title: "Hợp đồng tương tự công trình cầu ≥ 50 tỷ trong 05 năm",
    content:
      "Nhà thầu có tối thiểu 01 hợp đồng tương tự thi công cầu có khẩu độ nhịp ≥ 33 m hoặc giá trị hợp đồng từ 50 tỷ đồng trở lên, thực hiện trong 05 năm gần nhất.",
    quote:
      "Nhà thầu có tối thiểu 01 (một) hợp đồng tương tự thi công cầu có khẩu độ nhịp từ 33 m trở lên hoặc giá trị hợp đồng từ 50.000.000.000 đồng trở lên, được thực hiện trong 05 (năm) năm gần nhất.",
    threshold: "≥ 01 hợp đồng cầu · ≥ 50 tỷ (hoặc nhịp ≥ 33 m)",
    page: 14,
    section: "Mục 2.2 – Điều kiện về năng lực và kinh nghiệm",
    rule: { kind: "project", sector: "Giao thông", minValue: 50_000_000_000, withinYears: 5, minCount: 1 },
    extractionConfidence: 0.93,
  },
  {
    id: "c-03",
    code: "YC-03",
    level: "loai_truc_tiep",
    category: "phap_ly",
    title: "Tư cách hợp lệ và cam kết không bị cấm tham gia đấu thầu",
    content:
      "Nhà thầu độc lập về pháp lý, tài chính với bên mời thầu; không đang giải thể, phá sản; không bị cấm tham gia đấu thầu.",
    quote:
      "Nhà thầu phải độc lập về pháp lý và độc lập về tài chính với chủ đầu tư, bên mời thầu; không đang trong quá trình giải thể, phá sản; không bị cấm tham gia hoạt động đấu thầu.",
    page: 12,
    section: "Mục 2.1 – Điều kiện về tư cách hợp lệ",
    rule: { kind: "document", docKey: "legal_declaration", label: "Cam kết đủ điều kiện pháp lý" },
    extractionConfidence: 0.94,
  },
  {
    id: "c-04",
    code: "YC-04",
    level: "bat_buoc",
    category: "tai_chinh",
    title: "Doanh thu thuần năm 2025 tối thiểu 100 tỷ đồng",
    content: "Doanh thu thuần năm 2025 tối thiểu 100 tỷ đồng theo báo cáo tài chính đã kiểm toán.",
    quote:
      "Nhà thầu có doanh thu thuần năm 2025 tối thiểu 100.000.000.000 đồng theo báo cáo tài chính năm đã được kiểm toán.",
    threshold: "≥ 100 tỷ đồng · năm 2025",
    page: 26,
    section: "Mục 2.4 – Yêu cầu về tài chính",
    rule: { kind: "financial", metric: "revenue_year", year: 2025, minValue: 100_000_000_000, label: "Doanh thu thuần năm 2025" },
    extractionConfidence: 0.95,
  },
  {
    id: "c-05",
    code: "YC-05",
    level: "bat_buoc",
    category: "nhan_su",
    title: "Chỉ huy trưởng cầu có kinh nghiệm ≥ 10 năm",
    content:
      "Bố trí Chỉ huy trưởng công trình có kinh nghiệm thi công cầu tối thiểu 10 năm và chứng chỉ hành nghề phù hợp.",
    quote:
      "Nhà thầu bố trí tối thiểu 01 (một) Chỉ huy trưởng công trình có kinh nghiệm thi công cầu tối thiểu 10 (mười) năm và chứng chỉ hành nghề hoạt động xây dựng phù hợp với loại công trình.",
    threshold: "01 nhân sự cầu · ≥ 10 năm · có chứng chỉ hành nghề",
    page: 36,
    section: "Mục 2.3 – Yêu cầu về nhân sự chủ chốt",
    rule: { kind: "personnel", role: "Chỉ huy trưởng cầu", minCount: 1, minYears: 10, requiredCert: "chi_huy_truong_cau", certLabel: "Chứng chỉ hành nghề Chỉ huy trưởng – Hạng I (cầu đường)" },
    extractionConfidence: 0.9,
  },
  {
    id: "c-06",
    code: "YC-06",
    level: "bat_buoc",
    category: "phap_ly",
    title: "Bảo đảm dự thầu 1% giá gói thầu bằng thư bảo lãnh",
    content:
      "Bảo đảm dự thầu bằng thư bảo lãnh ngân hàng trị giá 1.180.000.000 đồng, hiệu lực tối thiểu 30 ngày sau ngày đóng thầu.",
    quote:
      "Bảo đảm dự thầu bằng thư bảo lãnh của tổ chức tín dụng, giá trị 1.180.000.000 đồng (1% giá gói thầu), hiệu lực tối thiểu 30 ngày sau ngày đóng thầu.",
    threshold: "1.180.000.000 ₫ · hiệu lực ≥ 30 ngày",
    page: 11,
    section: "Mục 1.3 – Bảo đảm dự thầu",
    rule: { kind: "document", docKey: "bid_bond", label: "Bảo đảm dự thầu" },
    extractionConfidence: 0.92,
  },
  {
    id: "c-07",
    code: "YC-07",
    level: "cham_diem",
    category: "cham_diem",
    title: "Giải pháp kỹ thuật thi công cầu",
    content: "Tiêu chí giải pháp kỹ thuật và biện pháp thi công cầu, tối đa 20 điểm.",
    quote:
      "Tiêu chí giải pháp kỹ thuật thi công cầu: đánh giá biện pháp thi công, kết cấu nhịp, thiết bị và biện pháp tổ chức thi công, tối đa 20 điểm.",
    threshold: "Tối đa 20 điểm",
    page: 46,
    section: "Mục 3.1 – Tiêu chí đánh giá về kỹ thuật",
    rule: { kind: "scoring", maxPoints: 20, estimate: 11, note: "Kinh nghiệm cầu nhỏ (nhịp 18 m) – ước tính 11/20 điểm." },
    extractionConfidence: 0.88,
  },
  {
    id: "c-08",
    code: "YC-08",
    level: "cham_diem",
    category: "cham_diem",
    title: "Tiến độ và huy động thiết bị thi công",
    content: "Tiêu chí tiến độ thi công và mức độ huy động thiết bị, tối đa 10 điểm.",
    quote:
      "Tiêu chí tiến độ và huy động thiết bị thi công: đánh giá danh mục thiết bị, công suất và tiến độ huy động, tối đa 10 điểm.",
    threshold: "Tối đa 10 điểm",
    page: 47,
    section: "Mục 3.1 – Tiêu chí đánh giá về kỹ thuật",
    rule: { kind: "scoring", maxPoints: 10, estimate: 7, note: "Thiếu thiết bị lao nhịp lớn – ước tính 7/10 điểm." },
    extractionConfidence: 0.88,
  },
];

const REQS_D: Requirement[] = [
  {
    id: "d-01",
    code: "YC-01",
    level: "loai_truc_tiep",
    category: "nang_luc",
    title: "Chứng chỉ năng lực hạng I – công trình dân dụng",
    content:
      "Nhà thầu có chứng chỉ năng lực hoạt động xây dựng hạng I đối với công trình dân dụng, còn hiệu lực tại thời điểm đóng thầu.",
    quote:
      "Nhà thầu phải có chứng chỉ năng lực hoạt động xây dựng hạng I đối với công trình dân dụng, còn hiệu lực đến thời điểm đóng thầu.",
    threshold: "Hạng I · còn hiệu lực đến 05/03/2027",
    page: 16,
    section: "Mục 2.1 – Điều kiện về năng lực hoạt động xây dựng",
    rule: { kind: "certificate", certType: "dan_dung", minRank: 1, label: "Chứng chỉ năng lực hạng I – công trình dân dụng", shortLabel: "Chứng chỉ năng lực dân dụng hạng I" },
    extractionConfidence: 0.96,
  },
  {
    id: "d-02",
    code: "YC-02",
    level: "loai_truc_tiep",
    category: "phap_ly",
    title: "Hệ thống quản lý chất lượng ISO 9001:2015 còn hiệu lực",
    content:
      "Nhà thầu có hệ thống quản lý chất lượng đạt tiêu chuẩn ISO 9001:2015 còn hiệu lực tại thời điểm đóng thầu.",
    quote:
      "Nhà thầu phải có hệ thống quản lý chất lượng đạt tiêu chuẩn ISO 9001:2015 còn hiệu lực tại thời điểm đóng thầu, kèm bản sao giấy chứng nhận hợp lệ.",
    threshold: "ISO 9001:2015 · còn hiệu lực đến 05/03/2027",
    page: 17,
    section: "Mục 2.1 – Điều kiện về năng lực hoạt động xây dựng",
    rule: { kind: "certificate", certType: "iso_9001", label: "Giấy chứng nhận ISO 9001:2015 còn hiệu lực", shortLabel: "Chứng nhận ISO 9001:2015" },
    extractionConfidence: 0.95,
  },
  {
    id: "d-03",
    code: "YC-03",
    level: "loai_truc_tiep",
    category: "phap_ly",
    title: "Tư cách hợp lệ và cam kết không bị cấm tham gia đấu thầu",
    content:
      "Nhà thầu độc lập về pháp lý, tài chính với bên mời thầu; không đang giải thể, phá sản; không bị cấm tham gia đấu thầu.",
    quote:
      "Nhà thầu phải độc lập về pháp lý và độc lập về tài chính với chủ đầu tư, bên mời thầu; không đang trong quá trình giải thể, phá sản; không bị cấm tham gia hoạt động đấu thầu.",
    page: 15,
    section: "Mục 2.1 – Điều kiện về tư cách hợp lệ",
    rule: { kind: "document", docKey: "legal_declaration", label: "Cam kết đủ điều kiện pháp lý" },
    extractionConfidence: 0.94,
  },
  {
    id: "d-04",
    code: "YC-04",
    level: "bat_buoc",
    category: "nhan_su",
    title: "02 kỹ sư giám sát kết cấu có chứng chỉ, ≥ 08 năm kinh nghiệm",
    content:
      "Bố trí tối thiểu 02 kỹ sư giám sát kết cấu có chứng chỉ hành nghề giám sát xây dựng và tối thiểu 08 năm kinh nghiệm.",
    quote:
      "Nhà thầu bố trí tối thiểu 02 (hai) kỹ sư giám sát kết cấu có chứng chỉ hành nghề hoạt động xây dựng về giám sát công trình dân dụng, có tối thiểu 08 (tám) năm kinh nghiệm.",
    threshold: "02 nhân sự · ≥ 08 năm · chứng chỉ hành nghề",
    page: 36,
    section: "Mục 2.3 – Yêu cầu về nhân sự chủ chốt",
    rule: { kind: "personnel", role: "Giám sát kết cấu", minCount: 2, minYears: 8, requiredCert: "giam_sat_ket_cau", certLabel: "Chứng chỉ hành nghề Giám sát kết cấu – Hạng I" },
    extractionConfidence: 0.9,
  },
  {
    id: "d-05",
    code: "YC-05",
    level: "bat_buoc",
    category: "nhan_su",
    title: "Giám đốc dự án hạng I, ≥ 15 năm kinh nghiệm",
    content:
      "Giám đốc dự án có chứng chỉ hành nghề hạng I và tối thiểu 15 năm kinh nghiệm quản lý dự án xây dựng.",
    quote:
      "Nhà thầu bố trí 01 (một) Giám đốc dự án có chứng chỉ hành nghề hoạt động xây dựng hạng I và tối thiểu 15 (mười lăm) năm kinh nghiệm.",
    threshold: "01 nhân sự · ≥ 15 năm · chứng chỉ hạng I",
    page: 34,
    section: "Mục 2.3 – Yêu cầu về nhân sự chủ chốt",
    rule: { kind: "personnel", role: "Giám đốc dự án", minCount: 1, minYears: 15, requiredCert: "giam_doc_du_an", certLabel: "Chứng chỉ hành nghề Giám đốc dự án – Hạng I" },
    extractionConfidence: 0.91,
  },
  {
    id: "d-06",
    code: "YC-06",
    level: "bat_buoc",
    category: "tai_chinh",
    title: "Doanh thu thuần năm 2025 tối thiểu 100 tỷ đồng",
    content: "Doanh thu thuần năm 2025 tối thiểu 100 tỷ đồng theo báo cáo tài chính đã kiểm toán.",
    quote:
      "Nhà thầu có doanh thu thuần năm 2025 tối thiểu 100.000.000.000 đồng theo báo cáo tài chính năm đã được kiểm toán.",
    threshold: "≥ 100 tỷ đồng · năm 2025",
    page: 28,
    section: "Mục 2.4 – Yêu cầu về tài chính",
    rule: { kind: "financial", metric: "revenue_year", year: 2025, minValue: 100_000_000_000, label: "Doanh thu thuần năm 2025" },
    extractionConfidence: 0.95,
  },
  {
    id: "d-07",
    code: "YC-07",
    level: "bat_buoc",
    category: "phap_ly",
    title: "Bảo đảm dự thầu 1% giá gói thầu bằng thư bảo lãnh",
    content:
      "Bảo đảm dự thầu bằng thư bảo lãnh ngân hàng trị giá 1.560.000.000 đồng, hiệu lực tối thiểu 30 ngày sau ngày đóng thầu.",
    quote:
      "Bảo đảm dự thầu bằng thư bảo lãnh của tổ chức tín dụng, giá trị 1.560.000.000 đồng (1% giá gói thầu), hiệu lực tối thiểu 30 ngày sau ngày đóng thầu.",
    threshold: "1.560.000.000 ₫ · hiệu lực ≥ 30 ngày",
    page: 12,
    section: "Mục 1.3 – Bảo đảm dự thầu",
    rule: { kind: "document", docKey: "bid_bond", label: "Bảo đảm dự thầu" },
    extractionConfidence: 0.92,
  },
  {
    id: "d-08",
    code: "YC-08",
    level: "cham_diem",
    category: "cham_diem",
    title: "Kinh nghiệm công trình y tế",
    content: "Tiêu chí kinh nghiệm thực hiện công trình y tế tương tự, tối đa 15 điểm.",
    quote:
      "Tiêu chí kinh nghiệm thực hiện công trình y tế tương tự: đánh giá số lượng, quy mô dự án bệnh viện, trung tâm y tế đã hoàn thành, tối đa 15 điểm.",
    threshold: "Tối đa 15 điểm",
    page: 48,
    section: "Mục 3.1 – Tiêu chí đánh giá về kỹ thuật",
    rule: { kind: "scoring", maxPoints: 15, estimate: 6, note: "Chưa có hợp đồng công trình y tế – ước tính 6/15 điểm." },
    extractionConfidence: 0.88,
  },
  {
    id: "d-09",
    code: "YC-09",
    level: "cham_diem",
    category: "cham_diem",
    title: "Hệ thống quản lý chất lượng và biện pháp PCCC",
    content: "Tiêu chí hệ thống quản lý chất lượng và biện pháp thi công PCCC, tối đa 10 điểm.",
    quote:
      "Tiêu chí hệ thống quản lý chất lượng và biện pháp thi công hệ thống phòng cháy chữa cháy: đánh giá hệ thống quản lý chất lượng áp dụng và giải pháp PCCC, tối đa 10 điểm.",
    threshold: "Tối đa 10 điểm",
    page: 49,
    section: "Mục 3.1 – Tiêu chí đánh giá về kỹ thuật",
    rule: { kind: "scoring", maxPoints: 10, estimate: 5, note: "Chứng nhận ISO 9001 đã hết hạn – ước tính 5/10 điểm." },
    extractionConfidence: 0.88,
  },
];

const REQS_E: Requirement[] = [
  {
    id: "e-01",
    code: "YC-01",
    level: "loai_truc_tiep",
    category: "nang_luc",
    title: "Chứng chỉ năng lực hạng II trở lên – công trình dân dụng",
    content:
      "Nhà thầu có chứng chỉ năng lực hoạt động xây dựng hạng II trở lên đối với công trình dân dụng, còn hiệu lực đến ngày đóng thầu.",
    quote:
      "Nhà thầu phải có chứng chỉ năng lực hoạt động xây dựng hạng II trở lên đối với công trình dân dụng, còn hiệu lực đến thời điểm đóng thầu.",
    threshold: "Hạng II trở lên",
    page: 8,
    section: "Mục 2.1 – Điều kiện về năng lực hoạt động xây dựng",
    rule: { kind: "certificate", certType: "dan_dung", minRank: 2, label: "Chứng chỉ năng lực hạng II trở lên – công trình dân dụng", shortLabel: "Chứng chỉ năng lực dân dụng hạng II trở lên" },
    extractionConfidence: 0.86,
    extractionNote: "Bản scan mờ, đã đối chiếu với ảnh trang 8.",
  },
  {
    id: "e-02",
    code: "YC-02",
    level: "loai_truc_tiep",
    category: "nang_luc",
    title: "Hợp đồng tương tự công trình dân dụng ≥ 15 tỷ trong 05 năm",
    content:
      "Nhà thầu có tối thiểu 01 hợp đồng tương tự công trình dân dụng, giá trị từ 15 tỷ đồng trở lên, thực hiện trong 05 năm gần nhất.",
    quote:
      "Nhà thầu có tối thiểu 01 (một) hợp đồng tương tự công trình dân dụng, giá trị hợp đồng từ 15.000.000.000 đồng trở lên, được thực hiện trong 05 (năm) năm gần nhất.",
    threshold: "≥ 01 hợp đồng · ≥ 15 tỷ · 05 năm",
    page: 9,
    section: "Mục 2.2 – Điều kiện về năng lực và kinh nghiệm",
    rule: { kind: "project", sector: "Dân dụng", minValue: 15_000_000_000, withinYears: 5, minCount: 1 },
    extractionConfidence: 0.82,
    extractionNote: "Trích xuất từ bản scan, đã hiệu đính thủ công.",
  },
  {
    id: "e-03",
    code: "YC-03",
    level: "loai_truc_tiep",
    category: "phap_ly",
    title: "Tư cách hợp lệ và cam kết không bị cấm tham gia đấu thầu",
    content:
      "Nhà thầu độc lập về pháp lý, tài chính với bên mời thầu; không đang giải thể, phá sản; không bị cấm tham gia đấu thầu.",
    quote:
      "Nhà thầu phải độc lập về pháp lý và độc lập về tài chính với chủ đầu tư, bên mời thầu; không đang trong quá trình giải thể, phá sản; không bị cấm tham gia hoạt động đấu thầu.",
    page: 7,
    section: "Mục 2.1 – Điều kiện về tư cách hợp lệ",
    rule: { kind: "document", docKey: "legal_declaration", label: "Cam kết đủ điều kiện pháp lý" },
    extractionConfidence: 0.9,
  },
  {
    id: "e-04",
    code: "YC-04",
    level: "bat_buoc",
    category: "tai_chinh",
    title: "Doanh thu thuần năm 2025 tối thiểu 30 tỷ đồng",
    content: "Doanh thu thuần năm 2025 tối thiểu 30 tỷ đồng.",
    quote:
      "Nhà thầu có doanh thu thuần năm 2025 tối thiểu 30.000.000.000 đồng theo báo cáo tài chính đã kiểm toán.",
    threshold: "≥ 30 tỷ đồng · năm 2025",
    page: 18,
    section: "Mục 2.4 – Yêu cầu về tài chính",
    rule: { kind: "financial", metric: "revenue_year", year: 2025, minValue: 30_000_000_000, label: "Doanh thu thuần năm 2025" },
    extractionConfidence: 0.88,
  },
  {
    id: "e-05",
    code: "YC-05",
    level: "bat_buoc",
    category: "phap_ly",
    title: "Bảo đảm dự thầu 1% giá gói thầu",
    content:
      "Bảo đảm dự thầu bằng thư bảo lãnh ngân hàng, trị giá khoảng 278.000.000 đồng (1% giá gói thầu).",
    quote:
      "Bảo đảm dự thầu bằng thư bảo lãnh của tổ chức tín dụng, giá trị bằng 1% giá gói thầu, hiệu lực tối thiểu 30 ngày sau ngày đóng thầu.",
    threshold: "≈ 278.000.000 ₫ · hiệu lực ≥ 30 ngày",
    page: 6,
    section: "Mục 1.3 – Bảo đảm dự thầu",
    rule: { kind: "document", docKey: "bid_bond", label: "Bảo đảm dự thầu" },
    extractionConfidence: 0.71,
    extractionNote: "Số tiền trong bản scan bị mờ; giá trị được tính theo tỷ lệ 1%.",
  },
  {
    id: "e-06",
    code: "YC-06",
    level: "bat_buoc",
    category: "nhan_su",
    title: "Yêu cầu về nhân sự chủ chốt (Mục 3.4) – chưa đọc được đầy đủ",
    content:
      "Mục yêu cầu về nhân sự chủ chốt tại trang 21–22 không được trích xuất đầy đủ do bản scan chất lượng thấp.",
    quote:
      "Nhà thầu bố trí nhân sự chủ chốt đáp ứng yêu cầu về kinh nghiệm và chứng chỉ hành nghề theo quy định tại Mục 3.4 [...nội dung không nhận dạng được...].",
    page: 21,
    section: "Mục 2.3 – Yêu cầu về nhân sự chủ chốt",
    rule: {
      kind: "manual",
      status: "chua_chac",
      evidence: "Không đọc được nội dung tại trang 21–22 (độ tin cậy OCR 42%).",
      explanation:
        "Bản scan quá mờ để xác định số lượng và tiêu chuẩn nhân sự chủ chốt. Cần đối chiếu bản gốc hoặc đề nghị bên mời thầu làm rõ trước khi kết luận.",
    },
    extractionConfidence: 0.42,
    extractionNote: "OCR độ tin cậy thấp – cần người xác nhận.",
  },
  {
    id: "e-07",
    code: "YC-07",
    level: "bat_buoc",
    category: "phap_ly",
    title: "Giấy ủy quyền của người đại diện – không xác định được có bắt buộc",
    content:
      "Nội dung về giấy ủy quyền tại trang 22 bị mờ, chưa xác định được có bắt buộc nộp hay không.",
    quote:
      "Trường hợp người ký hồ sơ dự thầu không phải là người đại diện theo pháp luật, nhà thầu phải nộp giấy ủy quyền [...không nhận dạng được...].",
    page: 22,
    section: "Mục 1.1 – Hồ sơ dự thầu và giấy ủy quyền",
    rule: {
      kind: "manual",
      status: "chua_chac",
      evidence: "Nội dung tại trang 22 chỉ đọc được khoảng 40% – chưa xác định được yêu cầu cụ thể.",
      explanation:
        "Nếu người ký hồ sơ là người đại diện theo pháp luật, yêu cầu này có thể không áp dụng. Cần kiểm tra bản gốc để xác nhận.",
    },
    extractionConfidence: 0.38,
    extractionNote: "OCR độ tin cậy thấp – cần người xác nhận.",
  },
  {
    id: "e-08",
    code: "YC-08",
    level: "bat_buoc",
    category: "phap_ly",
    title: "Cam kết tiến độ và bảo đảm thực hiện hợp đồng – nội dung bị mờ",
    content:
      "Yêu cầu về cam kết tiến độ và bảo đảm thực hiện hợp đồng tại trang 25 bị mờ, chưa trích xuất được ngưỡng cụ thể.",
    quote:
      "Nhà thầu cam kết tiến độ thi công và mức bảo đảm thực hiện hợp đồng [...nội dung không nhận dạng được...] theo quy định tại Mục 1.5.",
    page: 25,
    section: "Mục 1.5 – Bảo đảm thực hiện hợp đồng",
    rule: {
      kind: "manual",
      status: "chua_chac",
      evidence: "Nội dung tại trang 25 không đọc được ngưỡng cụ thể (độ tin cậy OCR 47%).",
      explanation:
        "Cần đối chiếu bản gốc để xác định mức bảo đảm thực hiện hợp đồng và yêu cầu về tiến độ. Thông thường mức bảo đảm từ 2% đến 3% giá hợp đồng.",
    },
    extractionConfidence: 0.47,
    extractionNote: "OCR độ tin cậy thấp – cần người xác nhận.",
  },
  {
    id: "e-09",
    code: "YC-09",
    level: "cham_diem",
    category: "cham_diem",
    title: "Ưu tiên sử dụng lao động địa phương",
    content:
      "Tiêu chí ưu tiên nhà thầu cam kết sử dụng lao động địa phương, tối đa 5 điểm. Nội dung bị mờ.",
    quote:
      "Ưu tiên nhà thầu cam kết sử dụng lao động tại địa phương [...không nhận dạng được...] tối đa 05 điểm.",
    threshold: "Tối đa 5 điểm",
    page: 29,
    section: "Mục 3.2 – Tiêu chí đánh giá khác",
    rule: {
      kind: "scoring",
      maxPoints: 5,
      estimate: 0,
      status: "chua_chac",
      note: "Chưa đọc được đầy đủ nội dung tiêu chí; chưa có cam kết tương ứng trong hồ sơ.",
    },
    extractionConfidence: 0.66,
    extractionNote: "Bản scan mờ.",
  },
];

/* ------------------------------------------------------------------ */
/* Tenders                                                            */
/* ------------------------------------------------------------------ */

const CHECKLIST_PENDING = (amount: string): TenderChecklistItem => ({
  status: "pending",
  note: "Chưa phát hành thư bảo lãnh cho gói thầu này.",
  evidence: `Còn hạn mức bảo lãnh trống 21,8 tỷ đồng tại BIDV – đủ cho giá trị ${amount}.`,
});

function makeTender(
  base: Omit<Tender, "hsmt" | "overrides" | "fixes">,
  hsmtInput: HsmtInput,
): Tender {
  return {
    ...base,
    hsmt: buildHsmt(hsmtInput, base.requirements),
    overrides: {},
    fixes: [],
  };
}

export const SEED_TENDERS: Tender[] = [
  makeTender(
    {
      id: "t-a",
      code: "IB2601-0457",
      name: "Gói thầu số 01: Xây dựng Trường THCS Vĩnh Phúc – Khối nhà học 5 tầng và hạ tầng kỹ thuật",
      shortName: "Trường THCS Vĩnh Phúc – khối nhà học 5 tầng",
      investor: "Ban Quản lý dự án Đầu tư xây dựng huyện Vĩnh Tường",
      sector: "Dân dụng",
      field: "Giáo dục",
      value: 64_500_000_000,
      location: "Xã Vĩnh Tường, tỉnh Vĩnh Phúc",
      province: "Vĩnh Phúc",
      deadline: "2027-01-28T09:00:00+07:00",
      publishedAt: "2026-12-08",
      selectionMethod: "Đấu thầu rộng rãi trong nước",
      contractDuration: "540 ngày",
      bidBondPercent: 1,
      summary:
        "Xây dựng khối nhà học 5 tầng gồm 30 phòng học và khối hiệu bộ, tổng diện tích sàn 9.480 m², kèm hạ tầng kỹ thuật, sân thể thao và hàng rào. Nguồn vốn ngân sách huyện; tiến độ yêu cầu 540 ngày.",
      estimatedEffort: "18 ngày-người · 2 nhân sự chủ chốt · 01 tổ chuyên gia kỹ thuật",
      fileName: "HSMT_IB2601-0457_TruongTHCSVinhPhuc.pdf",
      fileSize: 8_420_000,
      totalPages: 128,
      status: "hoan_thanh",
      source: "demo",
      requirements: REQS_A,
      analysesCount: 1,
      analyzedAt: "2026-12-26T08:40:00+07:00",
      createdAt: "2026-12-24T10:15:00+07:00",
      checklist: {
        bid_bond: {
          status: "ready",
          note: "Thư bảo lãnh số 128/BL-BIDV ngày 22/12/2026.",
          evidence:
            "Giá trị 645.000.000 đồng (1% giá gói thầu); hiệu lực đến 28/02/2027, sau ngày đóng thầu 31 ngày.",
          expiryDate: "2027-02-28",
        },
      },
    },
    {
      code: "IB2601-0457",
      name: "Gói thầu số 01: Xây dựng Trường THCS Vĩnh Phúc – Khối nhà học 5 tầng và hạ tầng kỹ thuật",
      investor: "Ban Quản lý dự án Đầu tư xây dựng huyện Vĩnh Tường",
      value: 64_500_000_000,
      deadline: "2027-01-28T09:00:00+07:00",
      selectionMethod: "Đấu thầu rộng rãi trong nước",
      contractDuration: "540 ngày",
      fileName: "HSMT_IB2601-0457_TruongTHCSVinhPhuc.pdf",
      totalPages: 128,
    },
  ),
  makeTender(
    {
      id: "t-b",
      code: "IB2601-0582",
      name: "Gói thầu số 02: Nhà máy sản xuất cấu kiện bê tông đúc sẵn Bình Xuyên – Phân kỳ 2",
      shortName: "Nhà máy cấu kiện bê tông Bình Xuyên – phân kỳ 2",
      investor: "Công ty TNHH Đầu tư Hạ tầng Cao Phong",
      sector: "Công nghiệp",
      field: "Nhà xưởng công nghiệp",
      value: 89_000_000_000,
      location: "KCN Bá Thiên, huyện Bình Xuyên, tỉnh Vĩnh Phúc",
      province: "Vĩnh Phúc",
      deadline: "2027-02-12T09:00:00+07:00",
      publishedAt: "2026-12-15",
      selectionMethod: "Đấu thầu rộng rãi trong nước",
      contractDuration: "420 ngày",
      bidBondPercent: 1,
      summary:
        "Nhà xưởng tiền chế nhịp 30 m, diện tích 14.200 m², nền đường bê tông, trạm biến áp 1.250 kVA, hệ thống PCCC và hạ tầng khu công nghiệp.",
      estimatedEffort: "22 ngày-người · 03 nhân sự chủ chốt · 01 đối tác liên danh dự kiến",
      fileName: "HSMT_IB2601-0582_NhaMayBinhXuyen.pdf",
      fileSize: 6_210_000,
      totalPages: 96,
      status: "hoan_thanh",
      source: "demo",
      requirements: REQS_B,
      analysesCount: 1,
      analyzedAt: "2026-12-26T08:41:00+07:00",
      createdAt: "2026-12-24T10:22:00+07:00",
      checklist: { bid_bond: CHECKLIST_PENDING("890 triệu đồng") },
    },
    {
      code: "IB2601-0582",
      name: "Gói thầu số 02: Nhà máy sản xuất cấu kiện bê tông đúc sẵn Bình Xuyên – Phân kỳ 2",
      investor: "Công ty TNHH Đầu tư Hạ tầng Cao Phong",
      value: 89_000_000_000,
      deadline: "2027-02-12T09:00:00+07:00",
      selectionMethod: "Đấu thầu rộng rãi trong nước",
      contractDuration: "420 ngày",
      fileName: "HSMT_IB2601-0582_NhaMayBinhXuyen.pdf",
      totalPages: 96,
    },
  ),
  makeTender(
    {
      id: "t-c",
      code: "IB2601-0619",
      name: "Gói thầu số 01: Xây dựng cầu Bến Châu và đường đầu cầu (Km0+000 – Km1+250)",
      shortName: "Cầu Bến Châu và đường đầu cầu",
      investor: "Ban Quản lý dự án Đầu tư xây dựng công trình giao thông tỉnh Vĩnh Phúc",
      sector: "Giao thông",
      field: "Cầu đường bộ",
      value: 118_000_000_000,
      location: "Huyện Lập Thạch, tỉnh Vĩnh Phúc",
      province: "Vĩnh Phúc",
      deadline: "2027-02-10T09:00:00+07:00",
      publishedAt: "2026-12-10",
      selectionMethod: "Đấu thầu rộng rãi trong nước",
      contractDuration: "600 ngày",
      bidBondPercent: 1,
      summary:
        "Cầu dầm bê tông cốt thép dự ứng lực 5 nhịp, chiều dài 186 m, tải trọng thiết kế HL93; đường đầu cầu cấp III đồng bằng dài 1,25 km và hệ thống thoát nước.",
      estimatedEffort: "26 ngày-người · 03 nhân sự chủ chốt · thiết bị thi công cầu chuyên dụng",
      fileName: "HSMT_IB2601-0619_CauBenChau.pdf",
      fileSize: 9_850_000,
      totalPages: 142,
      status: "hoan_thanh",
      source: "demo",
      requirements: REQS_C,
      analysesCount: 1,
      analyzedAt: "2026-12-26T08:42:00+07:00",
      createdAt: "2026-12-24T10:30:00+07:00",
      checklist: { bid_bond: CHECKLIST_PENDING("1.180 triệu đồng") },
    },
    {
      code: "IB2601-0619",
      name: "Gói thầu số 01: Xây dựng cầu Bến Châu và đường đầu cầu (Km0+000 – Km1+250)",
      investor: "Ban Quản lý dự án Đầu tư xây dựng công trình giao thông tỉnh Vĩnh Phúc",
      value: 118_000_000_000,
      deadline: "2027-02-10T09:00:00+07:00",
      selectionMethod: "Đấu thầu rộng rãi trong nước",
      contractDuration: "600 ngày",
      fileName: "HSMT_IB2601-0619_CauBenChau.pdf",
      totalPages: 142,
    },
  ),
  makeTender(
    {
      id: "t-d",
      code: "IB2601-0703",
      name: "Gói thầu số 03: Bệnh viện đa khoa khu vực Vĩnh Yên – Khối nhà điều trị 6 tầng và hạ tầng kỹ thuật",
      shortName: "Bệnh viện đa khoa khu vực – khối nhà điều trị 6 tầng",
      investor: "Ban Quản lý dự án Đầu tư xây dựng công trình y tế tỉnh Vĩnh Phúc",
      sector: "Dân dụng",
      field: "Y tế",
      value: 156_000_000_000,
      location: "Phường Đống Đa, thành phố Vĩnh Yên, tỉnh Vĩnh Phúc",
      province: "Vĩnh Phúc",
      deadline: "2027-03-05T09:00:00+07:00",
      publishedAt: "2026-12-18",
      selectionMethod: "Đấu thầu rộng rãi trong nước",
      contractDuration: "720 ngày",
      bidBondPercent: 1,
      summary:
        "Khối nhà điều trị 6 tầng quy mô 300 giường, diện tích sàn 18.600 m²; bao gồm hệ thống khí y tế, thang máy, PCCC và trạm xử lý nước thải y tế.",
      estimatedEffort: "34 ngày-người · 04 nhân sự chủ chốt · hồ sơ năng lực bổ sung",
      fileName: "HSMT_IB2601-0703_BenhVienVinhYen.pdf",
      fileSize: 12_400_000,
      totalPages: 186,
      status: "hoan_thanh",
      source: "demo",
      requirements: REQS_D,
      analysesCount: 1,
      analyzedAt: "2026-12-26T08:43:00+07:00",
      createdAt: "2026-12-24T10:38:00+07:00",
      checklist: { bid_bond: CHECKLIST_PENDING("1.560 triệu đồng") },
    },
    {
      code: "IB2601-0703",
      name: "Gói thầu số 03: Bệnh viện đa khoa khu vực Vĩnh Yên – Khối nhà điều trị 6 tầng và hạ tầng kỹ thuật",
      investor: "Ban Quản lý dự án Đầu tư xây dựng công trình y tế tỉnh Vĩnh Phúc",
      value: 156_000_000_000,
      deadline: "2027-03-05T09:00:00+07:00",
      selectionMethod: "Đấu thầu rộng rãi trong nước",
      contractDuration: "720 ngày",
      fileName: "HSMT_IB2601-0703_BenhVienVinhYen.pdf",
      totalPages: 186,
    },
  ),
  makeTender(
    {
      id: "t-e",
      code: "IB2601-0655",
      name: "Gói thầu số 01: Cải tạo, nâng cấp Trung tâm Văn hóa – Thể thao thành phố Vĩnh Yên",
      shortName: "Cải tạo Trung tâm Văn hóa – Thể thao Vĩnh Yên",
      investor: "Ban Quản lý dự án Đầu tư xây dựng thành phố Vĩnh Yên",
      sector: "Dân dụng",
      field: "Văn hóa – Thể thao",
      value: 27_800_000_000,
      location: "Phường Liên Bảo, thành phố Vĩnh Yên, tỉnh Vĩnh Phúc",
      province: "Vĩnh Phúc",
      deadline: "2027-02-20T09:00:00+07:00",
      publishedAt: "2026-12-20",
      selectionMethod: "Đấu thầu rộng rãi trong nước",
      contractDuration: "300 ngày",
      bidBondPercent: 1,
      isScan: true,
      summary:
        "Cải tạo nhà thi đấu hiện hữu 2.400 m²: thay mái, sân thể thao, hệ thống âm thanh – chiếu sáng và khu phụ trợ. Hồ sơ mời thầu là bản scan chất lượng trung bình, một số trang bị mờ.",
      estimatedEffort: "09 ngày-người · 01 nhân sự chủ chốt · cần xác minh bản gốc HSMT",
      fileName: "HSMT_IB2601-0655_TTVHTheThao_scan.pdf",
      fileSize: 14_800_000,
      totalPages: 64,
      status: "hoan_thanh",
      source: "demo",
      requirements: REQS_E,
      analysesCount: 1,
      analyzedAt: "2026-12-26T08:44:00+07:00",
      createdAt: "2026-12-24T10:45:00+07:00",
      checklist: { bid_bond: CHECKLIST_PENDING("278 triệu đồng") },
    },
    {
      code: "IB2601-0655",
      name: "Gói thầu số 01: Cải tạo, nâng cấp Trung tâm Văn hóa – Thể thao thành phố Vĩnh Yên",
      investor: "Ban Quản lý dự án Đầu tư xây dựng thành phố Vĩnh Yên",
      value: 27_800_000_000,
      deadline: "2027-02-20T09:00:00+07:00",
      selectionMethod: "Đấu thầu rộng rãi trong nước",
      contractDuration: "300 ngày",
      fileName: "HSMT_IB2601-0655_TTVHTheThao_scan.pdf",
      totalPages: 64,
      isScan: true,
    },
  ),
];

/* ------------------------------------------------------------------ */
/* Generic requirement set for tenders uploaded or added by the user  */
/* ------------------------------------------------------------------ */

export function buildGenericRequirements(tender: {
  id: string;
  deadline: string;
  value: number;
  sector: Tender["sector"];
}): Requirement[] {
  const id = tender.id;
  const minRank = tender.sector === "Dân dụng" ? 2 : 2;
  const certLabelBySector: Record<Tender["sector"], { label: string; shortLabel: string; certType: "dan_dung" | "cong_nghiep" | "giao_thong" }> = {
    "Dân dụng": { label: "Chứng chỉ năng lực hạng II trở lên – công trình dân dụng", shortLabel: "Chứng chỉ năng lực dân dụng hạng II trở lên", certType: "dan_dung" },
    "Công nghiệp": { label: "Chứng chỉ năng lực hạng II trở lên – công trình công nghiệp", shortLabel: "Chứng chỉ năng lực công nghiệp hạng II trở lên", certType: "cong_nghiep" },
    "Giao thông": { label: "Chứng chỉ năng lực hạng II trở lên – công trình giao thông", shortLabel: "Chứng chỉ năng lực giao thông hạng II trở lên", certType: "giao_thong" },
  };
  const cert = certLabelBySector[tender.sector];
  const projectThreshold = Math.max(15_000_000_000, Math.round((tender.value * 0.45) / 1_000_000_000) * 1_000_000_000);
  const revenueThreshold = Math.max(30_000_000_000, Math.round((tender.value * 0.8) / 1_000_000_000) * 1_000_000_000);
  const bondValue = Math.round(tender.value * 0.01);

  return [
    {
      id: `${id}-01`,
      code: "YC-01",
      level: "loai_truc_tiep",
      category: "nang_luc",
      title: cert.shortLabel,
      content: `Nhà thầu có chứng chỉ năng lực hoạt động xây dựng hạng II trở lên đối với ${CERT_TYPE_LABEL_BY_SECTOR[tender.sector]}, còn hiệu lực tại thời điểm đóng thầu.`,
      quote: `Nhà thầu phải có chứng chỉ năng lực hoạt động xây dựng hạng II trở lên đối với ${CERT_TYPE_LABEL_BY_SECTOR[tender.sector]}, còn hiệu lực đến thời điểm đóng thầu.`,
      threshold: `Hạng II trở lên · còn hiệu lực đến ${fmtDeadline(tender.deadline).split(" · ")[0]}`,
      page: 11,
      section: "Mục 2.1 – Điều kiện về năng lực hoạt động xây dựng",
      rule: { kind: "certificate", certType: cert.certType, minRank, label: cert.label, shortLabel: cert.shortLabel },
      extractionConfidence: 0.9,
    },
    {
      id: `${id}-02`,
      code: "YC-02",
      level: "loai_truc_tiep",
      category: "phap_ly",
      title: "Tư cách hợp lệ và cam kết không bị cấm tham gia đấu thầu",
      content:
        "Nhà thầu độc lập về pháp lý, tài chính với bên mời thầu; không đang giải thể, phá sản; không bị cấm tham gia đấu thầu.",
      quote:
        "Nhà thầu phải độc lập về pháp lý và độc lập về tài chính với chủ đầu tư, bên mời thầu; không đang trong quá trình giải thể, phá sản; không bị cấm tham gia hoạt động đấu thầu.",
      page: 9,
      section: "Mục 2.1 – Điều kiện về tư cách hợp lệ",
      rule: { kind: "document", docKey: "legal_declaration", label: "Cam kết đủ điều kiện pháp lý" },
      extractionConfidence: 0.92,
    },
    {
      id: `${id}-03`,
      code: "YC-03",
      level: "loai_truc_tiep",
      category: "nang_luc",
      title: `Hợp đồng tương tự ${CERT_TYPE_LABEL_BY_SECTOR[tender.sector]} ≥ ${fmtTY(projectThreshold, 0)}`,
      content: `Nhà thầu có tối thiểu 01 hợp đồng tương tự ${CERT_TYPE_LABEL_BY_SECTOR[tender.sector]}, giá trị từ ${fmtTY(projectThreshold, 0)} đồng trở lên, trong 05 năm gần nhất.`,
      quote: `Nhà thầu có tối thiểu 01 (một) hợp đồng tương tự ${CERT_TYPE_LABEL_BY_SECTOR[tender.sector]}, giá trị hợp đồng từ ${projectThreshold.toLocaleString("vi-VN")} đồng trở lên, được thực hiện trong 05 (năm) năm gần nhất.`,
      threshold: `≥ 01 hợp đồng · ≥ ${fmtTY(projectThreshold, 0)} · 05 năm`,
      page: 12,
      section: "Mục 2.2 – Điều kiện về năng lực và kinh nghiệm",
      rule: { kind: "project", sector: tender.sector, minValue: projectThreshold, withinYears: 5, minCount: 1 },
      extractionConfidence: 0.88,
    },
    {
      id: `${id}-04`,
      code: "YC-04",
      level: "bat_buoc",
      category: "tai_chinh",
      title: `Doanh thu thuần năm gần nhất ≥ ${fmtTY(revenueThreshold, 0)}`,
      content: `Nhà thầu có doanh thu thuần năm gần nhất tối thiểu ${fmtTY(revenueThreshold, 0)} đồng.`,
      quote: `Nhà thầu có doanh thu thuần của năm gần nhất tối thiểu ${revenueThreshold.toLocaleString("vi-VN")} đồng theo báo cáo tài chính đã kiểm toán.`,
      threshold: `≥ ${fmtTY(revenueThreshold, 0)} · năm gần nhất`,
      page: 22,
      section: "Mục 2.4 – Yêu cầu về tài chính",
      rule: { kind: "financial", metric: "revenue_year", year: 2025, minValue: revenueThreshold, label: "Doanh thu thuần năm gần nhất" },
      extractionConfidence: 0.9,
    },
    {
      id: `${id}-05`,
      code: "YC-05",
      level: "bat_buoc",
      category: "nhan_su",
      title: "Chỉ huy trưởng công trình ≥ 08 năm kinh nghiệm",
      content: "Bố trí Chỉ huy trưởng công trình có tối thiểu 08 năm kinh nghiệm thi công công trình tương tự.",
      quote:
        "Nhà thầu bố trí tối thiểu 01 (một) Chỉ huy trưởng công trình có tối thiểu 08 (tám) năm kinh nghiệm thi công công trình tương tự.",
      threshold: "01 nhân sự · ≥ 08 năm",
      page: 30,
      section: "Mục 2.3 – Yêu cầu về nhân sự chủ chốt",
      rule: { kind: "personnel", role: "Chỉ huy trưởng", minCount: 1, minYears: 8 },
      extractionConfidence: 0.87,
    },
    {
      id: `${id}-06`,
      code: "YC-06",
      level: "bat_buoc",
      category: "phap_ly",
      title: `Bảo đảm dự thầu 1% giá gói thầu (${bondValue.toLocaleString("vi-VN")} ₫)`,
      content: `Bảo đảm dự thầu bằng thư bảo lãnh ngân hàng trị giá ${bondValue.toLocaleString("vi-VN")} đồng, hiệu lực tối thiểu 30 ngày sau ngày đóng thầu.`,
      quote: `Bảo đảm dự thầu bằng thư bảo lãnh của tổ chức tín dụng, giá trị ${bondValue.toLocaleString("vi-VN")} đồng (1% giá gói thầu), hiệu lực tối thiểu 30 ngày sau ngày đóng thầu.`,
      threshold: `${bondValue.toLocaleString("vi-VN")} ₫ · hiệu lực ≥ 30 ngày`,
      page: 8,
      section: "Mục 1.3 – Bảo đảm dự thầu",
      rule: { kind: "document", docKey: "bid_bond", label: "Bảo đảm dự thầu" },
      extractionConfidence: 0.9,
    },
    {
      id: `${id}-07`,
      code: "YC-07",
      level: "cham_diem",
      category: "cham_diem",
      title: "Kinh nghiệm thực hiện công trình tương tự",
      content: "Tiêu chí chấm điểm về kinh nghiệm thực hiện công trình tương tự, tối đa 10 điểm.",
      quote:
        "Tiêu chí kinh nghiệm thực hiện công trình tương tự: đánh giá số lượng và quy mô hợp đồng tương tự đã hoàn thành, tối đa 10 điểm.",
      threshold: "Tối đa 10 điểm",
      page: 38,
      section: "Mục 3.1 – Tiêu chí đánh giá về kỹ thuật",
      rule: { kind: "scoring", maxPoints: 10, estimate: 8, note: "Ước tính từ số hợp đồng tương tự trong hồ sơ năng lực – 8/10 điểm." },
      extractionConfidence: 0.85,
    },
  ];
}

const CERT_TYPE_LABEL_BY_SECTOR: Record<Tender["sector"], string> = {
  "Dân dụng": "công trình dân dụng",
  "Công nghiệp": "công trình công nghiệp",
  "Giao thông": "công trình giao thông (cầu, đường bộ)",
};
