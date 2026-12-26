export type Sector = "Dân dụng" | "Công nghiệp" | "Giao thông";
export type RequirementLevel = "loai_truc_tiep" | "bat_buoc" | "cham_diem";
export type RequirementCategory =
  | "nang_luc"
  | "nhan_su"
  | "tai_chinh"
  | "phap_ly"
  | "cham_diem";
export type Status = "dat" | "khong_dat" | "chua_chac";
export type Verdict = Status;
export type AnalysisStatus =
  | "cho_phan_tich"
  | "dang_phan_tich"
  | "hoan_thanh"
  | "loi";
export type Advisory = "bid" | "conditional" | "no_bid";
export type CertType = "dan_dung" | "cong_nghiep" | "giao_thong" | "iso_9001";
export type PersonCertType =
  | "chi_huy_truong_dan_dung"
  | "hanh_nghe_mep"
  | "giam_sat_ket_cau"
  | "giam_doc_du_an"
  | "chi_huy_truong_cau";
export type DocStatus = "valid" | "expired" | "pending" | "missing";
export type DecisionType = "bid" | "conditional_bid" | "no_bid";
export type ProjectRole = "Tổng thầu" | "Thành viên liên danh" | "Nhà thầu phụ";

export interface Project {
  id: string;
  name: string;
  client: string;
  location: string;
  value: number;
  startYear: number;
  endYear?: number;
  role: ProjectRole;
  sector: Sector;
  grade?: string;
  status: "Hoàn thành" | "Đang thực hiện";
  documents: string[];
  verified: boolean;
  note?: string;
}

export interface Certificate {
  id: string;
  name: string;
  type: CertType;
  rank?: number;
  number: string;
  issuer: string;
  issuedDate: string;
  expiryDate: string;
  verified: boolean;
  file?: string;
  note?: string;
}

export interface PersonCert {
  type: PersonCertType;
  name: string;
  number?: string;
  issuedDate?: string;
  expiryDate?: string;
  verified: boolean;
}

export interface Personnel {
  id: string;
  name: string;
  role: string;
  yearsExperience: number;
  certificate: PersonCert | null;
  note?: string;
}

export interface Partner {
  id: string;
  name: string;
  field: string;
  region: string;
  relationship: string;
  note: string;
  contact: string;
  projects: Project[];
  certificates: Certificate[];
  personnel: Personnel[];
}

export interface FinancialYear {
  year: number;
  revenue: number;
  profit: number;
  totalAssets: number;
  equity: number;
  quickRatio: number;
}

export interface CompanyDocument {
  key: string;
  name: string;
  status: DocStatus;
  note: string;
  number?: string;
  issuedDate?: string;
  expiryDate?: string;
  file?: string;
}

export interface Company {
  name: string;
  shortName: string;
  taxCode: string;
  field: string;
  region: string;
  foundedYear: number;
  employees: number;
  charterCapital: number;
  representative: string;
  description: string;
  financials: FinancialYear[];
  credit: { bank: string; limit: number; note: string };
  projects: Project[];
  certificates: Certificate[];
  personnel: Personnel[];
  partners: Partner[];
  documents: CompanyDocument[];
}

export type Rule =
  | {
      kind: "project";
      sector?: Sector;
      minValue: number;
      withinYears: number;
      minCount: number;
      role?: ProjectRole;
    }
  | {
      kind: "certificate";
      certType: CertType;
      minRank?: number;
      label: string;
      shortLabel: string;
    }
  | {
      kind: "personnel";
      role: string;
      minCount: number;
      minYears?: number;
      requiredCert?: PersonCertType;
      certLabel?: string;
    }
  | {
      kind: "financial";
      metric: "revenue_year" | "revenue_avg" | "quick_ratio" | "equity";
      minValue: number;
      year?: number;
      years?: number;
      label: string;
    }
  | { kind: "document"; docKey: string; label: string }
  | {
      kind: "scoring";
      maxPoints: number;
      estimate: number;
      status?: Status;
      note: string;
    }
  | { kind: "manual"; status: Status; evidence: string; explanation: string };

export interface Requirement {
  id: string;
  code: string;
  level: RequirementLevel;
  category: RequirementCategory;
  title: string;
  content: string;
  quote: string;
  threshold?: string;
  page: number;
  section: string;
  rule: Rule;
  extractionConfidence: number;
  extractionNote?: string;
}

export interface HsmtBlock {
  kind: "p" | "quote" | "table";
  text?: string;
  headers?: string[];
  rows?: string[][];
  reqIds?: string[];
}

export interface HsmtPage {
  page: number;
  heading: string;
  blocks: HsmtBlock[];
}

export interface HsmtDocument {
  fileName: string;
  totalPages: number;
  pages: HsmtPage[];
  isScan?: boolean;
}

export interface TenderChecklistItem {
  status: "ready" | "pending" | "missing" | "expired";
  note: string;
  evidence?: string;
  expiryDate?: string;
}

export interface RequirementOverride {
  status: Status;
  note: string;
  at: string;
  by: string;
}

export interface AppliedFix {
  id: string;
  title: string;
  at: string;
}

export interface Tender {
  id: string;
  code: string;
  name: string;
  shortName: string;
  investor: string;
  sector: Sector;
  field: string;
  value: number;
  location: string;
  province: string;
  deadline: string;
  publishedAt: string;
  selectionMethod: string;
  contractDuration: string;
  bidBondPercent: number;
  summary: string;
  estimatedEffort: string;
  fileName: string;
  fileSize: number;
  totalPages: number;
  isScan?: boolean;
  status: AnalysisStatus;
  error?: string;
  source: "demo" | "upload" | "manual";
  requirements: Requirement[];
  hsmt: HsmtDocument;
  checklist: Record<string, TenderChecklistItem>;
  overrides: Record<string, RequirementOverride>;
  fixes: AppliedFix[];
  analysesCount: number;
  analyzedAt?: string;
  createdAt: string;
  decision?: DecisionRecord;
}

export interface JointVenture {
  id: string;
  tenderId: string;
  partnerId: string;
  note: string;
  createdAt: string;
}

export interface DecisionRecord {
  id: string;
  tenderId: string;
  decision: DecisionType;
  note: string;
  at: string;
  by: string;
  fitAt: number;
  verdictAt: Verdict;
  advisoryAt: Advisory;
}

export interface HistoryEntry {
  id: string;
  at: string;
  tenderId: string;
  tenderCode: string;
  tenderName: string;
  kind: "initial" | "reevaluate" | "fix";
  actor: string;
  verdictBefore: Verdict | null;
  verdictAfter: Verdict;
  fitBefore: number | null;
  fitAfter: number;
  eligibilityAfter: number;
  note?: string;
}

export interface ActivityEntry {
  id: string;
  at: string;
  kind: "fix" | "profile" | "decision" | "analysis" | "system";
  title: string;
  detail?: string;
  tenderId?: string;
}

export interface Settings {
  defaultProvince: string;
  certWarningDays: number;
  deadlineReminderDays: number;
  ocrEnabled: boolean;
  verifyNumbers: boolean;
  humanApprovalRequired: boolean;
  reportIncludeEvidence: boolean;
  reportIncludeGaps: boolean;
  reportIncludeCitations: boolean;
  autoAnalyzeOnUpload: boolean;
  notifyCertExpiry: boolean;
  notifyDeadline: boolean;
  notifyWeeklyDigest: boolean;
  aiModel: string;
}

export interface BidPilotState {
  company: Company;
  tenders: Tender[];
  jointVentures: JointVenture[];
  decisions: DecisionRecord[];
  history: HistoryEntry[];
  activity: ActivityEntry[];
  settings: Settings;
}

/* ---------- Engine output ---------- */

export interface EvidenceRef {
  kind:
    | "project"
    | "certificate"
    | "personnel"
    | "financial"
    | "document"
    | "partner";
  label: string;
  detail: string;
  partner?: string;
}

export interface RequirementResult {
  requirement: Requirement;
  status: Status;
  confidence: number;
  evidence: string;
  explanation: string;
  refs: EvidenceRef[];
  gapTitle?: string;
  gapCause?: string;
  scoreEstimate?: { value: number; max: number };
  humanVerified?: boolean;
  overrideNote?: string;
}

export interface FixActionMap {
  verify_person_cert: {
    type: "verify_person_cert";
    tenderId: string;
    personId: string;
    certType: PersonCertType;
    certName: string;
    expiryDate: string;
    number?: string;
  };
  renew_certificate: {
    type: "renew_certificate";
    tenderId: string;
    certId: string;
    newExpiry: string;
    note?: string;
  };
  add_personnel: {
    type: "add_personnel";
    tenderId: string;
    person: Personnel;
  };
  add_certificate: {
    type: "add_certificate";
    tenderId: string;
    certificate: Certificate;
  };
  add_joint_venture: {
    type: "add_joint_venture";
    tenderId: string;
    partnerId: string;
    note: string;
  };
  remove_joint_venture: {
    type: "remove_joint_venture";
    tenderId: string;
    jointVentureId: string;
  };
  set_checklist: {
    type: "set_checklist";
    tenderId: string;
    docKey: string;
    note: string;
    evidence: string;
  };
  confirm_requirement: {
    type: "confirm_requirement";
    tenderId: string;
    requirementId: string;
    status: Status;
    note: string;
  };
}

export type FixAction = FixActionMap[keyof FixActionMap];

export interface Gap {
  id: string;
  requirementId: string;
  code: string;
  title: string;
  severity: "nghiem_trong" | "cao" | "trung_binh";
  level: RequirementLevel;
  category: RequirementCategory;
  page: number;
  impact: string;
  cause: string;
  status: Status;
  dueDate: string;
}

export interface Recommendation {
  id: string;
  gapId?: string;
  requirementId?: string;
  resolves: string[];
  type:
    | "verify_cert"
    | "renew_certificate"
    | "add_personnel"
    | "joint_venture"
    | "prepare_document"
    | "verify_document"
    | "advisory";
  title: string;
  reason: string;
  conditions: string[];
  nextStep: string;
  ctaLabel: string;
  action: FixAction | null;
  opensDialog?: "add-personnel";
  personnelPrefill?: {
    role: string;
    yearsExperience: number;
    certificate: PersonCert | null;
  };
  effort: "Thấp" | "Trung bình" | "Cao";
  dueDate: string;
  estFit: number | null;
  estVerdict: Verdict | null;
  estDelta: number | null;
  note?: string;
}

export interface TenderAnalysis {
  tenderId: string;
  verdict: Verdict;
  advisory: Advisory;
  advisoryReason: string;
  eligibilityScore: number;
  fitScore: number;
  fitComponents: {
    eligibility: number;
    sector: number;
    capacity: number;
    timeline: number;
    dataConfidence: number;
  };
  counts: {
    total: number;
    dat: number;
    khongDat: number;
    chuaChac: number;
    scoring: number;
    eliminatingRisks: number;
  };
  results: RequirementResult[];
  gaps: Gap[];
  recommendations: Recommendation[];
  strengths: string[];
  risks: string[];
  todo: {
    id: string;
    title: string;
    dueDate: string;
    severity: Gap["severity"];
    requirementId: string;
  }[];
  summary: string;
  jointVentureNames: string[];
  daysToDeadline: number;
}
