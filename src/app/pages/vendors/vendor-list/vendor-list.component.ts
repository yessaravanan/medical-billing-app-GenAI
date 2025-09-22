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
import { MatDialogModule } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { FormsModule } from '@angular/forms';
import { VendorService } from '../../../services';
import { Vendor, TestType } from '../../../models';

@Component({
  selector: 'app-vendor-list',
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
    MatDialogModule,
    MatSelectModule,
    FormsModule
  ],
  templateUrl: './vendor-list.component.html',
  styleUrls: ['./vendor-list.component.scss']
})
export class VendorListComponent implements OnInit {
  vendors: Vendor[] = [];
  filteredVendors: Vendor[] = [];
  searchTerm: string = '';
  statusFilter: string = 'ALL';
  displayedColumns: string[] = ['name', 'contactPerson', 'email', 'phone', 'labDetails', 'status', 'actions'];

  constructor(private vendorService: VendorService) {}

  ngOnInit(): void {
    this.loadVendors();
  }

  private loadVendors(): void {
    this.vendorService.getAllVendors().subscribe(vendors => {
      this.vendors = vendors;
      this.filteredVendors = vendors;
    });
  }

  onSearchChange(): void {
    if (this.searchTerm.trim()) {
      this.filteredVendors = this.vendorService.searchVendors(this.searchTerm);
    } else {
      this.filteredVendors = this.vendors;
    }
  }

  toggleVendorStatus(vendor: Vendor): void {
    this.vendorService.toggleVendorStatus(vendor.id);
  }

  deleteVendor(vendor: Vendor): void {
    if (confirm(`Are you sure you want to delete ${vendor.name}?`)) {
      this.vendorService.deleteVendor(vendor.id);
      this.loadVendors();
    }
  }

  getTestTypeLabel(testType: TestType): string {
    return testType.replace('_', ' ');
  }

  getLabDetailsCount(vendor: Vendor): number {
    return vendor.labDetails.length;
  }

  getAvailableLabDetailsCount(vendor: Vendor): number {
    return vendor.labDetails.filter(lab => lab.isAvailable).length;
  }

  getTotalVendorsCount(): number {
    return this.vendors.length;
  }

  getActiveVendorsCount(): number {
    return this.vendors.filter(vendor => vendor.isActive).length;
  }

  getTotalLabServicesCount(): number {
    return this.vendors.reduce((total, vendor) => total + vendor.labDetails.length, 0);
  }

  getAvailableServicesCount(): number {
    return this.vendors.reduce((total, vendor) => total + this.getAvailableLabDetailsCount(vendor), 0);
  }

  onStatusFilterChange(): void {
    this.applyFilters();
  }

  private applyFilters(): void {
    let filtered = this.vendors;

    // Apply search filter
    if (this.searchTerm.trim()) {
      filtered = this.vendorService.searchVendors(this.searchTerm);
    }

    // Apply status filter
    if (this.statusFilter !== 'ALL') {
      const isActive = this.statusFilter === 'true';
      filtered = filtered.filter(vendor => vendor.isActive === isActive);
    }

    this.filteredVendors = filtered;
  }

  getTestTypeIcon(testType: TestType): string {
    switch (testType) {
      case TestType.BLOOD: return 'bloodtype';
      case TestType.URINE: return 'science';
      case TestType.XRAY: return 'visibility';
      case TestType.MRI: return 'scanner';
      case TestType.CT_SCAN: return 'scanner';
      case TestType.ULTRASOUND: return 'healing';
      case TestType.ECHO: return 'favorite';
      default: return 'science';
    }
  }
}
