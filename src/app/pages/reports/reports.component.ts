import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { FormsModule } from '@angular/forms';
import { VendorService, CustomerService, BillService, PaymentService } from '../../services';
import { RequirementStatus } from '../../models';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatFormFieldModule,
    MatDatepickerModule,
    MatNativeDateModule,
    FormsModule
  ],
  templateUrl: './reports.component.html',
  styleUrls: ['./reports.component.scss']
})
export class ReportsComponent implements OnInit {
  reportType: string = '';
  dateRange: string = 'month';
  startDate: Date = new Date();
  endDate: Date = new Date();
  
  // Report data
  summaryData: any = {};
  vendorData: any[] = [];
  customerData: any[] = [];
  billData: any[] = [];
  paymentData: any[] = [];

  reportTypes = [
    { value: 'vendors', label: 'Vendor Performance' },
    { value: 'customers', label: 'Customer Analysis' },
    { value: 'bills', label: 'Billing Report' },
    { value: 'payments', label: 'Payment Report' },
    { value: 'financial', label: 'Financial Summary' }
  ];

  dateRanges = [
    { value: 'week', label: 'Last Week' },
    { value: 'month', label: 'Last Month' },
    { value: 'quarter', label: 'Last Quarter' },
    { value: 'year', label: 'Last Year' },
    { value: 'custom', label: 'Custom Range' }
  ];

  constructor(
    private vendorService: VendorService,
    private customerService: CustomerService,
    private billService: BillService,
    private paymentService: PaymentService
  ) {}

  ngOnInit(): void {
    this.setDateRange();
    this.reloadTestData();
    // Don't generate report automatically - wait for user selection
  }

  reloadTestData(): void {
    console.log('Reports: Reloading test data...');
    this.vendorService.clearAndReloadTestData();
    this.customerService.clearAndReloadTestData();
    this.billService.clearAndReloadTestData();
    this.paymentService.clearAndReloadTestData();
  }

  onReportTypeChange(): void {
    this.generateReport();
  }

  onDateRangeChange(): void {
    this.setDateRange();
    this.generateReport();
  }

  private setDateRange(): void {
    // Set default date range to include 2025 data
    this.startDate = new Date('2025-01-01');
    this.endDate = new Date('2025-12-31');
    
    const now = new Date();
    
    switch (this.dateRange) {
      case 'week':
        this.endDate = new Date(now);
        this.startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        this.endDate = new Date(now);
        this.startDate = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
        break;
      case 'quarter':
        this.endDate = new Date(now);
        this.startDate = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
        break;
      case 'year':
        this.endDate = new Date(now);
        this.startDate = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
        break;
      case 'custom':
        // Keep existing dates
        break;
    }
  }

  generateReport(): void {
    switch (this.reportType) {
      case 'vendors':
        this.generateVendorReport();
        break;
      case 'customers':
        this.generateCustomerReport();
        break;
      case 'bills':
        this.generateBillReport();
        break;
      case 'payments':
        this.generatePaymentReport();
        break;
      case 'financial':
        this.generateFinancialReport();
        break;
    }
  }

  private generateSummaryReport(): void {
    this.vendorService.getAllVendors().subscribe(vendors => {
      this.customerService.getAllCustomers().subscribe(customers => {
        this.billService.getAllBills().subscribe(bills => {
          this.paymentService.getAllPayments().subscribe(payments => {
            this.summaryData = {
              totalVendors: vendors.length,
              activeVendors: vendors.filter(v => v.isActive).length,
              totalCustomers: customers.length,
              activeCustomers: customers.filter(c => c.isActive).length,
              totalBills: bills.length,
              paidBills: bills.filter(b => b.status === 'PAID').length,
              totalPayments: payments.length,
              pendingVariance: bills.reduce((sum, b) => sum + b.totalAmount, 0) - payments.reduce((sum, p) => sum + p.amount, 0)
            };
          });
        });
      });
    });
  }

  private generateVendorReport(): void {
    this.vendorService.getAllVendors().subscribe(vendors => {
      this.vendorData = vendors.map(vendor => ({
        ...vendor,
        labServicesCount: vendor.labDetails.length,
        availableServices: vendor.labDetails.filter(l => l.isAvailable).length
      }));
    });
  }

  private generateCustomerReport(): void {
    this.customerService.getAllCustomers().subscribe(customers => {
      this.customerData = customers.map(customer => ({
        ...customer,
        requirementsCount: customer.requirements?.length || 0,
        completedRequirements: customer.requirements?.filter(r => r.status === RequirementStatus.COMPLETED).length || 0
      }));
    });
  }

  private generateBillReport(): void {
    this.billService.getAllBills().subscribe(bills => {
      // Filter by date range, but if no data found, show all 2025 data
      let filteredBills = bills.filter(bill => {
        const billDate = new Date(bill.billDate);
        return billDate >= this.startDate && billDate <= this.endDate;
      });
      
      // If no data in date range, show all 2025 data
      if (filteredBills.length === 0) {
        filteredBills = bills.filter(bill => bill.billDate.getFullYear() === 2025);
      }
      
      this.billData = filteredBills;
      console.log('Bill Report Data:', this.billData);
    });
  }

  private generatePaymentReport(): void {
    this.paymentService.getAllPayments().subscribe(payments => {
      // Filter by date range, but if no data found, show all 2025 data
      let filteredPayments = payments.filter(payment => {
        const paymentDate = new Date(payment.paymentDate);
        return paymentDate >= this.startDate && paymentDate <= this.endDate;
      });
      
      // If no data in date range, show all 2025 data
      if (filteredPayments.length === 0) {
        filteredPayments = payments.filter(payment => payment.paymentDate && payment.paymentDate.getFullYear() === 2025);
      }
      
      this.paymentData = filteredPayments;
      console.log('Payment Report Data:', this.paymentData);
    });
  }

  private generateFinancialReport(): void {
    this.billService.getAllBills().subscribe(bills => {
      this.paymentService.getAllPayments().subscribe(payments => {
        // Filter by date range, but if no data found, show all 2025 data
        let filteredBills = bills.filter(bill => {
          const billDate = new Date(bill.billDate);
          return billDate >= this.startDate && billDate <= this.endDate;
        });
        
        let filteredPayments = payments.filter(payment => {
          const paymentDate = new Date(payment.paymentDate);
          return paymentDate >= this.startDate && paymentDate <= this.endDate;
        });

        // If no data in date range, show all 2025 data
        if (filteredBills.length === 0) {
          filteredBills = bills.filter(bill => bill.billDate.getFullYear() === 2025);
        }
        
        if (filteredPayments.length === 0) {
          filteredPayments = payments.filter(payment => payment.paymentDate && payment.paymentDate.getFullYear() === 2025);
        }

        this.summaryData = {
          totalBills: filteredBills.length,
          totalBillAmount: filteredBills.reduce((sum, b) => sum + b.totalAmount, 0),
          totalPayments: filteredPayments.length,
          totalPaymentAmount: filteredPayments.reduce((sum, p) => sum + p.amount, 0),
          outstandingAmount: filteredBills.reduce((sum, b) => sum + b.balanceAmount, 0)
        };
        
        console.log('Financial Report Data:', this.summaryData);
      });
    });
  }

  exportReport(): void {
    // Placeholder for export functionality
    console.log('Exporting report...', {
      type: this.reportType,
      dateRange: this.dateRange,
      startDate: this.startDate,
      endDate: this.endDate
    });
  }

  printReport(): void {
    window.print();
  }
}
