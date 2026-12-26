import { buildGenericRequirements, buildHsmt } from "./seed";
import type { HsmtDocument, Requirement, Sector, Tender } from "./types";
import { fmtVND } from "./format";

export interface NewTenderInput {
  id: string;
  code: string;
  name: string;
  shortName?: string;
  investor: string;
  sector: Sector;
  field?: string;
  value: number;
  location: string;
  province: string;
  deadline: string;
  contractDuration?: string;
  selectionMethod?: string;
  summary?: string;
  estimatedEffort?: string;
  fileName: string;
  fileSize: number;
  totalPages?: number;
  source: "upload" | "manual";
  error?: string;
}

export function buildNewTender(input: NewTenderInput): Tender {
  const hasError = Boolean(input.error);
  const totalPages = input.totalPages ?? 72;
  const requirements: Requirement[] = hasError
    ? []
    : buildGenericRequirements({
        id: input.id,
        deadline: input.deadline,
        value: input.value,
        sector: input.sector,
      });

  const hsmt: HsmtDocument = hasError
    ? { fileName: input.fileName, totalPages: 0, pages: [] }
    : buildHsmt(
        {
          code: input.code,
          name: input.name,
          investor: input.investor,
          value: input.value,
          deadline: input.deadline,
          selectionMethod: input.selectionMethod ?? "Đấu thầu rộng rãi trong nước",
          contractDuration: input.contractDuration ?? "360 ngày",
          fileName: input.fileName,
          totalPages,
        },
        requirements,
      );

  const shortName =
    input.shortName?.trim() ||
    input.name
      .replace(/^Gói thầu số \d+:\s*/i, "")
      .replace(/^Gói thầu\s*/i, "")
      .trim();

  return {
    id: input.id,
    code: input.code,
    name: input.name,
    shortName: shortName || input.name,
    investor: input.investor,
    sector: input.sector,
    field: input.field ?? input.sector,
    value: input.value,
    location: input.location,
    province: input.province,
    deadline: input.deadline,
    publishedAt: new Date().toISOString().slice(0, 10),
    selectionMethod: input.selectionMethod ?? "Đấu thầu rộng rãi trong nước",
    contractDuration: input.contractDuration ?? "360 ngày",
    bidBondPercent: 1,
    summary:
      input.summary ??
      `Gói thầu lĩnh vực ${input.sector.toLowerCase()} tại ${input.location}, giá gói thầu ${fmtVND(input.value)}. Thông tin được nhập từ hồ sơ mời thầu do người dùng tải lên.`,
    estimatedEffort: input.estimatedEffort ?? "12 ngày-người · 02 nhân sự chủ chốt",
    fileName: input.fileName,
    fileSize: input.fileSize,
    totalPages,
    status: hasError ? "loi" : "cho_phan_tich",
    error: input.error,
    source: input.source,
    requirements,
    hsmt,
    checklist: {
      bid_bond: {
        status: "pending",
        note: "Chưa phát hành thư bảo lãnh cho gói thầu này.",
        evidence:
          "Còn hạn mức bảo lãnh trống tại BIDV – có thể phát hành trong 2–3 ngày làm việc.",
      },
    },
    overrides: {},
    fixes: [],
    analysesCount: 0,
    createdAt: new Date().toISOString(),
  };
}

/** Rebuilds parseable content for a tender that failed analysis. */
export function rehydrateFailedTender(tender: Tender): Tender {
  if (tender.requirements.length > 0) {
    return { ...tender, status: "cho_phan_tich", error: undefined };
  }
  const rebuilt = buildNewTender({
    id: tender.id,
    code: tender.code,
    name: tender.name,
    shortName: tender.shortName,
    investor: tender.investor,
    sector: tender.sector,
    field: tender.field,
    value: tender.value,
    location: tender.location,
    province: tender.province,
    deadline: tender.deadline,
    contractDuration: tender.contractDuration,
    selectionMethod: tender.selectionMethod,
    summary: tender.summary,
    estimatedEffort: tender.estimatedEffort,
    fileName: tender.fileName,
    fileSize: tender.fileSize,
    totalPages: tender.totalPages || 64,
    source: "upload",
  });
  return { ...rebuilt, id: tender.id, createdAt: tender.createdAt, status: "cho_phan_tich" };
}
