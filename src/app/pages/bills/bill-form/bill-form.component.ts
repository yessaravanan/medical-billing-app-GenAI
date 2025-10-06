import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDividerModule } from '@angular/material/divider';
import { BillService, CustomerService, VendorService } from '../../../services';
import { Bill, BillFormData, BillStatus, Customer, Vendor } from '../../../models';

@Component({
  selector: 'app-bill-form',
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
  templateUrl: './bill-form.component.html',
  styleUrls: ['./bill-form.component.scss']
})
export class BillFormComponent implements OnInit {
  billForm: FormGroup;
  isEditMode = false;
  billId: string | null = null;
  customers: Customer[] = [];
  vendors: Vendor[] = [];
  billStatuses = Object.values(BillStatus);

  constructor(
    private fb: FormBuilder,
    private billService: BillService,
    private customerService: CustomerService,
    private vendorService: VendorService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.billForm = this.createForm();
  }

  ngOnInit(): void {
    this.loadCustomers();
    this.loadVendors();
    
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.isEditMode = true;
        this.billId = params['id'];
        this.loadBill();
      }
    });
  }

  private createForm(): FormGroup {
    return this.fb.group({
      billNumber: ['', [Validators.required, Validators.minLength(3)]],
      customerId: ['', Validators.required],
      vendorId: ['', Validators.required],
      billDate: [new Date(), Validators.required],
      dueDate: ['', Validators.required],
      lineItems: this.fb.array([]),
      taxRate: [0, [Validators.min(0), Validators.max(100)]],
      discountAmount: [0, [Validators.min(0)]],
      notes: [''],
      status: [BillStatus.PENDING, Validators.required]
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

  private loadBill(): void {
    if (this.billId) {
      const bill = this.billService.getBillById(this.billId);
      if (bill) {
        this.billForm.patchValue({
          billNumber: bill.billNumber,
          customerId: bill.customerId,
          vendorId: bill.vendorId,
          billDate: bill.billDate,
          dueDate: bill.dueDate,
          taxRate: bill.taxRate,
          discountAmount: bill.discountAmount,
          notes: bill.notes,
          status: bill.status
        });

        // Load line items
        const lineItemsArray = this.billForm.get('lineItems') as FormArray;
        lineItemsArray.clear();
        bill.lineItems.forEach(item => {
          this.addLineItem(item);
        });
      }
    }
  }

  get lineItemsArray(): FormArray {
    return this.billForm.get('lineItems') as FormArray;
  }

  addLineItem(item?: any): void {
    const lineItemForm = this.fb.group({
      description: [item?.description || '', Validators.required],
      quantity: [item?.quantity || 1, [Validators.required, Validators.min(1)]],
      unitPrice: [item?.unitPrice || 0, [Validators.required, Validators.min(0)]],
      totalPrice: [item?.totalPrice || 0, [Validators.required, Validators.min(0)]]
    });

    // Calculate total price when quantity or unit price changes
    lineItemForm.get('quantity')?.valueChanges.subscribe(() => this.calculateLineItemTotal(lineItemForm));
    lineItemForm.get('unitPrice')?.valueChanges.subscribe(() => this.calculateLineItemTotal(lineItemForm));

    this.lineItemsArray.push(lineItemForm);
  }

  removeLineItem(index: number): void {
    this.lineItemsArray.removeAt(index);
    this.calculateTotals();
  }

  private calculateLineItemTotal(lineItemForm: FormGroup): void {
    const quantity = lineItemForm.get('quantity')?.value || 0;
    const unitPrice = lineItemForm.get('unitPrice')?.value || 0;
    const totalPrice = quantity * unitPrice;
    lineItemForm.patchValue({ totalPrice }, { emitEvent: false });
    this.calculateTotals();
  }

  private calculateTotals(): void {
    const lineItems = this.lineItemsArray.value;
    const subtotal = lineItems.reduce((sum: number, item: any) => sum + (item.totalPrice || 0), 0);
    const taxRate = this.billForm.get('taxRate')?.value || 0;
    const discountAmount = this.billForm.get('discountAmount')?.value || 0;
    const taxAmount = (subtotal - discountAmount) * (taxRate / 100);
    const totalAmount = subtotal - discountAmount + taxAmount;

    this.billForm.patchValue({
      subtotal,
      taxAmount,
      totalAmount
    }, { emitEvent: false });
  }

  getSubtotal(): number {
    return this.lineItemsArray.value.reduce((sum: number, item: any) => sum + (item.totalPrice || 0), 0);
  }

  getTaxAmount(): number {
    const subtotal = this.getSubtotal();
    const discountAmount = this.billForm.get('discountAmount')?.value || 0;
    const taxRate = this.billForm.get('taxRate')?.value || 0;
    return (subtotal - discountAmount) * (taxRate / 100);
  }

  getTotalAmount(): number {
    const subtotal = this.getSubtotal();
    const discountAmount = this.billForm.get('discountAmount')?.value || 0;
    const taxAmount = this.getTaxAmount();
    return subtotal - discountAmount + taxAmount;
  }

  onSubmit(): void {
    if (this.billForm.valid) {
      const formData: BillFormData = {
        ...this.billForm.value,
        subtotal: this.getSubtotal(),
        taxAmount: this.getTaxAmount(),
        totalAmount: this.getTotalAmount(),
        lineItems: this.lineItemsArray.value
      };

      if (this.isEditMode && this.billId) {
        this.billService.updateBill(this.billId, formData);
      } else {
        this.billService.addBill(formData);
      }

      this.router.navigate(['/bills']);
    } else {
      this.markFormGroupTouched();
    }
  }

  onCancel(): void {
    this.router.navigate(['/bills']);
  }

  private markFormGroupTouched(): void {
    Object.keys(this.billForm.controls).forEach(key => {
      const control = this.billForm.get(key);
      control?.markAsTouched();

      if (control instanceof FormArray) {
        control.controls.forEach(arrayControl => {
          if (arrayControl instanceof FormGroup) {
            Object.keys(arrayControl.controls).forEach(nestedKey => {
              arrayControl.get(nestedKey)?.markAsTouched();
            });
          }
        });
      }
    });
  }

  getErrorMessage(controlName: string): string {
    const control = this.billForm.get(controlName);
    if (control?.hasError('required')) {
      return `${controlName} is required`;
    }
    if (control?.hasError('minlength')) {
      return `${controlName} must be at least ${control.errors?.['minlength'].requiredLength} characters`;
    }
    if (control?.hasError('min')) {
      return 'Value must be greater than 0';
    }
    if (control?.hasError('max')) {
      return 'Value must be less than 100';
    }
    return '';
  }
}
