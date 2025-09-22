import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatTabsModule } from '@angular/material/tabs';
import { CustomerService } from '../../../services';
import { Customer, Gender, Priority, RequirementStatus } from '../../../models';

@Component({
  selector: 'app-customer-details',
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
  templateUrl: './customer-details.component.html',
  styleUrls: ['./customer-details.component.scss']
})
export class CustomerDetailsComponent implements OnInit {
  customer: Customer | null = null;
  customerId: string | null = null;

  constructor(
    private customerService: CustomerService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.customerId = params['id'];
      if (this.customerId) {
        this.loadCustomer();
      }
    });
  }

  private loadCustomer(): void {
    if (this.customerId) {
      this.customer = this.customerService.getCustomerById(this.customerId) || null;
      if (!this.customer) {
        this.router.navigate(['/customers']);
      }
    }
  }

  getCustomerName(): string {
    return this.customer ? `${this.customer.firstName} ${this.customer.lastName}` : '';
  }

  getAge(): number {
    if (!this.customer) return 0;
    const today = new Date();
    const birthDate = new Date(this.customer.dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  }

  getGenderLabel(gender: Gender): string {
    return gender.replace('_', ' ');
  }

  getPriorityLabel(priority: Priority): string {
    return priority.replace('_', ' ');
  }

  getStatusLabel(status: RequirementStatus): string {
    return status.replace('_', ' ');
  }

  getPriorityColor(priority: Priority): string {
    switch (priority) {
      case Priority.URGENT: return 'warn';
      case Priority.HIGH: return 'accent';
      case Priority.MEDIUM: return 'primary';
      case Priority.LOW: return '';
      default: return '';
    }
  }

  getStatusColor(status: RequirementStatus): string {
    switch (status) {
      case RequirementStatus.COMPLETED: return 'primary';
      case RequirementStatus.IN_PROGRESS: return 'accent';
      case RequirementStatus.SCHEDULED: return '';
      case RequirementStatus.PENDING: return 'warn';
      case RequirementStatus.CANCELLED: return '';
      default: return '';
    }
  }

  getRequirementsCount(): number {
    return this.customer?.requirements.length || 0;
  }

  getPendingRequirementsCount(): number {
    return this.customer?.requirements.filter(req => req.status === RequirementStatus.PENDING).length || 0;
  }

  getCompletedRequirementsCount(): number {
    return this.customer?.requirements.filter(req => req.status === RequirementStatus.COMPLETED).length || 0;
  }
}
