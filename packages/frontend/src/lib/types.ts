export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  lastLoginAt?: string;
  companyRoles: CompanyRole[];
}

export interface CompanyRole {
  companyId: string;
  companyName: string;
  companyCode: string;
  roleId: string;
  roleName: string;
  roleCode: string;
  isPrimary: boolean;
}

export interface Company {
  id: string;
  code: string;
  name: string;
  companyType: string;
  isActive: boolean;
}

export interface Role {
  id: string;
  name: string;
  code: string;
  description?: string;
  isActive: boolean;
}

export interface ParameterInheren {
  id: string;
  riskType: string;
  name: string;
  description?: string;
  isActive: boolean;
  status: string;
  period: string;
  thresholds: Threshold[];
}

export interface Threshold {
  id: string;
  sandiCode: string;
  sandiName: string;
  minValue?: number;
  maxValue?: number;
  guideText?: string;
  rating?: number;
  mappedScore?: number;
  sortOrder: number;
}

export interface ParameterKpmr {
  id: string;
  riskType: string;
  name: string;
  description?: string;
  isActive: boolean;
  status: string;
  period: string;
}

export interface WorksheetSourceData {
  id: string;
  companyId: string;
  riskType: string;
  period: string;
  status: string;
  company: Company;
  inherentValues: InherentValue[];
  kpmrValues: KpmrValue[];
}

export interface InherentValue {
  id: string;
  sandiCode: string;
  category: string;
  value?: number;
  qualitativeRating?: number;
  petunjukPengisian?: string;
  keterangan?: string;
}

export interface KpmrValue {
  id: string;
  sandiCode: string;
  rating?: number;
  petunjukPengisian?: string;
  keterangan?: string;
}

export interface WorksheetRiskProfile {
  id: string;
  period: string;
  status: string;
  scores: RiskProfileScore[];
  adjustments: RiskProfileAdjustment[];
}

export interface RiskProfileScore {
  id: string;
  riskType: string;
  companyId?: string;
  companyName?: string;
  inherentScore?: number;
  inherentRating?: number;
  kpmrScore?: number;
  kpmrRating?: number;
  compositeScore?: number;
  compositeRating?: number;
  finalRating?: number;
  picStatus: string;
}

export interface RiskProfileAdjustment {
  id: string;
  riskType: string;
  companyId?: string;
  dimension: string;
  originalValue: number;
  adjustedValue: number;
  reason?: string;
}

export interface Report {
  id: string;
  period: string;
  status: string;
  data: Record<string, unknown>;
  generatedAt: string;
}

export interface DatasourceCode {
  id: string;
  code: string;
  name: string;
  riskType: string;
  category: string;
  aggregationMethod: string;
  petunjukPengisian?: string;
  isActive: boolean;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export const RISK_TYPES = [
  { value: "KREDIT", label: "Risiko Kredit" },
  { value: "PASAR", label: "Risiko Pasar" },
  { value: "LIKUIDITAS", label: "Risiko Likuiditas" },
  { value: "OPERASIONAL", label: "Risiko Operasional" },
  { value: "HUKUM", label: "Risiko Hukum" },
  { value: "KEPATUHAN", label: "Risiko Kepatuhan" },
  { value: "STRATEJIK", label: "Risiko Stratejik" },
  { value: "REPUTASI", label: "Risiko Reputasi" },
  { value: "IMBAL_HASIL", label: "Risiko Imbal Hasil" },
  { value: "ASURANSI", label: "Risiko Asuransi" },
  { value: "INVESTASI", label: "Risiko Investasi" },
  { value: "TRANSAKSI_INTRAGROUP", label: "Risiko Transaksi Intragroup" },
];

export const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  CHECKED: "Checked",
  APPROVED: "Approved",
  PUBLISHED: "Published",
  REJECTED: "Rejected",
  RETURNED: "Returned",
};

export const STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-700",
  SUBMITTED: "bg-blue-100 text-blue-700",
  CHECKED: "bg-yellow-100 text-yellow-700",
  APPROVED: "bg-green-100 text-green-700",
  PUBLISHED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700",
  RETURNED: "bg-orange-100 text-orange-700",
};
