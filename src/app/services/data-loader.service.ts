import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

export interface TestData {
  customers: any[];
  bills: any[];
  payments: any[];
  vendors: any[];
}

@Injectable({
  providedIn: 'root'
})
export class DataLoaderService {
  private readonly DATA_PATH = 'assets/data/';

  constructor(private http: HttpClient) {}

  /**
   * Load all test data from JSON files
   */
  loadAllTestData(): Observable<TestData> {
    return forkJoin({
      customers: this.loadCustomers(),
      bills: this.loadBills(),
      payments: this.loadPayments(),
      vendors: this.loadVendors()
    });
  }

  /**
   * Load customers data from merged dataset
   */
  loadCustomers(): Observable<any[]> {
    return this.http.get<any[]>(`${this.DATA_PATH}customers.json`).pipe(
      map(customers => this.processCustomers(customers)),
      catchError(error => {
        console.error('Error loading customers:', error);
        return of([]);
      })
    );
  }

  /**
   * Load bills data
   */
  loadBills(): Observable<any[]> {
    return this.http.get<any[]>(`${this.DATA_PATH}bills.json`).pipe(
      map(bills => this.processBills(bills)),
      catchError(error => {
        console.error('Error loading bills:', error);
        return of([]);
      })
    );
  }

  /**
   * Load payments data
   */
  loadPayments(): Observable<any[]> {
    return this.http.get<any[]>(`${this.DATA_PATH}payments.json`).pipe(
      map(payments => this.processPayments(payments)),
      catchError(error => {
        console.error('Error loading payments:', error);
        return of([]);
      })
    );
  }

  /**
   * Load vendors data
   */
  loadVendors(): Observable<any[]> {
    return this.http.get<any[]>(`${this.DATA_PATH}vendors.json`).pipe(
      map(vendors => this.processVendors(vendors)),
      catchError(error => {
        console.error('Error loading vendors:', error);
        return of([]);
      })
    );
  }

  /**
   * Process customers data - convert date strings to Date objects
   */
  private processCustomers(customers: any[]): any[] {
    console.log('DataLoaderService: Processing customers, adding isActive field');
    const processedCustomers = customers.map(customer => ({
      ...customer,
      isActive: true, // Set all customers as active
      dateOfBirth: new Date(customer.dateOfBirth),
      insuranceInfo: {
        ...customer.insuranceInfo,
        effectiveDate: new Date(customer.insuranceInfo.effectiveDate),
        expiryDate: new Date(customer.insuranceInfo.expiryDate)
      },
      requirements: customer.requirements.map((req: any) => ({
        ...req,
        requestedDate: new Date(req.requestedDate),
        scheduledDate: req.scheduledDate ? new Date(req.scheduledDate) : undefined,
        completedDate: req.completedDate ? new Date(req.completedDate) : undefined
      })),
      createdAt: new Date(customer.createdAt),
      updatedAt: new Date(customer.updatedAt)
    }));
    console.log('DataLoaderService: Processed customers with isActive:', processedCustomers.slice(0, 3).map(c => ({ name: `${c.firstName} ${c.lastName}`, isActive: c.isActive })));
    return processedCustomers;
  }

  /**
   * Process bills data - convert date strings to Date objects
   */
  private processBills(bills: any[]): any[] {
    return bills.map(bill => ({
      ...bill,
      billDate: bill.billDate ? new Date(bill.billDate) : new Date(),
      dueDate: bill.dueDate ? new Date(bill.dueDate) : new Date(),
      createdAt: bill.createdAt ? new Date(bill.createdAt) : new Date(),
      updatedAt: bill.updatedAt ? new Date(bill.updatedAt) : new Date()
    }));
  }

  /**
   * Process payments data - convert date strings to Date objects
   */
  private processPayments(payments: any[]): any[] {
    return payments.map(payment => ({
      ...payment,
      paymentDate: payment.paymentDate && payment.paymentDate !== 'null' ? new Date(payment.paymentDate) : null,
      createdAt: payment.createdAt ? new Date(payment.createdAt) : new Date(),
      updatedAt: payment.updatedAt ? new Date(payment.updatedAt) : new Date()
    }));
  }

  /**
   * Process vendors data - convert date strings to Date objects
   */
  private processVendors(vendors: any[]): any[] {
    return vendors.map(vendor => ({
      ...vendor,
      createdAt: new Date(vendor.createdAt),
      updatedAt: new Date(vendor.updatedAt)
    }));
  }

  /**
   * Check if JSON data files exist
   */
  checkDataAvailability(): Observable<boolean> {
    return this.http.get(`${this.DATA_PATH}customers.json`).pipe(
      map(() => true),
      catchError(() => of(false))
    );
  }

  /**
   * Get dataset statistics
   */
  getDatasetStats(): Observable<any> {
    return this.loadAllTestData().pipe(
      map(data => ({
        totalCustomers: data.customers.length,
        totalBills: data.bills.length,
        totalPayments: data.payments.length,
        totalVendors: data.vendors.length,
        activeCustomers: data.customers.filter(c => c.status === 'ACTIVE').length,
        pendingBills: data.bills.filter(b => b.status === 'PENDING').length,
        paidPayments: data.payments.filter(p => p.status === 'PAID').length,
        activeVendors: data.vendors.filter(v => v.status === 'ACTIVE').length
      }))
    );
  }
}