import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDividerModule } from '@angular/material/divider';
import { PaymentService, CustomerService, VendorService, BillService } from '../../../services';
import { Payment, PaymentFormData, PaymentStatus, PaymentMethod, Customer, Vendor, Bill } from '../../../models';

@Component({
  selector: 'app-payment-form',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatDividerModule
  ],
  templateUrl: './payment-form.component.html',
  styleUrls: ['./payment-form.component.scss']
})
export class PaymentFormComponent implements OnInit {
  paymentForm: FormGroup;
  isEditMode = false;
  paymentId: string | null = null;
  customers: Customer[] = [];
  vendors: Vendor[] = [];
  bills: Bill[] = [];
  filteredBills: Bill[] = [];
  paymentStatuses = Object.values(PaymentStatus);
  paymentMethods = Object.values(PaymentMethod);
  selectedMethod: PaymentMethod = PaymentMethod.CHECK;

  constructor(
    private fb: FormBuilder,
    private paymentService: PaymentService,
    private customerService: CustomerService,
    private vendorService: VendorService,
    private billService: BillService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.paymentForm = this.createForm();
  }

  ngOnInit(): void {
    this.loadCustomers();
    this.loadVendors();
    this.loadBills();
    
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.isEditMode = true;
        this.paymentId = params['id'];
        this.loadPayment();
      }
    });

    this.route.queryParams.subscribe(params => {
      if (params['billId']) {
        this.paymentForm.patchValue({ billId: params['billId'] });
        this.onBillChange();
      }
    });
  }

  private createForm(): FormGroup {
    return this.fb.group({
      paymentNumber: [this.generatePaymentNumber(), [Validators.required, Validators.minLength(3)]],
      billId: ['', Validators.required],
      customerId: ['', Validators.required],
      vendorId: ['', Validators.required],
      paymentDate: [new Date(), Validators.required],
      amount: [null, [Validators.required, Validators.min(0.01)]],
      method: [PaymentMethod.CHECK, Validators.required],
      status: [PaymentStatus.PENDING, Validators.required],
      notes: [''],
      // Check details
      checkDetails: this.fb.group({
        checkNumber: [''],
        bankName: [''],
        accountNumber: [''],
        routingNumber: [''],
        checkDate: [''],
        clearedDate: ['']
      }),
      // EFT details
      eftDetails: this.fb.group({
        bankName: [''],
        accountNumber: [''],
        routingNumber: [''],
        transactionId: [''],
        processingDate: ['']
      })
    });
  }

  private loadCustomers(): void {
    this.customerService.getAllCustomers().subscribe(customers => {
      this.customers = customers;
    });
  }

  private loadVendors(): void {
    this.vendorService.getAllVendors().subscribe(vendors => {
      this.vendors = vendors;
    });
  }

  private loadBills(): void {
    this.billService.getAllBills().subscribe(bills => {
      this.bills = bills;
      this.filteredBills = bills;
    });
  }

  private loadPayment(): void {
    if (this.paymentId) {
      this.paymentService.getPaymentById(this.paymentId).subscribe(payment => {
        if (payment) {
          this.paymentForm.patchValue({
            paymentNumber: payment.paymentNumber,
            billId: payment.billId,
            customerId: payment.customerId,
            vendorId: payment.vendorId,
            paymentDate: payment.paymentDate,
            amount: payment.amount,
            method: payment.method,
            status: payment.status,
            notes: payment.notes,
            checkDetails: payment.checkDetails || {},
            eftDetails: payment.eftDetails || {}
          });
          this.selectedMethod = payment.method;
          this.onMethodChange();
        }
      });
    }
  }

  onMethodChange(): void {
    this.selectedMethod = this.paymentForm.get('method')?.value;
    
    // Clear method-specific details when method changes
    this.paymentForm.get('checkDetails')?.reset();
    this.paymentForm.get('eftDetails')?.reset();
  }

  onCustomerChange(): void {
    const customerId = this.paymentForm.get('customerId')?.value;
    if (customerId) {
      this.filteredBills = this.bills.filter(bill => bill.customerId === customerId);
      this.paymentForm.patchValue({ billId: '' });
    } else {
      this.filteredBills = this.bills;
    }
  }

  onBillChange(): void {
    const billId = this.paymentForm.get('billId')?.value;
    if (billId) {
      const bill = this.bills.find(b => b.id === billId);
      if (bill) {
        this.paymentForm.patchValue({
          customerId: bill.customerId,
          vendorId: bill.vendorId,
          amount: bill.balanceAmount || bill.totalAmount
        });
      }
    }
  }

  onSubmit(): void {
    if (this.paymentForm.valid) {
      const formData: PaymentFormData = {
        ...this.paymentForm.value,
        checkDetails: this.selectedMethod === PaymentMethod.CHECK ? this.paymentForm.get('checkDetails')?.value : undefined,
        eftDetails: this.selectedMethod === PaymentMethod.EFT ? this.paymentForm.get('eftDetails')?.value : undefined
      };

      if (this.isEditMode && this.paymentId) {
        this.paymentService.updatePayment(this.paymentId, formData);
      } else {
        this.paymentService.addPayment(formData);
      }

      this.router.navigate(['/payments']);
    } else {
      this.markFormGroupTouched();
    }
  }

  onCancel(): void {
    this.router.navigate(['/payments']);
  }

  private markFormGroupTouched(): void {
    Object.keys(this.paymentForm.controls).forEach(key => {
      const control = this.paymentForm.get(key);
      control?.markAsTouched();

      if (control instanceof FormGroup) {
        Object.keys(control.controls).forEach(nestedKey => {
          control.get(nestedKey)?.markAsTouched();
        });
      }
    });
  }

  getErrorMessage(controlName: string): string {
    const control = this.paymentForm.get(controlName);
    if (control?.hasError('required')) {
      return `${controlName} is required`;
    }
    if (control?.hasError('minlength')) {
      return `${controlName} must be at least ${control.errors?.['minlength'].requiredLength} characters`;
    }
    if (control?.hasError('min')) {
      return 'Value must be greater than 0';
    }
    return '';
  }

  getStatusLabel(status: PaymentStatus): string {
    return status.replace('_', ' ');
  }

  private generatePaymentNumber(): string {
    return `PAY-${Date.now()}`;
  }

  getMethodLabel(method: PaymentMethod): string {
    return method.replace('_', ' ');
  }
}
