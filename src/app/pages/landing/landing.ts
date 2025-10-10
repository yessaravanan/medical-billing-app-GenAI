import { Component, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { BillService, PaymentService, VendorService } from '../../services';
import { Bill, Payment, Vendor } from '../../models';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    MatIconModule,
    MatSelectModule,
    MatButtonModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatFormFieldModule,
    MatInputModule
  ],
  templateUrl: './landing.html',
  styleUrls: ['./landing.scss']
})
export class LandingComponent implements OnInit, AfterViewInit {
  @ViewChild('paymentChart', { static: false }) paymentChart!: ElementRef<HTMLCanvasElement>;
  
  selectedStatusFilter = 'all';
  selectedChartFilter = 'all';
  selectedChartVendor = 'all';
  filteredInvoices: any[] = [];
  bills: Bill[] = [];
  payments: Payment[] = [];
  vendors: Vendor[] = [];
  
  // New filter properties
  selectedTimeRange = 'all';
  selectedVendor = 'all';
  customDateRange = {
    start: null as Date | null,
    end: null as Date | null
  };
  
  // Pagination properties
  currentPage = 1;
  pageSize = 10;
  totalItems = 0;
  
  // Selection properties
  selectAll = false;
  selectedBills: Set<string> = new Set();
  
  // Sorting properties
  sortColumn = 'billDate';
  sortDirection: 'asc' | 'desc' = 'desc';

  constructor(
    private router: Router,
    private billService: BillService,
    private paymentService: PaymentService,
    private vendorService: VendorService
  ) {}

  sampleInvoices = [
    {
      invoiceNumber: 'INV-001',
      billId: 'bill-1',
      date: '2025-01-15',
      amount: 1250.00,
      status: 'Paid',
      overdueStatus: 'Paid',
      vendorName: 'Dr. Smith Clinic',
      vendorType: 'Medical Practice',
      vendorInitials: 'DS',
      selected: false
    },
    {
      invoiceNumber: 'INV-002',
      billId: 'bill-2',
      date: '2025-01-14',
      amount: 850.00,
      status: 'Pending',
      overdueStatus: 'Pending',
      vendorName: 'ABC Hospital',
      vendorType: 'Hospital',
      vendorInitials: 'AH',
      selected: false
    },
    {
      invoiceNumber: 'INV-003',
      billId: 'bill-3',
      date: '2025-01-13',
      amount: 2100.00,
      status: 'Overdue',
      overdueStatus: 'Overdue',
      vendorName: 'City Medical Center',
      vendorType: 'Medical Center',
      vendorInitials: 'CM',
      selected: false
    },
    {
      invoiceNumber: 'INV-004',
      billId: 'bill-4',
      date: '2025-01-12',
      amount: 750.00,
      status: 'Paid',
      overdueStatus: 'Paid',
      vendorName: 'Family Health Clinic',
      vendorType: 'Clinic',
      vendorInitials: 'FH',
      selected: false
    },
    {
      invoiceNumber: 'INV-005',
      billId: 'bill-5',
      date: '2025-01-11',
      amount: 1800.00,
      status: 'Pending',
      overdueStatus: 'Pending',
      vendorName: 'Regional Hospital',
      vendorType: 'Hospital',
      vendorInitials: 'RH',
      selected: false
    },
    {
      invoiceNumber: 'INV-006',
      billId: 'bill-6',
      date: '2025-01-10',
      amount: 950.00,
      status: 'Overdue',
      overdueStatus: 'Overdue',
      vendorName: 'Specialty Clinic',
      vendorType: 'Specialty',
      vendorInitials: 'SC',
      selected: false
    },
    {
      invoiceNumber: 'INV-007',
      date: '2025-01-09',
      amount: 1400.00,
      status: 'Paid',
      overdueStatus: 'Paid',
      vendorName: 'Community Health',
      vendorType: 'Community',
      vendorInitials: 'CH'
    },
    {
      invoiceNumber: 'INV-008',
      date: '2025-01-08',
      amount: 1100.00,
      status: 'Pending',
      overdueStatus: 'Pending',
      vendorName: 'Metro Medical',
      vendorType: 'Medical Group',
      vendorInitials: 'MM',
      selected: false
    }
  ];

  ngOnInit(): void {
    // Component initialization
    this.filteredInvoices = [];
    
    // Load real data
    this.loadRealData();
    
    // Ensure chart is created by default
    setTimeout(() => {
      this.createCharts();
    }, 500);
  }

  private loadRealData(): void {
    // Load bills
    this.billService.getAllBills().subscribe(bills => {
      this.bills = bills;
      this.updateWorkQueue();
    });

    // Load payments
    this.paymentService.getAllPayments().subscribe(payments => {
      this.payments = payments;
    });

    // Load vendors
    this.vendorService.getAllVendors().subscribe(vendors => {
      // Sort vendors alphabetically by name
      this.vendors = vendors.sort((a, b) => a.name.localeCompare(b.name));
      // Recreate chart after vendors are loaded
      setTimeout(() => {
        this.createCharts();
      }, 100);
    });
  }

  private updateWorkQueue(): void {
    // Show all bills by default (not just current year)
    this.filteredInvoices = this.bills
      .filter(bill => {
        // Show PENDING and OVERDUE bills from any year
        return bill.status === 'PENDING' || bill.status === 'OVERDUE';
      })
      .map(bill => ({
        ...bill,
        selected: false
      }));
    
    // Apply default sorting (Date desc)
    this.applySorting();
    
    this.totalItems = this.filteredInvoices.length;
    this.currentPage = 1; // Reset to first page when data changes
  }

  onStatusFilterChange(event: any): void {
    this.selectedStatusFilter = event.value;
    this.filterInvoices();
  }

  onTimeRangeFilterChange(event: any): void {
    this.selectedTimeRange = event.value;
    this.filterInvoices();
  }

  onVendorFilterChange(event: any): void {
    this.selectedVendor = event.value;
    this.filterInvoices();
  }

  onCustomDateChange(): void {
    if (this.selectedTimeRange === 'custom_range') {
      this.filterInvoices();
    }
  }

  onSort(column: string): void {
    if (this.sortColumn === column) {
      // Toggle direction if same column
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      // New column, default to ascending
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    
    this.applySorting();
  }

  private applySorting(): void {
    if (!this.sortColumn) return;
    
    this.filteredInvoices.sort((a, b) => {
      let aValue: any;
      let bValue: any;
      
      switch (this.sortColumn) {
        case 'billNumber':
          aValue = a.billNumber || '';
          bValue = b.billNumber || '';
          break;
        case 'billDate':
          aValue = new Date(a.billDate);
          bValue = new Date(b.billDate);
          break;
        case 'amount':
          aValue = parseFloat(a.totalAmount) || 0;
          bValue = parseFloat(b.totalAmount) || 0;
          break;
        case 'status':
          aValue = a.status || '';
          bValue = b.status || '';
          break;
        case 'vendorName':
          aValue = a.vendorName || '';
          bValue = b.vendorName || '';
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

  private filterInvoices(): void {
    let filteredBills = this.bills;

    // Apply status filter
    if (this.selectedStatusFilter === 'all') {
      filteredBills = filteredBills.filter(bill => 
        bill.status === 'PENDING' || bill.status === 'OVERDUE'
      );
    } else {
      filteredBills = filteredBills.filter(bill => 
        bill.status === this.selectedStatusFilter
      );
    }

    // Apply time range filter
    filteredBills = this.applyTimeRangeFilter(filteredBills);

    // Apply vendor filter
    if (this.selectedVendor !== 'all') {
      filteredBills = filteredBills.filter(bill => 
        bill.vendorId === this.selectedVendor
      );
    }

    this.filteredInvoices = filteredBills.map(bill => ({
      ...bill,
      selected: false
    }));
    
    // Apply sorting if a sort column is selected
    if (this.sortColumn) {
      this.applySorting();
    }
    
    this.totalItems = this.filteredInvoices.length;
    this.currentPage = 1; // Reset to first page when filtering
  }

  private applyTimeRangeFilter(bills: Bill[]): Bill[] {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    
    switch (this.selectedTimeRange) {
      case 'all':
        // Show all bills (no time filtering)
        return bills;
      
      case 'current_month':
        return bills.filter(bill => {
          const billDate = new Date(bill.billDate);
          return billDate.getFullYear() === currentYear && 
                 billDate.getMonth() === currentMonth;
        });
      
      case 'prev_month':
        const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
        const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
        return bills.filter(bill => {
          const billDate = new Date(bill.billDate);
          return billDate.getFullYear() === prevYear && 
                 billDate.getMonth() === prevMonth;
        });
      
      case 'last_quarter':
        const quarterStart = new Date(currentYear, Math.floor(currentMonth / 3) * 3 - 3, 1);
        const quarterEnd = new Date(currentYear, Math.floor(currentMonth / 3) * 3, 0);
        return bills.filter(bill => {
          const billDate = new Date(bill.billDate);
          return billDate >= quarterStart && billDate <= quarterEnd;
        });
      
      case 'custom_range':
        if (this.customDateRange.start && this.customDateRange.end) {
          const startDate = new Date(this.customDateRange.start);
          const endDate = new Date(this.customDateRange.end);
          
          // Set time to start of day for start date and end of day for end date
          startDate.setHours(0, 0, 0, 0);
          endDate.setHours(23, 59, 59, 999);
          
          const filteredBills = bills.filter(bill => {
            const billDate = new Date(bill.billDate);
            return billDate >= startDate && billDate <= endDate;
          });
          
          // If no results found, show a broader range (extend by 30 days on each side)
          if (filteredBills.length < 3) {
            const extendedStart = new Date(startDate);
            const extendedEnd = new Date(endDate);
            extendedStart.setDate(extendedStart.getDate() - 30);
            extendedEnd.setDate(extendedEnd.getDate() + 30);
            
            return bills.filter(bill => {
              const billDate = new Date(bill.billDate);
              return billDate >= extendedStart && billDate <= extendedEnd;
            });
          }
          
          return filteredBills;
        }
        // If no custom range is set, show all bills
        return bills;
      
      default:
        // Default to showing all bills if no specific filter is selected
        return bills;
    }
  }

  onChartFilterChange(event: any): void {
    this.selectedChartFilter = event.value;
    this.createCharts();
  }

  onChartVendorChange(event: any): void {
    this.selectedChartVendor = event.value;
    this.createCharts();
  }


  ngAfterViewInit(): void {
    // Add a delay to ensure the canvas is properly rendered
    setTimeout(() => {
      this.createCharts();
    }, 1000);

    // Recreate chart on window resize
    window.addEventListener('resize', () => {
      setTimeout(() => {
        this.createCharts();
      }, 100);
    });
  }

  private createCharts(): void {
    // Create Payment by Vendor Chart with real data
    if (this.paymentChart) {
      const canvas = this.paymentChart.nativeElement;
      const ctx = canvas.getContext('2d');
      
      if (ctx) {
        // Set canvas size with minimum dimensions
        const container = canvas.parentElement;
        if (container) {
          const containerWidth = container.clientWidth || 400;
          const containerHeight = container.clientHeight || 300;
          
          // Set canvas size
          canvas.width = containerWidth;
          canvas.height = containerHeight;
          
          // Set display size for high DPI displays
          canvas.style.width = containerWidth + 'px';
          canvas.style.height = containerHeight + 'px';
        }
        
        // Get real payment data by vendor
        const paymentData = this.getPaymentByVendorData();

        // Draw the chart with real data
        this.drawPaymentByVendorChart(ctx, paymentData);
      } else {
        console.error('Could not get 2D context from canvas');
      }
    } else {
      console.error('Payment chart canvas not found');
    }
  }


  private drawPieChart(ctx: CanvasRenderingContext2D, data: any): void {
    const canvas = ctx.canvas;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 20;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let currentAngle = 0;
    const total = data.data.reduce((sum: number, value: number) => sum + value, 0);

    data.data.forEach((value: number, index: number) => {
      const sliceAngle = (value / total) * 2 * Math.PI;

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
      ctx.closePath();
      ctx.fillStyle = data.colors[index];
      ctx.fill();

      currentAngle += sliceAngle;
    });
  }

  // Action button methods
  viewSelectedInvoices(): void {
    const selectedInvoices = this.filteredInvoices.filter(invoice => invoice.selected);
    if (selectedInvoices.length === 0) {
      alert('Please select at least one invoice to view.');
      return;
    }
    console.log('Viewing selected invoices:', selectedInvoices);
    // Navigate to bills page
    this.router.navigate(['/bills']);
  }

  approveSelectedInvoices(): void {
    const selectedInvoices = this.filteredInvoices.filter(invoice => invoice.selected && invoice.status !== 'Paid');
    if (selectedInvoices.length === 0) {
      alert('Please select at least one non-paid invoice to approve.');
      return;
    }
    console.log('Approving selected invoices:', selectedInvoices);
    // Update invoice status to Paid
    selectedInvoices.forEach(invoice => {
      invoice.status = 'Paid';
    });
    // TODO: Implement approval functionality
  }

  denySelectedInvoices(): void {
    const selectedInvoices = this.filteredInvoices.filter(invoice => invoice.selected && invoice.status !== 'Paid');
    if (selectedInvoices.length === 0) {
      alert('Please select at least one non-paid invoice to deny.');
      return;
    }
    console.log('Denying selected invoices:', selectedInvoices);
    // Update invoice status to Denied
    selectedInvoices.forEach(invoice => {
      invoice.status = 'Denied';
    });
    // TODO: Implement denial functionality
  }

  hasNonPaidInvoices(): boolean {
    return this.filteredInvoices.some(bill => bill.selected && bill.status !== 'PAID');
  }

  viewBillDetails(billId: string): void {
    this.router.navigate(['/bills/view', billId]);
  }

  // Real data calculation methods
  getTotalPayoutMTD(): number {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();

    return this.payments
      .filter(payment => {
        const paymentDate = new Date(payment.paymentDate);
        return paymentDate.getMonth() === currentMonth && 
               paymentDate.getFullYear() === currentYear &&
               payment.status === 'PAID';
      })
      .reduce((total, payment) => total + payment.amount, 0);
  }

  getPaidBillsCountMTD(): number {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();

    return this.payments
      .filter(payment => {
        const paymentDate = new Date(payment.paymentDate);
        return paymentDate.getMonth() === currentMonth && 
               paymentDate.getFullYear() === currentYear &&
               payment.status === 'PAID';
      }).length;
  }

  getPendingInvoicesCount(): number {
    const currentYear = new Date().getFullYear();
    
    return this.bills.filter(bill => {
      const billYear = new Date(bill.billDate).getFullYear();
      return billYear === currentYear && bill.status === 'PENDING';
    }).length;
  }

  getPendingInvoicesAmount(): number {
    const currentYear = new Date().getFullYear();
    
    return this.bills
      .filter(bill => {
        const billYear = new Date(bill.billDate).getFullYear();
        return billYear === currentYear && bill.status === 'PENDING';
      })
      .reduce((total, bill) => total + bill.totalAmount, 0);
  }

  getOverduePaymentsCount(): number {
    const currentYear = new Date().getFullYear();
    
    return this.bills.filter(bill => {
      const billYear = new Date(bill.billDate).getFullYear();
      return billYear === currentYear && bill.status === 'OVERDUE';
    }).length;
  }

  getOverduePaymentsAmount(): number {
    const currentYear = new Date().getFullYear();
    
    return this.bills
      .filter(bill => {
        const billYear = new Date(bill.billDate).getFullYear();
        return billYear === currentYear && bill.status === 'OVERDUE';
      })
      .reduce((total, bill) => total + bill.totalAmount, 0);
  }

  // Helper methods for vendor display
  getVendorInitials(vendorName: string): string {
    if (!vendorName) return '??';
    const words = vendorName.split(' ');
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return vendorName.substring(0, 2).toUpperCase();
  }

  getVendorType(vendorName: string): string {
    // Simple logic to determine vendor type based on name
    if (vendorName.toLowerCase().includes('hospital')) return 'Hospital';
    if (vendorName.toLowerCase().includes('clinic')) return 'Clinic';
    if (vendorName.toLowerCase().includes('medical')) return 'Medical Center';
    if (vendorName.toLowerCase().includes('lab')) return 'Laboratory';
    return 'Healthcare Provider';
  }

  getVendorShortForm(vendorName: string): string {
    // Create short forms for vendor names
    const shortForms: { [key: string]: string } = {
      'ALLSCRIPTS HEALTHCARE': 'AH',
      'AMERICAN PARA PROFESSIONAL': 'APP',
      'CERNER': 'CER',
      'CLINICAL REFERENCE LABORATORY': 'CRL',
      'DILIGENCE INTERNATIONAL GRP LLC': 'DIG',
      'ENOAH ISOLUTIONS INC': 'EIS',
      'EPIC SYSTEMS CORPORATION': 'ESC',
      'EXAMONE WORLD WIDE INC': 'EWW',
      'EXPRESS IMAGING SERVICES': 'EIS',
      'LABONE INC': 'LAB',
      'LEXISNEXIS RISK SOLUTIONS INC': 'LRS',
      'LONG TERM CARE GROUP INC': 'LTC',
      'MEDVIRGINIA INC': 'MED',
      'MILLIMAN SOLUTIONS LLC': 'MSL',
      'NATIONAL CREDIT REPORTING': 'NCR',
      'PARAMEDS COM INC': 'PCI',
      'PORTAMEDIC INC': 'PMI'
    };
    
    return shortForms[vendorName] || vendorName.substring(0, 3).toUpperCase();
  }


  // Pagination methods
  onPageSizeChange(event: any): void {
    this.pageSize = parseInt(event.value);
    this.currentPage = 1; // Reset to first page when page size changes
  }

  getPaginatedBills(): any[] {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    return this.filteredInvoices.slice(startIndex, endIndex);
  }

  getTotalPages(): number {
    return Math.ceil(this.totalItems / this.pageSize);
  }

  getStartIndex(): number {
    return (this.currentPage - 1) * this.pageSize;
  }

  getEndIndex(): number {
    return Math.min(this.getStartIndex() + this.pageSize, this.totalItems);
  }

  // Selection methods
  toggleSelectAll(): void {
    console.log('🔄 Toggle Select All clicked. Current selectAll:', this.selectAll);
    console.log('📋 Work queue bills:', this.filteredInvoices.length);
    console.log('📋 Visible bills:', this.getPaginatedBills().length);
    
    if (this.selectAll) {
      // Deselect all visible bills in work queue
      this.getPaginatedBills().forEach(bill => this.selectedBills.delete(bill.id));
      this.selectAll = false;
      console.log('✅ Deselected all visible work queue bills');
    } else {
      // Select all visible bills in work queue only
      this.getPaginatedBills().forEach(bill => this.selectedBills.add(bill.id));
      this.selectAll = true;
      console.log('✅ Selected all visible work queue bills:', this.getPaginatedBills().length);
    }
  }

  onBillSelectionChange(bill: any): void {
    console.log('🔄 Bill selection changed for:', bill.billNumber);
    console.log('📊 Bill currently selected:', this.selectedBills.has(bill.id));
    
    if (this.selectedBills.has(bill.id)) {
      this.selectedBills.delete(bill.id);
      console.log('✅ Deselected bill:', bill.billNumber);
    } else {
      this.selectedBills.add(bill.id);
      console.log('✅ Selected bill:', bill.billNumber);
    }
    
    // Update select all state
    this.updateSelectAllState();
  }

  isBillSelected(billId: string): boolean {
    return this.selectedBills.has(billId);
  }

  private updateSelectAllState(): void {
    const visibleBills = this.getPaginatedBills();
    if (visibleBills.length === 0) {
      this.selectAll = false;
      return;
    }
    
    const selectedVisibleCount = visibleBills.filter(bill => this.selectedBills.has(bill.id)).length;
    this.selectAll = selectedVisibleCount === visibleBills.length;
    
    console.log('📊 Selected visible count:', selectedVisibleCount);
    console.log('📊 Visible bills:', visibleBills.length);
    console.log('📊 Select all state:', this.selectAll);
  }

  getSelectedBillsCount(): number {
    return this.selectedBills.size;
  }

  getSelectedVisibleBillsCount(): number {
    const visibleBills = this.getPaginatedBills();
    return visibleBills.filter(bill => this.selectedBills.has(bill.id)).length;
  }

  getWorkQueueBillsCount(): number {
    return this.filteredInvoices.length;
  }

  // Bulk actions
  approveSelectedBills(): void {
    const selectedBills = this.getSelectedBills();
    console.log('✅ Approving bills:', selectedBills.map(b => b.billNumber));
    
    // Show confirmation dialog
    if (confirm(`Are you sure you want to approve ${selectedBills.length} bills?`)) {
      // TODO: Implement actual approval logic
      alert(`Approved ${selectedBills.length} bills successfully!`);
      this.clearSelection();
    }
  }

  denySelectedBills(): void {
    const selectedBills = this.getSelectedBills();
    console.log('❌ Denying bills:', selectedBills.map(b => b.billNumber));
    
    // Show confirmation dialog
    if (confirm(`Are you sure you want to deny ${selectedBills.length} bills?`)) {
      // TODO: Implement actual denial logic
      alert(`Denied ${selectedBills.length} bills successfully!`);
      this.clearSelection();
    }
  }

  clearSelection(): void {
    this.selectedBills.clear();
    this.selectAll = false;
    console.log('🧹 Cleared all selections');
  }

  getSelectedBills(): any[] {
    return this.filteredInvoices.filter(bill => this.selectedBills.has(bill.id));
  }

  getTotalItems(): number {
    return this.totalItems;
  }

  goToFirstPage(): void {
    this.currentPage = 1;
  }

  goToPreviousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  goToNextPage(): void {
    if (this.currentPage < this.getTotalPages()) {
      this.currentPage++;
    }
  }

  goToLastPage(): void {
    this.currentPage = this.getTotalPages();
  }

  // Payment by Vendor Chart Methods
  private getPaymentByVendorData(): any {
    // Get all payments and group by vendor
    const vendorPayments = new Map<string, number>();
    
    console.log('Vendors loaded:', this.vendors.length);
    console.log('Payments loaded:', this.payments.length);
    
    this.payments.forEach(payment => {
      // Apply payment status filter
      let includePayment = false;
      if (this.selectedChartFilter === 'all') {
        includePayment = true;
      } else if (this.selectedChartFilter === 'paid' && payment.status === 'PAID') {
        includePayment = true;
      } else if (this.selectedChartFilter === 'pending' && payment.status === 'PENDING') {
        includePayment = true;
      }

      // Apply vendor filter
      if (includePayment) {
        // Get vendor name from vendorId
        const vendor = this.vendors.find(v => v.id.toString() === payment.vendorId);
        const vendorName = vendor ? vendor.name : 'Unknown Vendor';
        
        if (!vendor) {
          console.log('Vendor not found for payment:', payment.paymentNumber, 'vendorId:', payment.vendorId);
        }
        
        // If specific vendor is selected, only include that vendor
        if (this.selectedChartVendor !== 'all') {
          const selectedVendor = this.vendors.find(v => v.id.toString() === this.selectedChartVendor);
          if (selectedVendor && vendor && vendor.id === selectedVendor.id) {
            const currentTotal = vendorPayments.get(vendorName) || 0;
            vendorPayments.set(vendorName, currentTotal + payment.amount);
          }
        } else {
          // Include all vendors
          const currentTotal = vendorPayments.get(vendorName) || 0;
          vendorPayments.set(vendorName, currentTotal + payment.amount);
        }
      }
    });

    // Convert to arrays for chart and sort by vendor name
    const labels: string[] = [];
    const data: number[] = [];
    const colors: string[] = [];

    const colorPalette = [
      '#3498db', '#e74c3c', '#2ecc71', '#f39c12', '#9b59b6',
      '#1abc9c', '#34495e', '#e67e22', '#95a5a6', '#f1c40f',
      '#8e44ad', '#16a085', '#27ae60', '#2980b9', '#d35400'
    ];

    // Sort vendors alphabetically by name
    const sortedVendors = Array.from(vendorPayments.entries()).sort((a, b) => a[0].localeCompare(b[0]));

    let colorIndex = 0;
    sortedVendors.forEach(([vendorName, total]) => {
      // Use short form for chart display
      const shortForm = this.getVendorShortForm(vendorName);
      labels.push(shortForm);
      data.push(total);
      colors.push(colorPalette[colorIndex % colorPalette.length]);
      colorIndex++;
    });

    return {
      labels,
      datasets: [{
        label: 'Payment Amount',
        data,
        backgroundColor: colors,
        borderColor: colors.map(color => this.darkenColor(color, 20)),
        borderWidth: 2
      }]
    };
  }

  private drawPaymentByVendorChart(ctx: CanvasRenderingContext2D, chartData: any): void {
    const canvas = ctx.canvas;
    const width = canvas.width;
    const height = canvas.height;
    const padding = 80;
    const chartWidth = width - 2 * padding;
    const chartHeight = height - 2 * padding;

    // Clear canvas with gradient background
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#f8f9fa');
    gradient.addColorStop(1, '#ffffff');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    if (chartData.labels.length === 0) {
      // No data message
      ctx.fillStyle = '#666';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No payment data available', width / 2, height / 2);
      return;
    }

    // Draw bars with improved styling - increase spacing to prevent overlapping
    const barWidth = Math.max(30, chartWidth / chartData.labels.length * 0.5);
    const barSpacing = chartWidth / chartData.labels.length;
    const maxValue = Math.max(...chartData.datasets[0].data);

    // Draw Y-axis with grid lines
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    
    // Grid lines
    for (let i = 0; i <= 5; i++) {
      const y = padding + (chartHeight / 5) * i;
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }

    // Y-axis line
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.stroke();

    // Draw Y-axis title (rotated)
    ctx.save();
    ctx.fillStyle = '#666';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.translate(20, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Payment Amount ($)', 0, 0);
    ctx.restore();

    // X-axis line
    ctx.beginPath();
    ctx.moveTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();

    // Draw bars with shadows and gradients
    chartData.datasets[0].data.forEach((value: number, index: number) => {
      const barHeight = Math.max(10, (value / maxValue) * chartHeight);
      const x = padding + index * barSpacing + (barSpacing - barWidth) / 2;
      const y = height - padding - barHeight;

      // Draw shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
      ctx.fillRect(x + 2, y + 2, barWidth, barHeight);

      // Draw bar with gradient
      const barGradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
      barGradient.addColorStop(0, chartData.datasets[0].backgroundColor[index]);
      barGradient.addColorStop(1, this.darkenColor(chartData.datasets[0].backgroundColor[index], 30));
      
      ctx.fillStyle = barGradient;
      ctx.fillRect(x, y, barWidth, barHeight);

      // Draw border
      ctx.strokeStyle = chartData.datasets[0].borderColor[index];
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, barWidth, barHeight);

      // Draw value on top of bar
      ctx.fillStyle = '#333';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('$' + value.toLocaleString(), x + barWidth / 2, y - 8);

      // Draw vendor name (rotated 45 degrees from bottom to top)
      ctx.save();
      ctx.fillStyle = '#666';
      ctx.font = '10px Arial'; // Smaller font to reduce overlapping
      ctx.textAlign = 'left';
      ctx.translate(x + barWidth / 2, height - padding + 25); // Move further down
      ctx.rotate(-Math.PI / 4); // -45 degrees (bottom to top)
      const vendorName = chartData.labels[index]; // No truncation
      ctx.fillText(vendorName, 0, 0);
      ctx.restore();
    });

    // Draw Y-axis labels
    ctx.fillStyle = '#666';
    ctx.font = '11px Arial';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
      const value = (maxValue / 5) * (5 - i);
      const y = padding + (chartHeight / 5) * i;
      ctx.fillText('$' + Math.round(value).toLocaleString(), padding - 10, y + 4);
    }

    // Draw X-axis label
    ctx.fillStyle = '#666';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Vendor', width / 2, height - 10);


    // Draw title
    ctx.fillStyle = '#2c3e50';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Payment by Vendor (YTD)', width / 2, 30);
  }


  private darkenColor(color: string, percent: number): string {
    const num = parseInt(color.replace("#", ""), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) - amt;
    const G = (num >> 8 & 0x00FF) - amt;
    const B = (num & 0x0000FF) - amt;
    return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
      (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
      (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
  }
}
