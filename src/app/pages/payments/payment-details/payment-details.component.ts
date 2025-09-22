import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatTabsModule } from '@angular/material/tabs';
import { PaymentService, CustomerService, VendorService, BillService } from '../../../services';
import { Payment, PaymentStatus, PaymentMethod } from '../../../models';

@Component({
  selector: 'app-payment-details',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatDividerModule,
    MatTabsModule
  ],
  templateUrl: './payment-details.component.html',
  styleUrls: ['./payment-details.component.scss']
})
export class PaymentDetailsComponent implements OnInit {
  payment: Payment | null = null;
  paymentId: string | null = null;

  constructor(
    private paymentService: PaymentService,
    private customerService: CustomerService,
    private vendorService: VendorService,
    private billService: BillService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.paymentId = params['id'];
      if (this.paymentId) {
        this.loadPayment();
      }
    });
  }

  private loadPayment(): void {
    if (this.paymentId) {
      this.paymentService.getPaymentById(this.paymentId).subscribe(payment => {
        this.payment = payment || null;
        if (!this.payment) {
          this.router.navigate(['/payments']);
        }
      });
    }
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

  getMethodIcon(method: PaymentMethod): string {
    switch (method) {
      case PaymentMethod.CHECK: return 'account_balance';
      case PaymentMethod.EFT: return 'account_balance_wallet';
      case PaymentMethod.CASH: return 'money';
      case PaymentMethod.CREDIT_CARD: return 'credit_card';
      case PaymentMethod.WIRE_TRANSFER: return 'account_balance';
      default: return 'payment';
    }
  }
}
