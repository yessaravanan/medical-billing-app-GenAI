import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Payment, PaymentFormData, PaymentMethod, PaymentStatus, PaymentSummary } from '../models';
import { DataLoaderService } from './data-loader.service';

@Injectable({
  providedIn: 'root'
})
export class PaymentService {
  private paymentsSubject = new BehaviorSubject<Payment[]>([]);
  public payments$ = this.paymentsSubject.asObservable();

  private readonly STORAGE_KEY = 'medical_billing_payments';

  constructor(private dataLoader: DataLoaderService) {
    // Clear only payment-related localStorage data
    this.clearPaymentData();
    this.loadPaymentsFromStorage();
    this.loadPaymentsFromJSON();
  }

  // Load payments from JSON files instead of hardcoded test data
  private loadPaymentsFromJSON(): void {
    this.dataLoader.loadPayments().subscribe({
      next: (payments) => {
        console.log('PaymentService: Loading payments from JSON:', payments.length);
        if (payments && payments.length > 0) {
          this.paymentsSubject.next(payments);
          this.savePaymentsToStorage(payments);
        } else {
          console.warn('PaymentService: No payments loaded from JSON, initializing test data');
          this.initializeTestData();
        }
      },
      error: (error) => {
        console.error('PaymentService: Error loading payments from JSON:', error);
        // Fallback to test data if JSON loading fails
        this.initializeTestData();
      }
    });
  }

  // Clear payment-specific localStorage data
  private clearPaymentData(): void {
    localStorage.removeItem(this.STORAGE_KEY);
  }

  // Utility method to clear all data and reload test data
  clearAndReloadTestData(): void {
    localStorage.removeItem(this.STORAGE_KEY);
    this.paymentsSubject.next([]);
    // Force clear any cached data
    setTimeout(() => {
      this.loadPaymentsFromJSON();
    }, 100);
  }

  private loadPaymentsFromStorage(): void {
    const stored = localStorage.getItem(this.STORAGE_KEY);
    if (stored) {
      const payments = JSON.parse(stored).map((p: any) => ({
        ...p,
        paymentDate: new Date(p.paymentDate),
        checkDetails: p.checkDetails ? {
          ...p.checkDetails,
          checkDate: new Date(p.checkDetails.checkDate),
          clearedDate: p.checkDetails.clearedDate ? new Date(p.checkDetails.clearedDate) : undefined
        } : undefined,
        eftDetails: p.eftDetails ? {
          ...p.eftDetails,
          processingDate: new Date(p.eftDetails.processingDate)
        } : undefined,
        createdAt: new Date(p.createdAt),
        updatedAt: new Date(p.updatedAt)
      }));
      this.paymentsSubject.next(payments);
    }
  }

  private savePaymentsToStorage(payments: Payment[]): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(payments));
  }

  getAllPayments(): Observable<Payment[]> {
    return this.payments$;
  }

  getAllPaymentsSync(): Payment[] {
    return this.paymentsSubject.value;
  }

  getPaymentById(id: string): Observable<Payment | undefined> {
    return new Observable(observer => {
      const payment = this.paymentsSubject.value.find(p => p.id === id);
      observer.next(payment);
      observer.complete();
    });
  }

  createPayment(paymentData: PaymentFormData & { customerName?: string; vendorName?: string }): Observable<Payment> {
    return new Observable(observer => {
    const newPayment: Payment = {
      id: this.generateId(),
        paymentNumber: this.generatePaymentNumber(),
        billId: paymentData.billId,
        customerId: paymentData.customerId,
        vendorId: paymentData.vendorId,
        customerName: paymentData.customerName || '',
        vendorName: paymentData.vendorName || '',
        paymentDate: paymentData.paymentDate,
        amount: paymentData.amount,
        method: paymentData.method,
      checkDetails: paymentData.checkDetails,
      eftDetails: paymentData.eftDetails,
      status: PaymentStatus.PENDING,
        notes: paymentData.notes,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const currentPayments = this.paymentsSubject.value;
    const updatedPayments = [...currentPayments, newPayment];
    this.paymentsSubject.next(updatedPayments);
    this.savePaymentsToStorage(updatedPayments);

      observer.next(newPayment);
      observer.complete();
    });
  }

  updatePayment(id: string, paymentData: Partial<PaymentFormData>): Observable<Payment> {
    return new Observable(observer => {
    const currentPayments = this.paymentsSubject.value;
    const paymentIndex = currentPayments.findIndex(p => p.id === id);
    
    if (paymentIndex === -1) {
        observer.error(new Error('Payment not found'));
        return;
    }

      const updatedPayment = {
      ...currentPayments[paymentIndex],
      ...paymentData,
      updatedAt: new Date()
    };

    const updatedPayments = [...currentPayments];
    updatedPayments[paymentIndex] = updatedPayment;
    this.paymentsSubject.next(updatedPayments);
    this.savePaymentsToStorage(updatedPayments);

      observer.next(updatedPayment);
      observer.complete();
    });
  }

  deletePayment(id: string): Observable<void> {
    return new Observable(observer => {
    const currentPayments = this.paymentsSubject.value;
      const updatedPayments = currentPayments.filter(p => p.id !== id);
    this.paymentsSubject.next(updatedPayments);
    this.savePaymentsToStorage(updatedPayments);

      observer.next();
      observer.complete();
    });
  }

  getPaymentsByBillId(billId: string): Observable<Payment[]> {
    return new Observable(observer => {
      const payments = this.paymentsSubject.value.filter(p => p.billId === billId);
      observer.next(payments);
      observer.complete();
    });
  }

  getPaymentsByCustomerId(customerId: string): Observable<Payment[]> {
    return new Observable(observer => {
      const payments = this.paymentsSubject.value.filter(p => p.customerId === customerId);
      observer.next(payments);
      observer.complete();
    });
  }

  getPaymentsByVendorId(vendorId: string): Observable<Payment[]> {
    return new Observable(observer => {
      const payments = this.paymentsSubject.value.filter(p => p.vendorId === vendorId);
      observer.next(payments);
      observer.complete();
    });
  }

  getPaymentSummary(): Observable<PaymentSummary> {
    return new Observable(observer => {
    const payments = this.paymentsSubject.value;
    const totalPayments = payments.length;
    const totalAmount = payments.reduce((sum, payment) => sum + payment.amount, 0);
      const paidPayments = payments.filter(p => p.status === PaymentStatus.PAID);
      const pendingPayments = payments.filter(p => p.status === PaymentStatus.PENDING);

      const summary: PaymentSummary = {
      totalPayments,
      totalAmount,
        paymentsByMethod: {
          [PaymentMethod.CHECK]: payments.filter(p => p.method === PaymentMethod.CHECK).length,
          [PaymentMethod.EFT]: payments.filter(p => p.method === PaymentMethod.EFT).length
        },
        paymentsByStatus: {
          [PaymentStatus.PENDING]: payments.filter(p => p.status === PaymentStatus.PENDING).length,
          [PaymentStatus.PAID]: payments.filter(p => p.status === PaymentStatus.PAID).length,
          [PaymentStatus.CANCELLED]: payments.filter(p => p.status === PaymentStatus.CANCELLED).length
        },
        pendingAmount: pendingPayments.reduce((sum, payment) => sum + payment.amount, 0),
        paidAmount: paidPayments.reduce((sum, payment) => sum + payment.amount, 0)
      };

      observer.next(summary);
      observer.complete();
    });
  }

  private generateId(): string {
    return 'payment-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  }

  private generatePaymentNumber(): string {
    const now = new Date();
    const dateStr = now.getFullYear().toString() + 
                   (now.getMonth() + 1).toString().padStart(2, '0') + 
                   now.getDate().toString().padStart(2, '0');
    const randomNum = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `PAY-${dateStr}-${randomNum}`;
  }

  private initializeTestData(): void {
    const currentPayments = this.paymentsSubject.value;
    // Always initialize test data for now - force reload
    if (currentPayments.length === 0 || currentPayments.length !== 12 || this.hasOldData(currentPayments)) {
      const testPayments: Payment[] = [
        {
          id: 'payment-1',
          paymentNumber: 'PAY-20250115-001',
          billId: 'bill-1',
          customerId: 'customer-1',
          vendorId: 'vendor-1',
          customerName: 'Harry Potter',
          vendorName: 'Dr. Smith Clinic',
          paymentDate: new Date('2025-01-15'),
          amount: 1350.00,
          method: 'CHECK' as any,
          checkDetails: {
            checkNumber: 'CHK-001',
            bankName: 'Gringotts Bank',
            accountNumber: '****1234',
            routingNumber: '123456789',
            checkDate: new Date('2025-01-15')
          },
          status: 'PAID' as any,
          notes: 'Payment for blood test',
          createdAt: new Date('2025-01-15'),
          updatedAt: new Date('2025-01-15')
        },
        {
          id: 'payment-2',
          paymentNumber: 'PAY-20250114-002',
          billId: 'bill-2',
          customerId: 'customer-2',
          vendorId: 'vendor-2',
          customerName: 'Hermione Granger',
          vendorName: 'ABC Hospital',
          paymentDate: new Date('2025-01-14'),
          amount: 918.00,
          method: 'EFT' as any,
          eftDetails: {
            bankName: 'Hogwarts Credit Union',
            accountNumber: '****5678',
            routingNumber: '987654321',
            transactionId: 'TXN-20250114-001',
            processingDate: new Date('2025-01-14')
          },
          status: 'PENDING' as any,
          notes: 'Payment for MRI scan',
          createdAt: new Date('2025-01-14'),
          updatedAt: new Date('2025-01-14')
        },
        {
          id: 'payment-3',
          paymentNumber: 'PAY-20250113-003',
          billId: 'bill-3',
          customerId: 'customer-3',
          vendorId: 'vendor-3',
          customerName: 'Ron Weasley',
          vendorName: 'City Medical Center',
          paymentDate: new Date('2025-01-13'),
          amount: 2268.00,
          method: 'CHECK' as any,
          status: 'PAID' as any,
          notes: 'Cash payment for X-ray',
          createdAt: new Date('2025-01-13'),
          updatedAt: new Date('2025-01-13')
        },
        {
          id: 'payment-4',
          paymentNumber: 'PAY-20250112-004',
          billId: 'bill-4',
          customerId: 'customer-1',
          vendorId: 'vendor-4',
          customerName: 'Harry Potter',
          vendorName: 'Family Health Clinic',
          paymentDate: new Date('2025-01-12'),
          amount: 810.00,
          method: 'EFT' as any,
          status: 'PAID' as any,
          notes: 'Credit card payment for metabolic panel',
          createdAt: new Date('2025-01-12'),
          updatedAt: new Date('2025-01-12')
        },
        {
          id: 'payment-5',
          paymentNumber: 'PAY-20250111-005',
          billId: 'bill-5',
          customerId: 'customer-2',
          vendorId: 'vendor-5',
          customerName: 'Hermione Granger',
          vendorName: 'Regional Hospital',
          paymentDate: new Date('2025-01-11'),
          amount: 1944.00,
          method: 'EFT' as any,
          status: 'PENDING' as any,
          notes: 'Wire transfer for spine MRI',
          createdAt: new Date('2025-01-11'),
          updatedAt: new Date('2025-01-11')
        },
        {
          id: 'payment-6',
          paymentNumber: 'PAY-20250110-006',
          billId: 'bill-6',
          customerId: 'customer-3',
          vendorId: 'vendor-6',
          customerName: 'Ron Weasley',
          vendorName: 'Metro Medical',
          paymentDate: new Date('2025-01-10'),
          amount: 1188.00,
          method: 'CHECK' as any,
          checkDetails: {
            checkNumber: 'CHK-003',
            bankName: 'Weasley Family Bank',
            accountNumber: '****9012',
            routingNumber: '111222333',
            checkDate: new Date('2025-01-10')
          },
          status: 'PENDING' as any,
          notes: 'Check payment for bone X-ray',
          createdAt: new Date('2025-01-10'),
          updatedAt: new Date('2025-01-10')
        },
        // Additional payments for Breaking Bad customers
        {
          id: 'payment-7',
          paymentNumber: 'PAY-20250215-007',
          billId: 'bill-7',
          customerId: 'customer-4',
          vendorId: 'vendor-1',
          customerName: 'Walter White',
          vendorName: 'Dr. Smith Clinic',
          paymentDate: new Date('2025-02-15'),
          amount: 2700.00,
          method: 'EFT' as any,
          status: 'PAID' as any,
          notes: 'Credit card payment for cancer treatment',
          createdAt: new Date('2025-02-15'),
          updatedAt: new Date('2025-02-15')
        },
        {
          id: 'payment-8',
          paymentNumber: 'PAY-20250301-008',
          billId: 'bill-9',
          customerId: 'customer-6',
          vendorId: 'vendor-3',
          customerName: 'Skyler White',
          vendorName: 'City Medical Center',
          paymentDate: new Date('2025-03-01'),
          amount: 1296.00,
          method: 'EFT' as any,
          eftDetails: {
            bankName: 'Albuquerque Credit Union',
            accountNumber: '****1234',
            routingNumber: '123456789',
            transactionId: 'TXN-20250301-001',
            processingDate: new Date('2025-03-01')
          },
          status: 'PAID' as any,
          notes: 'EFT payment for prenatal care',
          createdAt: new Date('2025-03-01'),
          updatedAt: new Date('2025-03-01')
        },
        {
          id: 'payment-9',
          paymentNumber: 'PAY-20250315-009',
          billId: 'bill-11',
          customerId: 'customer-8',
          vendorId: 'vendor-5',
          customerName: 'Marie Schrader',
          vendorName: 'Regional Hospital',
          paymentDate: new Date('2025-03-15'),
          amount: 972.00,
          method: 'CHECK' as any,
          checkDetails: {
            checkNumber: 'CHK-004',
            bankName: 'Federal Credit Union',
            accountNumber: '****5678',
            routingNumber: '987654321',
            checkDate: new Date('2025-03-15')
          },
          status: 'PAID' as any,
          notes: 'Check payment for mental health assessment',
          createdAt: new Date('2025-03-15'),
          updatedAt: new Date('2025-03-15')
        },
        {
          id: 'payment-10',
          paymentNumber: 'PAY-20250410-010',
          billId: 'bill-13',
          customerId: 'customer-10',
          vendorId: 'vendor-1',
          customerName: 'Gustavo Fring',
          vendorName: 'Dr. Smith Clinic',
          paymentDate: new Date('2025-04-10'),
          amount: 2376.00,
          method: 'EFT' as any,
          status: 'PAID' as any,
          notes: 'Wire transfer for executive health assessment',
          createdAt: new Date('2025-04-10'),
          updatedAt: new Date('2025-04-10')
        },
        {
          id: 'payment-11',
          paymentNumber: 'PAY-20250420-011',
          billId: 'bill-14',
          customerId: 'customer-11',
          vendorId: 'vendor-2',
          customerName: 'Mike Ehrmantraut',
          vendorName: 'ABC Hospital',
          paymentDate: new Date('2025-04-20'),
          amount: 648.00,
          method: 'CHECK' as any,
          status: 'PENDING' as any,
          notes: 'Cash payment for knee X-ray',
          createdAt: new Date('2025-04-20'),
          updatedAt: new Date('2025-04-20')
        },
        {
          id: 'payment-12',
          paymentNumber: 'PAY-20250501-012',
          billId: 'bill-15',
          customerId: 'customer-12',
          vendorId: 'vendor-3',
          customerName: 'Lydia Rodarte-Quayle',
          vendorName: 'City Medical Center',
          paymentDate: new Date('2025-05-01'),
          amount: 1728.00,
          method: 'EFT' as any,
          status: 'PENDING' as any,
          notes: 'Credit card payment for corporate health assessment',
          createdAt: new Date('2025-05-01'),
          updatedAt: new Date('2025-05-01')
        }
      ];

      console.log('PaymentService: Initializing test data with', testPayments.length, 'payments');
      this.paymentsSubject.next(testPayments);
      this.savePaymentsToStorage(testPayments);
    }
  }

  private hasOldData(payments: Payment[]): boolean {
    return payments.some(payment => payment.paymentDate && payment.paymentDate.getFullYear() === 2024);
  }

  // Legacy method for backward compatibility
  addPayment(paymentData: PaymentFormData & { customerName?: string; vendorName?: string }): void {
    this.createPayment(paymentData).subscribe();
  }

  // Search payments method
  searchPayments(searchTerm: string): Payment[] {
    if (!searchTerm) {
      return this.paymentsSubject.value;
    }
    
    const term = searchTerm.toLowerCase();
    return this.paymentsSubject.value.filter(payment => 
      (payment.paymentNumber && payment.paymentNumber.toLowerCase().includes(term)) ||
      (payment.customerName && payment.customerName.toLowerCase().includes(term)) ||
      (payment.vendorName && payment.vendorName.toLowerCase().includes(term)) ||
      (payment.notes && payment.notes.toLowerCase().includes(term))
    );
  }
}