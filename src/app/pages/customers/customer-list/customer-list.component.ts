import { Component, OnInit } from '@angular/core';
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
import { FormsModule } from '@angular/forms';
import { CustomerService } from '../../../services';
import { Customer } from '../../../models';

@Component({
  selector: 'app-customer-list',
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
    FormsModule
  ],
  templateUrl: './customer-list.component.html',
  styleUrls: ['./customer-list.component.scss']
})
export class CustomerListComponent implements OnInit {
  customers: Customer[] = [];
  filteredCustomers: Customer[] = [];
  searchTerm: string = '';
  displayedColumns: string[] = ['name', 'email', 'phone', 'requirements', 'status', 'actions'];

  constructor(private customerService: CustomerService) {}

  ngOnInit(): void {
    this.loadCustomers();
  }

  private loadCustomers(): void {
    this.customerService.getAllCustomers().subscribe(customers => {
      console.log('CustomerListComponent: Loaded customers:', customers.length);
      console.log('CustomerListComponent: First few customers:', customers.slice(0, 3).map(c => ({ name: `${c.firstName} ${c.lastName}`, isActive: c.isActive })));
      this.customers = customers;
      this.filteredCustomers = customers;
    });
  }

  onSearchChange(): void {
    console.log('CustomerListComponent: Search term changed to:', this.searchTerm);
    console.log('CustomerListComponent: Total customers available:', this.customers.length);
    
    if (this.searchTerm.trim()) {
      this.filteredCustomers = this.customerService.searchCustomers(this.searchTerm);
      console.log('CustomerListComponent: Filtered customers after search:', this.filteredCustomers.length);
      console.log('CustomerListComponent: Search results:', this.filteredCustomers.map(c => `${c.firstName} ${c.lastName}`));
    } else {
      this.filteredCustomers = [...this.customers];
      console.log('CustomerListComponent: Showing all customers:', this.filteredCustomers.length);
    }
  }

  getCustomerName(customer: Customer): string {
    return `${customer.firstName} ${customer.lastName}`;
  }

  getRequirementsCount(customer: Customer): number {
    return customer.requirements.length;
  }

  getPendingRequirementsCount(customer: Customer): number {
    return customer.requirements.filter(req => req.status === 'PENDING').length;
  }

  testSearch(): void {
    console.log('CustomerListComponent: Manual search test triggered');
    this.searchTerm = 'Walter';
    this.onSearchChange();
  }
}
