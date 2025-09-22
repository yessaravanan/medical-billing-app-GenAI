import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { BillService, PaymentService, CustomerService, VendorService } from '../../../services';
import { Bill, Payment, Customer, Vendor } from '../../../models';

@Component({
  selector: 'app-bill-details',
  standalone: true,
  imports: [
    CommonModule, 
    RouterModule, 
    MatCardModule, 
    MatButtonModule, 
    MatIconModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './bill-details.component.html',
  styleUrls: ['./bill-details.component.scss']
})
export class BillDetailsComponent implements OnInit {
  bill: Bill | null = null;
  payments: Payment[] = [];
  customer: Customer | null = null;
  vendor: Vendor | null = null;
  loading = true;
  error: string | null = null;

  constructor(
    private billService: BillService,
    private paymentService: PaymentService,
    private customerService: CustomerService,
    private vendorService: VendorService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.loadBillDetails();
  }

  private loadBillDetails(): void {
    const billId = this.route.snapshot.paramMap.get('id');
    
    if (!billId) {
      this.error = 'Bill ID not provided';
      this.loading = false;
      return;
    }

    try {
      const bill = this.billService.getBillById(billId);
      if (bill) {
        this.bill = bill;
        this.loadPaymentsForBill(billId);
        this.loadCustomerAndVendorDetails(bill.customerId, bill.vendorId);
      } else {
        this.error = 'Bill not found';
        this.loading = false;
      }
    } catch (error) {
      this.error = 'Failed to load bill details';
      this.loading = false;
      console.error('Error loading bill:', error);
    }
  }

  private loadPaymentsForBill(billId: string): void {
    try {
      this.paymentService.getPaymentsByBillId(billId).subscribe(payments => {
        this.payments = payments;
      });
    } catch (error) {
      console.error('Error loading payments:', error);
    }
  }

  private loadCustomerAndVendorDetails(customerId: string, vendorId: string): void {
    try {
      this.customer = this.customerService.getCustomerById(customerId) || null;
      this.vendor = this.vendorService.getVendorById(vendorId) || null;
      this.loading = false;
    } catch (error) {
      console.error('Error loading customer/vendor details:', error);
      this.loading = false;
    }
  }

  getStatusClass(status: string): string {
    return status.toLowerCase();
  }

  getPaymentStatusClass(status: string): string {
    return status.toLowerCase();
  }

  isOverdue(dueDate: Date): boolean {
    if (!dueDate) return false;
    const today = new Date();
    return dueDate < today;
  }

  editBill(): void {
    if (this.bill) {
      this.router.navigate(['/bills/edit', this.bill.id]);
    }
  }

  createPayment(): void {
    if (this.bill) {
      this.router.navigate(['/payments/new'], { 
        queryParams: { billId: this.bill.id } 
      });
    }
  }
}
