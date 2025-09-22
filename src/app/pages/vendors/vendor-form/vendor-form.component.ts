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
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { VendorService } from '../../../services';
import { Vendor, VendorFormData, TestType } from '../../../models';

@Component({
  selector: 'app-vendor-form',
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
    MatCheckboxModule,
    MatChipsModule
  ],
  templateUrl: './vendor-form.component.html',
  styleUrls: ['./vendor-form.component.scss']
})
export class VendorFormComponent implements OnInit {
  vendorForm: FormGroup;
  isEditMode = false;
  vendorId: string | null = null;
  testTypes = Object.values(TestType);

  constructor(
    private fb: FormBuilder,
    private vendorService: VendorService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.vendorForm = this.createForm();
  }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.isEditMode = true;
        this.vendorId = params['id'];
        this.loadVendor();
      }
    });
  }

  private createForm(): FormGroup {
    return this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      contactPerson: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^[\+]?[1-9][\d]{0,15}$/)]],
      address: this.fb.group({
        street: ['', Validators.required],
        city: ['', Validators.required],
        state: ['', Validators.required],
        zipCode: ['', [Validators.required, Validators.pattern(/^\d{5}(-\d{4})?$/)]],
        country: ['', Validators.required]
      }),
      labDetails: this.fb.array([]),
      taxId: ['', Validators.required],
      licenseNumber: ['', Validators.required],
      isActive: [true]
    });
  }

  private loadVendor(): void {
    if (this.vendorId) {
      const vendor = this.vendorService.getVendorById(this.vendorId);
      if (vendor) {
        this.vendorForm.patchValue({
          name: vendor.name,
          contactPerson: vendor.contactPerson,
          email: vendor.email,
          phone: vendor.phone,
          address: vendor.address,
          taxId: vendor.taxId,
          licenseNumber: vendor.licenseNumber,
          isActive: vendor.isActive
        });

        // Clear existing lab details
        const labDetailsArray = this.vendorForm.get('labDetails') as FormArray;
        labDetailsArray.clear();

        // Add lab details
        vendor.labDetails.forEach(lab => {
          this.addLabDetail(lab);
        });
      }
    }
  }

  get labDetailsArray(): FormArray {
    return this.vendorForm.get('labDetails') as FormArray;
  }

  addLabDetail(labDetail?: any): void {
    const labDetailForm = this.fb.group({
      testType: [labDetail?.testType || '', Validators.required],
      testName: [labDetail?.testName || '', Validators.required],
      description: [labDetail?.description || '', Validators.required],
      price: [labDetail?.price || 0, [Validators.required, Validators.min(0)]],
      duration: [labDetail?.duration || '', Validators.required],
      isAvailable: [labDetail?.isAvailable ?? true]
    });

    this.labDetailsArray.push(labDetailForm);
  }

  removeLabDetail(index: number): void {
    this.labDetailsArray.removeAt(index);
  }

  onSubmit(): void {
    if (this.vendorForm.valid) {
      const formData: VendorFormData = this.vendorForm.value;

      if (this.isEditMode && this.vendorId) {
        this.vendorService.updateVendor(this.vendorId, formData);
      } else {
        this.vendorService.addVendor(formData);
      }

      this.router.navigate(['/vendors']);
    } else {
      this.markFormGroupTouched();
    }
  }

  onCancel(): void {
    this.router.navigate(['/vendors']);
  }

  private markFormGroupTouched(): void {
    Object.keys(this.vendorForm.controls).forEach(key => {
      const control = this.vendorForm.get(key);
      control?.markAsTouched();

      if (control instanceof FormGroup) {
        Object.keys(control.controls).forEach(nestedKey => {
          control.get(nestedKey)?.markAsTouched();
        });
      }
    });
  }

  getErrorMessage(controlName: string): string {
    const control = this.vendorForm.get(controlName);
    if (control?.hasError('required')) {
      return `${controlName} is required`;
    }
    if (control?.hasError('email')) {
      return 'Please enter a valid email';
    }
    if (control?.hasError('minlength')) {
      return `${controlName} must be at least ${control.errors?.['minlength'].requiredLength} characters`;
    }
    if (control?.hasError('pattern')) {
      return 'Please enter a valid format';
    }
    if (control?.hasError('min')) {
      return 'Value must be greater than 0';
    }
    return '';
  }

  getLabDetailErrorMessage(index: number, controlName: string): string {
    const labDetailForm = this.labDetailsArray.at(index) as FormGroup;
    const control = labDetailForm.get(controlName);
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
}
