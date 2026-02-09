export interface PaginationQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  search?: string;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: Record<string, string[]>;
}

export const ENTITY_TYPES = {
  PARAMETER_INHEREN: "PARAMETER_INHEREN",
  PARAMETER_KPMR: "PARAMETER_KPMR",
  PARAMETER_MATRIX_PROFIL_RISIKO: "PARAMETER_MATRIX_PROFIL_RISIKO",
  PARAMETER_SANDI_ACUAN: "PARAMETER_SANDI_ACUAN",
  PARAMETER_MATRIX_DATA_SOURCE: "PARAMETER_MATRIX_DATA_SOURCE",
  PARAMETER_COMPANY: "PARAMETER_COMPANY",
  WORKSHEET_SOURCE_DATA: "WORKSHEET_SOURCE_DATA",
  WORKSHEET_CONSOLIDATED: "WORKSHEET_CONSOLIDATED",
  WORKSHEET_RISK_PROFILE: "WORKSHEET_RISK_PROFILE",
  REPORT_PROFIL_RISIKO: "REPORT_PROFIL_RISIKO",
} as const;

export const STATUS = {
  DRAFT: "DRAFT",
  SUBMITTED: "SUBMITTED",
  CHECKED: "CHECKED",
  APPROVED: "APPROVED",
  PUBLISHED: "PUBLISHED",
  REJECTED: "REJECTED",
  RETURNED: "RETURNED",
} as const;

export const RISK_TYPES = [
  "KREDIT",
  "PASAR",
  "LIKUIDITAS",
  "OPERASIONAL",
  "HUKUM",
  "KEPATUHAN",
  "STRATEJIK",
  "REPUTASI",
  "IMBAL_HASIL",
  "ASURANSI",
  "INVESTASI",
  "TRANSAKSI_INTRAGROUP",
] as const;

export type RiskType = (typeof RISK_TYPES)[number];

export const ASSIGNMENT_MODES = {
  ALL_LJK: "ALL_LJK",
  COMPANY_TYPE: "COMPANY_TYPE",
  INDIVIDUAL_LJK: "INDIVIDUAL_LJK",
} as const;

export const AGGREGATION_METHODS = {
  SUM: "SUM",
  AVERAGE: "AVERAGE",
} as const;

export const ADJUSTMENT_DIMENSIONS = {
  INHERENT: "INHERENT",
  KPMR: "KPMR",
  COMPOSITE: "COMPOSITE",
  FINAL_RATING: "FINAL_RATING",
} as const;
