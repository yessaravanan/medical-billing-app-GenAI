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
import { BillService, CustomerService, VendorService } from '../../../services';
import { Bill, BillStatus } from '../../../models';

@Component({
  selector: 'app-bill-list',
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
  templateUrl: './bill-list.component.html',
  styleUrls: ['./bill-list.component.scss']
})
export class BillListComponent implements OnInit {
  bills: Bill[] = [];
  filteredBills: Bill[] = [];
  searchTerm: string = '';
  statusFilter: string = 'ALL';
  displayedColumns: string[] = ['billNumber', 'customerName', 'vendorName', 'billDate', 'totalAmount', 'status', 'actions'];
  billStatuses = Object.values(BillStatus);

  constructor(
    private billService: BillService,
    private customerService: CustomerService,
    private vendorService: VendorService
  ) {}

  ngOnInit(): void {
    this.loadBills();
  }

  private loadBills(): void {
    this.billService.getAllBills().subscribe(bills => {
      // Filter to show only 2025 bills
      this.bills = bills.filter(bill => bill.billDate.getFullYear() === 2025);
      this.filteredBills = this.bills;
      this.populateNames();
    });
  }

  private populateNames(): void {
    this.bills.forEach(bill => {
      const customer = this.customerService.getCustomerById(bill.customerId);
      const vendor = this.vendorService.getVendorById(bill.vendorId);
      
      if (customer) {
        bill.customerName = `${customer.firstName} ${customer.lastName}`;
      }
      if (vendor) {
        bill.vendorName = vendor.name;
      }
    });
  }

  onSearchChange(): void {
    this.applyFilters();
  }

  onStatusFilterChange(): void {
    this.applyFilters();
  }

  private applyFilters(): void {
    let filtered = this.bills;

    // Apply search filter
    if (this.searchTerm.trim()) {
      filtered = this.billService.searchBills(this.searchTerm);
    }

    // Apply status filter
    if (this.statusFilter !== 'ALL') {
      filtered = filtered.filter(bill => bill.status === this.statusFilter);
    }

    this.filteredBills = filtered;
  }

  getStatusLabel(status: BillStatus): string {
    return status.replace('_', ' ');
  }

  getStatusColor(status: BillStatus): string {
    switch (status) {
      case BillStatus.PAID: return 'primary';
      case BillStatus.PARTIALLY_PAID: return 'accent';
      case BillStatus.PENDING: return '';
      case BillStatus.SENT: return '';
      case BillStatus.OVERDUE: return 'warn';
      case BillStatus.DRAFT: return '';
      case BillStatus.CANCELLED: return '';
      default: return '';
    }
  }

  getTotalBillsCount(): number {
    return this.bills.filter(b => b.billDate.getFullYear() === 2025).length;
  }

  getTotalAmount(): number {
    return this.bills
      .filter(b => b.billDate.getFullYear() === 2025)
      .reduce((sum, bill) => sum + bill.totalAmount, 0);
  }

  getPaidAmount(): number {
    return this.bills
      .filter(b => b.billDate.getFullYear() === 2025)
      .reduce((sum, bill) => sum + bill.paidAmount, 0);
  }

  getPendingAmount(): number {
    return this.getTotalAmount() - this.getPaidAmount();
  }
}
