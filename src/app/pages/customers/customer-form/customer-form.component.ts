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
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatChipsModule } from '@angular/material/chips';
import { CustomerService } from '../../../services';
import { Customer, CustomerFormData, Gender, Priority, RequirementStatus } from '../../../models';

@Component({
  selector: 'app-customer-form',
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
    MatDatepickerModule,
    MatNativeDateModule,
    MatChipsModule
  ],
  templateUrl: './customer-form.component.html',
  styleUrls: ['./customer-form.component.scss']
})
export class CustomerFormComponent implements OnInit {
  customerForm: FormGroup;
  isEditMode = false;
  customerId: string | null = null;
  genders = Object.values(Gender);
  priorities = Object.values(Priority);
  requirementStatuses = Object.values(RequirementStatus);

  constructor(
    private fb: FormBuilder,
    private customerService: CustomerService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.customerForm = this.createForm();
  }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.isEditMode = true;
        this.customerId = params['id'];
        this.loadCustomer();
      }
    });
  }

  private createForm(): FormGroup {
    return this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      dateOfBirth: ['', Validators.required],
      gender: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^[\+]?[1-9][\d]{0,15}$/)]],
      address: this.fb.group({
        street: ['', Validators.required],
        city: ['', Validators.required],
        state: ['', Validators.required],
        zipCode: ['', [Validators.required, Validators.pattern(/^\d{5}(-\d{4})?$/)]],
        country: ['', Validators.required]
      }),
      emergencyContact: this.fb.group({
        name: ['', Validators.required],
        relationship: ['', Validators.required],
        phone: ['', [Validators.required, Validators.pattern(/^[\+]?[1-9][\d]{0,15}$/)]]
      }),
      medicalHistory: [''],
      allergies: this.fb.array([]),
      insuranceInfo: this.fb.group({
        provider: ['', Validators.required],
        policyNumber: ['', Validators.required],
        groupNumber: [''],
        effectiveDate: ['', Validators.required],
        expiryDate: ['', Validators.required]
      }),
      requirements: this.fb.array([]),
      isActive: [true]
    });
  }

  private loadCustomer(): void {
    if (this.customerId) {
      const customer = this.customerService.getCustomerById(this.customerId);
      if (customer) {
        this.customerForm.patchValue({
          firstName: customer.firstName,
          lastName: customer.lastName,
          dateOfBirth: customer.dateOfBirth,
          gender: customer.gender,
          email: customer.email,
          phone: customer.phone,
          address: customer.address,
          emergencyContact: customer.emergencyContact,
          medicalHistory: customer.medicalHistory,
          insuranceInfo: customer.insuranceInfo,
          isActive: customer.isActive
        });

        // Load allergies
        const allergiesArray = this.customerForm.get('allergies') as FormArray;
        allergiesArray.clear();
        customer.allergies.forEach(allergy => {
          this.addAllergy(allergy);
        });

        // Load requirements
        const requirementsArray = this.customerForm.get('requirements') as FormArray;
        requirementsArray.clear();
        customer.requirements.forEach(req => {
          this.addRequirement(req);
        });
      }
    }
  }

  get allergiesArray(): FormArray {
    return this.customerForm.get('allergies') as FormArray;
  }

  get requirementsArray(): FormArray {
    return this.customerForm.get('requirements') as FormArray;
  }

  addAllergy(allergy: string = ''): void {
    const allergyForm = this.fb.group({
      value: [allergy, Validators.required]
    });
    this.allergiesArray.push(allergyForm);
  }

  removeAllergy(index: number): void {
    this.allergiesArray.removeAt(index);
  }

  addRequirement(requirement?: any): void {
    const requirementForm = this.fb.group({
      testType: [requirement?.testType || '', Validators.required],
      testName: [requirement?.testName || '', Validators.required],
      priority: [requirement?.priority || Priority.MEDIUM, Validators.required],
      status: [requirement?.status || RequirementStatus.PENDING, Validators.required],
      requestedDate: [requirement?.requestedDate || new Date(), Validators.required],
      scheduledDate: [requirement?.scheduledDate || ''],
      completedDate: [requirement?.completedDate || ''],
      notes: [requirement?.notes || ''],
      vendorId: [requirement?.vendorId || ''],
      estimatedCost: [requirement?.estimatedCost || 0, [Validators.min(0)]],
      actualCost: [requirement?.actualCost || 0, [Validators.min(0)]]
    });
    this.requirementsArray.push(requirementForm);
  }

  removeRequirement(index: number): void {
    this.requirementsArray.removeAt(index);
  }

  onSubmit(): void {
    if (this.customerForm.valid) {
      const formData: CustomerFormData = {
        ...this.customerForm.value,
        allergies: this.allergiesArray.value.map((allergy: any) => allergy.value),
        requirements: this.requirementsArray.value
      };

      if (this.isEditMode && this.customerId) {
        this.customerService.updateCustomer(this.customerId, formData);
      } else {
        this.customerService.addCustomer(formData);
      }

      this.router.navigate(['/customers']);
    } else {
      this.markFormGroupTouched();
    }
  }

  onCancel(): void {
    this.router.navigate(['/customers']);
  }

  private markFormGroupTouched(): void {
    Object.keys(this.customerForm.controls).forEach(key => {
      const control = this.customerForm.get(key);
      control?.markAsTouched();

      if (control instanceof FormGroup) {
        Object.keys(control.controls).forEach(nestedKey => {
          control.get(nestedKey)?.markAsTouched();
        });
      }
    });
  }

  getErrorMessage(controlName: string): string {
    const control = this.customerForm.get(controlName);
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
}
