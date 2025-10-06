import { LabDetail } from './vendor.model';

export interface Bill {
  id: string;
  billNumber: string;
  customerId: string;
  vendorId: string;
  customerName: string;
  vendorName: string;
  billDate: Date;
  dueDate: Date;
  status: BillStatus;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  lineItems: BillLineItem[];
  labDetails?: LabDetail[];
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BillLineItem {
  id: string;
  testType: string;
  testName: string;
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  vendorId: string;
}

export enum BillStatus {
  PAID = 'PAID',
  PENDING = 'PENDING',
  OVERDUE = 'OVERDUE',
  CANCELLED = 'CANCELLED'
}

export interface BillFormData {
  billNumber: string;
  customerId: string;
  vendorId: string;
  billDate: Date;
  dueDate: Date;
  lineItems: Omit<BillLineItem, 'id'>[];
  taxRate: number;
  discountAmount: number;
  notes: string;
  status: BillStatus;
}

export interface BillSummary {
  totalBills: number;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  overdueAmount: number;
  billsByStatus: { [key in BillStatus]: number };
}
