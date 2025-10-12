export interface Variance {
  id: string;
  varianceNumber: string;
  category: VarianceCategory;
  type: VarianceType;
  vendorId: string;
  vendorName: string;
  amount: number;
  dateOccurred: Date;
  status: VarianceStatus;
  severity: VarianceSeverity;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum VarianceCategory {
  FILE_ISSUE = 'FILE_ISSUE',
  CUSTOMER_DATA_ISSUE = 'CUSTOMER_DATA_ISSUE',
  REQUIREMENT_DATA_ISSUE = 'REQUIREMENT_DATA_ISSUE',
  AMOUNT_DATA_ISSUE = 'AMOUNT_DATA_ISSUE',
  BILL_DATE_ISSUE = 'BILL_DATE_ISSUE'
}

export enum VarianceType {
  // File Issue types
  HEADER_ISSUE = 'HEADER_ISSUE',
  DETAILS_ISSUE = 'DETAILS_ISSUE',
  TRAILER_RECORD_ISSUE = 'TRAILER_RECORD_ISSUE',
  MISSING_DATA = 'MISSING_DATA',
  MISMATCH_IN_COUNTS = 'MISMATCH_IN_COUNTS',
  
  // Customer Data Issue types
  INVALID_SSN = 'INVALID_SSN',
  INVALID_NAME = 'INVALID_NAME',
  INVALID_DOB = 'INVALID_DOB',
  CUSTOMER_DATA_MISMATCH = 'CUSTOMER_DATA_MISMATCH',
  
  // Requirement Data Issue types
  WRONG_REQUIREMENT = 'WRONG_REQUIREMENT',
  MISSING_REQUIREMENT = 'MISSING_REQUIREMENT',
  UNAUTHORIZED_REQUIREMENT = 'UNAUTHORIZED_REQUIREMENT',
  
  // Amount Data Issue types
  DUPLICATE_PAYMENT = 'DUPLICATE_PAYMENT',
  EXCEEDS_NEGOTIATED_AMOUNT = 'EXCEEDS_NEGOTIATED_AMOUNT',
  
  // Bill Date Issue types
  GREATER_THAN_6_MONTHS = 'GREATER_THAN_6_MONTHS'
}

export enum VarianceStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED'
}

export enum VarianceSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export interface VarianceByCategoryData {
  category: VarianceCategory;
  count: number;
  totalAmount: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  percentageOfTotal: number;
  types: {
    [type: string]: number;
  };
}

export interface VarianceByVendorData {
  vendorId: string;
  vendorName: string;
  totalVariances: number;
  variancesByCategory: {
    [category: string]: number;
  };
  totalAmount: number;
  averageResolutionTime: number; // in days
  openVariances: number;
  resolvedVariances: number;
  criticalVariances: number;
}

export interface VarianceByDateData {
  date: string; // 'YYYY-MM-DD'
  totalVariances: number;
  variancesByCategory: {
    [category: string]: number;
  };
  variancesBySeverity: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  totalAmount: number;
  resolvedCount: number;
  openCount: number;
}

export interface VarianceSummary {
  totalVariances: number;
  openVariances: number;
  resolvedVariances: number;
  criticalVariances: number;
  highVariances: number;
  mediumVariances: number;
  lowVariances: number;
  totalFinancialImpact: number;
  averageResolutionTime: number;
  variancesByCategory: VarianceByCategoryData[];
  topVendorsByVariances: VarianceByVendorData[];
  recentVariances: Variance[];
}

export interface VarianceFilters {
  categories?: VarianceCategory[];
  types?: VarianceType[];
  vendors?: string[];
  severities?: VarianceSeverity[];
  statuses?: VarianceStatus[];
  startDate?: Date;
  endDate?: Date;
  searchTerm?: string;
}

export interface VarianceFormData {
  category: VarianceCategory;
  type: VarianceType;
  vendorId: string;
  amount: number;
  description: string;
  dateOccurred: Date;
  severity: VarianceSeverity;
}
