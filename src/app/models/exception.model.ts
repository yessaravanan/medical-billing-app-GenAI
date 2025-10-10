export interface Exception {
  id: string;
  exceptionNumber: string;
  category: ExceptionCategory;
  severity: ExceptionSeverity;
  
  // Context
  entityType: 'BILL' | 'PAYMENT' | 'CUSTOMER' | 'VENDOR';
  entityId: string;
  entityNumber: string; // billNumber, paymentNumber, etc.
  
  // Vendor & Customer info
  vendorId: string;
  vendorName: string;
  customerId: string;
  customerName: string;
  
  // Financial details
  expectedAmount: number;
  actualAmount: number;
  variance: number;
  variancePercent: number;
  
  // Error details
  errorCode: string;
  errorMessage: string;
  description: string;
  
  // Dates
  occurredAt: Date;
  detectedAt: Date;
  resolvedAt?: Date;
  
  // Status
  status: ExceptionStatus;
  resolution?: string;
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
}

export enum ExceptionCategory {
  // Payment-related
  PAYMENT_MISMATCH = 'PAYMENT_MISMATCH',           // Payment != Bill amount
  OVERPAYMENT = 'OVERPAYMENT',                     // Payment > Bill
  UNDERPAYMENT = 'UNDERPAYMENT',                   // Payment < Bill
  DUPLICATE_PAYMENT = 'DUPLICATE_PAYMENT',
  MISSING_PAYMENT = 'MISSING_PAYMENT',
  
  // Billing-related
  PRICE_ANOMALY = 'PRICE_ANOMALY',                 // Unusual price spike
  DUPLICATE_BILL = 'DUPLICATE_BILL',
  BILLING_ERROR = 'BILLING_ERROR',
  TAX_CALCULATION_ERROR = 'TAX_CALCULATION_ERROR',
  
  // Date-related
  OVERDUE_BILL = 'OVERDUE_BILL',
  LATE_PAYMENT = 'LATE_PAYMENT',
  DATE_MISMATCH = 'DATE_MISMATCH',
  
  // Data quality
  MISSING_DATA = 'MISSING_DATA',
  INVALID_DATA = 'INVALID_DATA',
  DATA_INCONSISTENCY = 'DATA_INCONSISTENCY',
  
  // Vendor-related
  VENDOR_PRICING_ERROR = 'VENDOR_PRICING_ERROR',
  VENDOR_DATA_ISSUE = 'VENDOR_DATA_ISSUE',
  
  // Customer-related
  CUSTOMER_DATA_ISSUE = 'CUSTOMER_DATA_ISSUE',
  INSURANCE_MISMATCH = 'INSURANCE_MISMATCH'
}

export type ExceptionSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export enum ExceptionStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED'
}

export interface ExceptionByCategoryData {
  category: ExceptionCategory;
  count: number;
  totalImpact: number;           // Financial impact
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  percentageOfTotal: number;
}

export interface ExceptionByVendorData {
  vendorId: string;
  vendorName: string;
  totalExceptions: number;
  exceptionsByCategory: {
    [category: string]: number;
  };
  totalImpact: number;
  averageResolutionTime: number;  // in days
  openExceptions: number;
  resolvedExceptions: number;
}

export interface ExceptionByDateData {
  date: string;                    // 'YYYY-MM-DD'
  totalExceptions: number;
  exceptionsByCategory: {
    [category: string]: number;
  };
  exceptionsBySeverity: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  totalImpact: number;
  resolvedCount: number;
  openCount: number;
}

export interface ExceptionSummary {
  totalExceptions: number;
  openExceptions: number;
  resolvedExceptions: number;
  criticalExceptions: number;
  highExceptions: number;
  mediumExceptions: number;
  lowExceptions: number;
  totalFinancialImpact: number;
  averageResolutionTime: number;
  exceptionsByCategory: ExceptionByCategoryData[];
  topVendorsByExceptions: ExceptionByVendorData[];
  recentExceptions: Exception[];
}

export interface ExceptionFilters {
  categories?: ExceptionCategory[];
  vendors?: string[];
  severities?: ExceptionSeverity[];
  statuses?: ExceptionStatus[];
  startDate?: Date;
  endDate?: Date;
  searchTerm?: string;
}

export interface ExceptionFormData {
  category: ExceptionCategory;
  severity: ExceptionSeverity;
  entityType: 'BILL' | 'PAYMENT' | 'CUSTOMER' | 'VENDOR';
  entityId: string;
  entityNumber: string;
  vendorId: string;
  customerId: string;
  expectedAmount: number;
  actualAmount: number;
  errorCode: string;
  errorMessage: string;
  description: string;
  occurredAt: Date;
}
