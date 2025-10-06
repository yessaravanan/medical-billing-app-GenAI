import { Component, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { take } from 'rxjs/operators';
import { PaymentService, CustomerService, VendorService, BillService } from '../../../services';
import { Payment, PaymentStatus, PaymentMethod } from '../../../models';

@Component({
  selector: 'app-payment-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatTableModule,
    MatChipsModule,
    MatMenuModule,
    MatSelectModule,
    FormsModule
  ],
  templateUrl: './payment-list.component.html',
  styleUrls: ['./payment-list.component.scss']
})
export class PaymentListComponent implements OnInit {
  payments: Payment[] = [];
  bills: any[] = []; // Add bills data for year filtering
  filteredPayments: Payment[] = [];
  searchTerm: string = '';
  statusFilter: string = 'ALL';
  methodFilter: string = 'ALL';
  yearFilter: string = 'ALL'; // Default to all years
  displayedColumns: string[] = ['billNumber', 'paymentNumber', 'customerName', 'vendorName', 'amount', 'method', 'paymentDate', 'status', 'actions'];
  paymentStatuses = Object.values(PaymentStatus);
  paymentMethods = Object.values(PaymentMethod);
  availableYears: number[] = [2023, 2024, 2025];
  
  // Sorting properties
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  showGoToTop = false;

  constructor(
    private paymentService: PaymentService,
    private customerService: CustomerService,
    private vendorService: VendorService,
    private billService: BillService
  ) {}

  ngOnInit(): void {
    // Load bills first, then payments (since payments filtering depends on bills)
    this.loadBills();
  }

  private loadPayments(): void {
    console.log('PaymentListComponent: Loading payments...');
    
    // Wait for all data to be loaded before populating names
    this.paymentService.getAllPayments().subscribe(payments => {
      console.log('PaymentListComponent: Raw payments loaded:', payments.length);
      console.log('PaymentListComponent: Sample payment data:', payments.slice(0, 3).map(p => ({ 
        id: p.id, 
        paymentNumber: p.paymentNumber, 
        customerId: p.customerId,
        vendorId: p.vendorId,
        amount: p.amount,
        year: p.paymentDate ? p.paymentDate.getFullYear() : 'invalid date'
      })));
      
      // Store all payments - no initial filtering, let the year filter handle it
      this.payments = payments;
      
      console.log('PaymentListComponent: Loaded payments:', this.payments.length);
      
      // Apply current filters immediately
      this.applyFilters();
      console.log('PaymentListComponent: Payment IDs and vendor IDs:', this.payments.slice(0, 5).map(p => ({
        paymentNumber: p.paymentNumber,
        customerId: p.customerId,
        vendorId: p.vendorId
      })));
      
      // Wait for customers and vendors to be loaded before populating names
      this.waitForDataAndPopulateNames();
    });
  }

  private waitForDataAndPopulateNames(): void {
    console.log('PaymentListComponent: Waiting for customer data to load...');
    
    // Wait for customer data to be available
    this.customerService.getAllCustomers().pipe(take(1)).subscribe(customers => {
      console.log('PaymentListComponent: Customer data loaded:', customers.length);
      this.populateNames();
    });
  }

  private loadBills(): void {
    this.billService.getAllBills().subscribe(bills => {
      this.bills = bills;
      console.log('PaymentListComponent: Loaded bills for year filtering:', this.bills.length);
      // Now load payments after bills are available
      this.loadPayments();
      // Re-apply filters after bills are loaded to ensure PENDING payments are properly filtered
      this.applyFilters();
    });
  }

  private populateNames(): void {
    console.log('PaymentListComponent: Populating names for', this.payments.length, 'payments');
    
    this.payments.forEach((payment, index) => {
      if (index < 5) { // Only log first 5 for debugging
        console.log(`PaymentListComponent: Processing payment ${index + 1}:`, {
          paymentNumber: payment.paymentNumber,
          customerId: payment.customerId,
          vendorId: payment.vendorId,
          vendorName: payment.vendorName
        });
      }
      
      // Populate customer name
      const customer = this.customerService.getCustomerById(payment.customerId);
      if (customer) {
        payment.customerName = `${customer.firstName} ${customer.lastName}`;
      }
      
      // Populate vendor name
      const vendor = this.vendorService.getVendorById(payment.vendorId);
      if (vendor) {
        payment.vendorName = vendor.name;
      } else {
        payment.vendorName = 'Unknown Vendor';
      }
      
      if (index < 5) { // Only log first 5 for debugging
        console.log(`PaymentListComponent: Found customer:`, customer ? `${customer.firstName} ${customer.lastName}` : 'Not found');
        console.log(`PaymentListComponent: Found vendor:`, vendor ? `${vendor.name} (ID: ${payment.vendorId})` : 'Not found');
      }
    });
    
    console.log('PaymentListComponent: Sample payments after name population:', this.payments.slice(0, 3).map(p => ({
      paymentNumber: p.paymentNumber,
      customerName: p.customerName,
      vendorName: p.vendorName
    })));
  }

  onSearchChange(): void {
    this.applyFilters();
  }

  onStatusFilterChange(): void {
    this.applyFilters();
  }

  onMethodFilterChange(): void {
    this.applyFilters();
  }

  onYearFilterChange(): void {
    this.applyFilters();
  }

  private applyFilters(): void {
    let filtered = this.payments;

    // Apply search filter
    if (this.searchTerm.trim()) {
      filtered = this.paymentService.searchPayments(this.searchTerm);
    }

    // Apply status filter
    if (this.statusFilter !== 'ALL') {
      filtered = filtered.filter(payment => payment.status === this.statusFilter);
    }

    // Apply method filter
    if (this.methodFilter !== 'ALL') {
      filtered = filtered.filter(payment => payment.method === this.methodFilter);
    }

    // Apply year filter
    if (this.yearFilter !== 'ALL') {
      const selectedYear = parseInt(this.yearFilter);
      filtered = filtered.filter(payment => {
        // For payments with null dates (PENDING, OVERDUE, CANCELLED), check their related bill's year
        if (!payment.paymentDate) {
          if (payment.billId && this.bills.length > 0) {
            // Find the related bill to check its year
            const relatedBill = this.bills.find(bill => bill.id === payment.billId);
            if (relatedBill && relatedBill.billDate) {
              try {
                const billDate = new Date(relatedBill.billDate);
                return billDate.getFullYear() === selectedYear;
              } catch (e) {
                console.warn('Error parsing bill date for payment', payment.paymentNumber, e);
                return false;
              }
            }
          }
          // If bills are not loaded yet, include PENDING payments and filter them later
          if (this.bills.length === 0) {
            console.log('Bills not loaded yet, including PENDING payment for later filtering:', payment.paymentNumber);
            return true;
          }
          return false;
        }
        // For payments with dates, check the year
        if (!(payment.paymentDate instanceof Date)) {
          return false;
        }
        return payment.paymentDate.getFullYear() === selectedYear;
      });
    }

    this.filteredPayments = filtered;
    this.applySorting();
  }

  getStatusLabel(status: PaymentStatus): string {
    return status.replace('_', ' ');
  }

  getStatusColor(status: PaymentStatus): string {
    switch (status) {
      case PaymentStatus.PAID: return 'primary';
      case PaymentStatus.PENDING: return 'warn';
      case PaymentStatus.CANCELLED: return '';
      default: return '';
    }
  }

  getMethodLabel(method: PaymentMethod): string {
    return method.replace('_', ' ');
  }

  getBillNumber(billId: string): string {
    if (!billId || this.bills.length === 0) {
      return 'Unknown Bill';
    }
    
    const bill = this.bills.find(b => b.id === billId);
    return bill ? bill.billNumber : 'Unknown Bill';
  }

  private getFilteredPaymentsForSummary(): Payment[] {
    let filtered = this.payments;
    
    // Apply year filter for summary
    if (this.yearFilter !== 'ALL') {
      const selectedYear = parseInt(this.yearFilter);
      filtered = filtered.filter(payment => {
        // For payments with null dates (PENDING, OVERDUE, CANCELLED), check their related bill's year
        if (!payment.paymentDate) {
          if (payment.billId && this.bills.length > 0) {
            // Find the related bill to check its year
            const relatedBill = this.bills.find(bill => bill.id === payment.billId);
            if (relatedBill && relatedBill.billDate) {
              try {
                const billDate = new Date(relatedBill.billDate);
                return billDate.getFullYear() === selectedYear;
              } catch (e) {
                return false;
              }
            }
          }
          return false;
        }
        // For payments with dates, check the year
        if (!(payment.paymentDate instanceof Date)) {
          return false;
        }
        return payment.paymentDate.getFullYear() === selectedYear;
      });
    }
    
    return filtered;
  }

  getTotalPaymentsCount(): number {
    return this.getFilteredPaymentsForSummary().length;
  }

  getTotalAmount(): number {
    return this.getFilteredPaymentsForSummary()
      .reduce((sum, payment) => sum + payment.amount, 0);
  }

  getPaidAmount(): number {
    return this.getFilteredPaymentsForSummary()
      .filter(payment => payment.status === PaymentStatus.PAID)
      .reduce((sum, payment) => sum + payment.amount, 0);
  }

  getPendingAmount(): number {
    return this.getFilteredPaymentsForSummary()
      .filter(payment => payment.status === PaymentStatus.PENDING)
      .reduce((sum, payment) => sum + payment.amount, 0);
  }

  // Sorting methods
  onSort(column: string): void {
    console.log('onSort called with column:', column);
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    console.log('Sorting by:', this.sortColumn, 'Direction:', this.sortDirection);
    this.applySorting();
  }

  private applySorting(): void {
    if (!this.sortColumn) return;

    console.log('applySorting called, filteredPayments length:', this.filteredPayments.length);
    // Create a new sorted array to trigger change detection
    this.filteredPayments = [...this.filteredPayments].sort((a, b) => {
      let aValue: any;
      let bValue: any;

      switch (this.sortColumn) {
        case 'billNumber':
          aValue = this.getBillNumber(a.billId);
          bValue = this.getBillNumber(b.billId);
          break;
        case 'paymentNumber':
          aValue = a.paymentNumber;
          bValue = b.paymentNumber;
          break;
        case 'customerName':
          aValue = a.customerName || '';
          bValue = b.customerName || '';
          break;
        case 'vendorName':
          aValue = a.vendorName || '';
          bValue = b.vendorName || '';
          break;
        case 'amount':
          aValue = a.amount;
          bValue = b.amount;
          break;
        case 'method':
          aValue = a.method;
          bValue = b.method;
          break;
        case 'paymentDate':
          aValue = a.paymentDate ? a.paymentDate.getTime() : 0;
          bValue = b.paymentDate ? b.paymentDate.getTime() : 0;
          break;
        case 'status':
          aValue = a.status;
          bValue = b.status;
          break;
        default:
          return 0;
      }

      if (aValue < bValue) {
        return this.sortDirection === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return this.sortDirection === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) {
      return 'unfold_more';
    }
    return this.sortDirection === 'asc' ? 'keyboard_arrow_up' : 'keyboard_arrow_down';
  }

  getSortClass(column: string): string {
    if (this.sortColumn !== column) {
      return '';
    }
    return this.sortDirection === 'asc' ? 'sort-asc' : 'sort-desc';
  }

  @HostListener('window:scroll', [])
  onWindowScroll() {
    this.showGoToTop = window.pageYOffset > 300;
  }

  scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
