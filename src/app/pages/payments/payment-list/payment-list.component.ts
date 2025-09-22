import { Component, OnInit } from '@angular/core';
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
  filteredPayments: Payment[] = [];
  searchTerm: string = '';
  statusFilter: string = 'ALL';
  methodFilter: string = 'ALL';
  displayedColumns: string[] = ['paymentNumber', 'customerName', 'vendorName', 'amount', 'method', 'paymentDate', 'status', 'actions'];
  paymentStatuses = Object.values(PaymentStatus);
  paymentMethods = Object.values(PaymentMethod);

  constructor(
    private paymentService: PaymentService,
    private customerService: CustomerService,
    private vendorService: VendorService,
    private billService: BillService
  ) {}

  ngOnInit(): void {
    this.loadPayments();
  }

  private loadPayments(): void {
    this.paymentService.getAllPayments().subscribe(payments => {
      // Filter to show only 2025 payments
      this.payments = payments.filter(payment => payment.paymentDate.getFullYear() === 2025);
      this.filteredPayments = this.payments;
      this.populateNames();
    });
  }

  private populateNames(): void {
    this.payments.forEach(payment => {
      const customer = this.customerService.getCustomerById(payment.customerId);
      const vendor = this.vendorService.getVendorById(payment.vendorId);
      
      if (customer) {
        payment.customerName = `${customer.firstName} ${customer.lastName}`;
      }
      if (vendor) {
        payment.vendorName = vendor.name;
      }
    });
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

    this.filteredPayments = filtered;
  }

  getStatusLabel(status: PaymentStatus): string {
    return status.replace('_', ' ');
  }

  getStatusColor(status: PaymentStatus): string {
    switch (status) {
      case PaymentStatus.COMPLETED: return 'primary';
      case PaymentStatus.PENDING: return 'warn';
      case PaymentStatus.FAILED: return 'warn';
      case PaymentStatus.REFUNDED: return '';
      default: return '';
    }
  }

  getMethodLabel(method: PaymentMethod): string {
    return method.replace('_', ' ');
  }

  getTotalPaymentsCount(): number {
    return this.payments.filter(p => p.paymentDate.getFullYear() === 2025).length;
  }

  getTotalAmount(): number {
    return this.payments
      .filter(p => p.paymentDate.getFullYear() === 2025)
      .reduce((sum, payment) => sum + payment.amount, 0);
  }

  getCompletedAmount(): number {
    return this.payments
      .filter(payment => 
        payment.status === PaymentStatus.COMPLETED && 
        payment.paymentDate.getFullYear() === 2025
      )
      .reduce((sum, payment) => sum + payment.amount, 0);
  }

  getPendingAmount(): number {
    return this.payments
      .filter(payment => 
        payment.status === PaymentStatus.PENDING && 
        payment.paymentDate.getFullYear() === 2025
      )
      .reduce((sum, payment) => sum + payment.amount, 0);
  }
}
