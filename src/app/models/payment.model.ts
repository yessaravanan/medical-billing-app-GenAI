export interface Payment {
  id: string;
  paymentNumber: string;
  billId: string;
  customerId: string;
  vendorId: string;
  customerName: string;
  vendorName: string;
  paymentDate: Date;
  amount: number;
  method: PaymentMethod;
  checkDetails?: CheckDetails;
  eftDetails?: EFTDetails;
  status: PaymentStatus;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CheckDetails {
  checkNumber: string;
  bankName: string;
  accountNumber: string;
  routingNumber: string;
  checkDate: Date;
  clearedDate?: Date;
}

export interface EFTDetails {
  bankName: string;
  accountNumber: string;
  routingNumber: string;
  transactionId: string;
  processingDate: Date;
}

export enum PaymentMethod {
  CHECK = 'CHECK',
  EFT = 'EFT',
  CASH = 'CASH',
  CREDIT_CARD = 'CREDIT_CARD',
  WIRE_TRANSFER = 'WIRE_TRANSFER'
}

export enum PaymentType {
  FULL_PAYMENT = 'FULL_PAYMENT',
  PARTIAL_PAYMENT = 'PARTIAL_PAYMENT',
  REFUND = 'REFUND',
  ADJUSTMENT = 'ADJUSTMENT'
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED'
}

export interface PaymentFormData {
  paymentNumber: string;
  billId: string;
  customerId: string;
  vendorId: string;
  paymentDate: Date;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  checkDetails?: CheckDetails;
  eftDetails?: EFTDetails;
  notes: string;
}

export interface PaymentSummary {
  totalPayments: number;
  totalAmount: number;
  paymentsByMethod: { [key in PaymentMethod]: number };
  paymentsByStatus: { [key in PaymentStatus]: number };
  pendingAmount: number;
  completedAmount: number;
}
