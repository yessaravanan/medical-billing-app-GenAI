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
  yearFilter: string = 'ALL'; // Default to all years
  displayedColumns: string[] = ['billNumber', 'customerName', 'vendorName', 'billDate', 'totalAmount', 'status', 'actions'];
  billStatuses = Object.values(BillStatus);
  availableYears: number[] = [2023, 2024, 2025];
  showGoToTop = false;
  
  // Sorting properties
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';

  constructor(
    private billService: BillService,
    private customerService: CustomerService,
    private vendorService: VendorService
  ) {}

  ngOnInit(): void {
    this.loadBills();
  }

  private loadBills(): void {
    console.log('BillListComponent: Loading bills...');
    this.billService.getAllBills().subscribe(bills => {
      console.log('BillListComponent: Raw bills loaded:', bills.length);
      console.log('BillListComponent: Sample bill data:', bills.slice(0, 3).map(b => ({ 
        id: b.id, 
        billNumber: b.billNumber, 
        totalAmount: b.totalAmount, 
        status: b.status,
        year: b.billDate ? b.billDate.getFullYear() : 'invalid date'
      })));
      
      // Store all bills and apply current filter
      let bills_2025_count = 0;
      let bills_filtered_out = 0;
      let bills_2025_filtered_out = 0;
      
      this.bills = bills.filter(bill => {
        if (!bill.billDate) {
          console.warn('❌ Bill with no date found:', bill.billNumber, bill.id);
          bills_filtered_out++;
          return false;
        }
        
        // Handle both Date objects and date strings
        let billDate: Date;
        if (bill.billDate instanceof Date) {
          billDate = bill.billDate;
        } else {
          try {
            billDate = new Date(bill.billDate);
            if (isNaN(billDate.getTime())) {
              console.warn('❌ Bill with invalid date found:', bill.billNumber, bill.id, bill.billDate);
              bills_filtered_out++;
              return false;
            }
          } catch (e) {
            console.warn('❌ Bill with invalid date found:', bill.billNumber, bill.id, bill.billDate, e);
            bills_filtered_out++;
            return false;
          }
        }
        
        const year = billDate.getFullYear();
        if (year >= 2023 && year <= 2025) {
          if (year === 2025) {
            bills_2025_count++;
            console.log('✅ 2025 Bill found:', bill.billNumber, bill.id, bill.billDate);
          }
          return true;
        } else {
          if (year === 2025) {
            console.warn('❌ 2025 Bill filtered out due to year range:', bill.billNumber, bill.id, year);
            bills_2025_filtered_out++;
          }
          bills_filtered_out++;
          return false;
        }
      });
      
      console.log('📊 Bills filtering summary:');
      console.log('  Total bills processed:', bills.length);
      console.log('  Bills filtered out:', bills_filtered_out);
      console.log('  2025 bills found:', bills_2025_count);
      console.log('  2025 bills filtered out:', bills_2025_filtered_out);
      console.log('  Final bills count:', this.bills.length);
      
      console.log('BillListComponent: Loaded bills:', this.bills.length);
      
      // Apply current filters immediately
      this.applyFilters();
      console.log('BillListComponent: Bill statuses:', this.bills.map(b => b.status));
      
      this.filteredBills = this.bills;
      this.populateNames();
      
      // Log calculated amounts
      console.log('BillListComponent: Total amount:', this.getTotalAmount());
      console.log('BillListComponent: Paid amount:', this.getPaidAmount());
      console.log('BillListComponent: Pending amount:', this.getPendingAmount());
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
    console.log('🔍 Search changed:', this.searchTerm);
    this.applyFilters();
  }

  onStatusFilterChange(): void {
    this.applyFilters();
  }

  onYearFilterChange(): void {
    this.applyFilters();
  }

  private applyFilters(): void {
    let filtered = this.bills;

    // Apply search filter
    if (this.searchTerm.trim()) {
      console.log('🔍 Applying search filter for:', this.searchTerm);
      filtered = this.billService.searchBills(this.searchTerm);
      console.log('🔍 Search results:', filtered.length);
    }

    // Apply status filter
    if (this.statusFilter !== 'ALL') {
      filtered = filtered.filter(bill => bill.status === this.statusFilter);
    }

    // Apply year filter
    if (this.yearFilter !== 'ALL') {
      const selectedYear = parseInt(this.yearFilter);
      let year_filtered_count = 0;
      let year_filtered_out = 0;
      
      filtered = filtered.filter(bill => {
        if (!bill.billDate) {
          console.warn('❌ Year filter: Bill with no date:', bill.billNumber, bill.id);
          year_filtered_out++;
          return false;
        }
        
        // Handle both Date objects and date strings
        let billDate: Date;
        if (bill.billDate instanceof Date) {
          billDate = bill.billDate;
        } else {
          try {
            billDate = new Date(bill.billDate);
            if (isNaN(billDate.getTime())) {
              console.warn('❌ Year filter: Bill with invalid date:', bill.billNumber, bill.id, bill.billDate);
              year_filtered_out++;
              return false;
            }
          } catch (e) {
            console.warn('❌ Year filter: Bill with invalid date:', bill.billNumber, bill.id, bill.billDate, e);
            year_filtered_out++;
            return false;
          }
        }
        
        const billYear = billDate.getFullYear();
        if (billYear === selectedYear) {
          year_filtered_count++;
          if (selectedYear === 2025) {
            console.log('✅ Year filter 2025: Bill found:', bill.billNumber, bill.id, bill.billDate);
          }
          return true;
        } else {
          if (selectedYear === 2025 && billYear === 2025) {
            console.warn('❌ Year filter: 2025 Bill filtered out:', bill.billNumber, bill.id, billYear);
          }
          year_filtered_out++;
          return false;
        }
      });
      
      console.log(`📊 Year filter (${selectedYear}) summary:`);
      console.log('  Bills before year filter:', this.bills.length);
      console.log('  Bills after year filter:', filtered.length);
      console.log('  Bills filtered out by year:', year_filtered_out);
      console.log('  Bills matching year:', year_filtered_count);
    }

    this.filteredBills = filtered;
    console.log('🔍 Final filtered bills:', this.filteredBills.length);
    this.applySorting();
    
    // Final summary
    console.log('🎯 FINAL BILLS COUNT:', this.filteredBills.length);
    if (this.yearFilter === '2025') {
      console.log('🔍 2025 Bills Analysis Complete - Check above for any filtered out records');
    }
  }

  onSort(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    this.applySorting();
  }

  private applySorting(): void {
    if (!this.sortColumn) {
      return;
    }

    this.filteredBills = [...this.filteredBills].sort((a, b) => {
      let aValue: any;
      let bValue: any;

      switch (this.sortColumn) {
        case 'billNumber':
          aValue = a.billNumber;
          bValue = b.billNumber;
          break;
        case 'customerName':
          aValue = a.customerName || '';
          bValue = b.customerName || '';
          break;
        case 'vendorName':
          aValue = a.vendorName || '';
          bValue = b.vendorName || '';
          break;
        case 'billDate':
          aValue = a.billDate ? a.billDate.getTime() : 0;
          bValue = b.billDate ? b.billDate.getTime() : 0;
          break;
        case 'totalAmount':
          aValue = a.totalAmount;
          bValue = b.totalAmount;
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

  getStatusLabel(status: BillStatus): string {
    return status.replace('_', ' ');
  }

  getStatusColor(status: BillStatus): string {
    switch (status) {
      case BillStatus.PAID: return 'primary';
      case BillStatus.PENDING: return '';
      case BillStatus.OVERDUE: return 'warn';
      case BillStatus.CANCELLED: return '';
      default: return '';
    }
  }

  private getFilteredBillsForSummary(): Bill[] {
    let filtered = this.bills;
    
    // Apply year filter for summary
    if (this.yearFilter !== 'ALL') {
      const selectedYear = parseInt(this.yearFilter);
      filtered = filtered.filter(bill => {
        if (!bill.billDate) {
          return false;
        }
        
        // Handle both Date objects and date strings
        let billDate: Date;
        if (bill.billDate instanceof Date) {
          billDate = bill.billDate;
        } else {
          try {
            billDate = new Date(bill.billDate);
            if (isNaN(billDate.getTime())) {
              return false;
            }
          } catch (e) {
            return false;
          }
        }
        
        return billDate.getFullYear() === selectedYear;
      });
    }
    
    return filtered;
  }

  getTotalBillsCount(): number {
    return this.getFilteredBillsForSummary().length;
  }

  getTotalAmount(): number {
    return this.getFilteredBillsForSummary()
      .reduce((sum, bill) => sum + bill.totalAmount, 0);
  }

  getPaidAmount(): number {
    const paidBills = this.getFilteredBillsForSummary()
      .filter(b => b.status === 'PAID');
    
    return paidBills.reduce((sum, bill) => sum + bill.totalAmount, 0);
  }

  getPendingAmount(): number {
    const pendingBills = this.getFilteredBillsForSummary()
      .filter(b => b.status !== 'PAID');
    
    return pendingBills.reduce((sum, bill) => sum + bill.totalAmount, 0);
  }

  @HostListener('window:scroll', [])
  onWindowScroll() {
    this.showGoToTop = window.pageYOffset > 300;
  }

  scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}


