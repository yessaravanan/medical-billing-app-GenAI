import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { VendorService } from '../../../services';
import { Vendor, TestType } from '../../../models';

@Component({
  selector: 'app-vendor-details',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatDividerModule
  ],
  templateUrl: './vendor-details.component.html',
  styleUrls: ['./vendor-details.component.scss']
})
export class VendorDetailsComponent implements OnInit {
  vendor: Vendor | null = null;
  vendorId: string | null = null;

  constructor(
    private vendorService: VendorService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.vendorId = params['id'];
      if (this.vendorId) {
        this.loadVendor();
      }
    });
  }

  private loadVendor(): void {
    if (this.vendorId) {
      this.vendor = this.vendorService.getVendorById(this.vendorId) || null;
      if (!this.vendor) {
        this.router.navigate(['/vendors']);
      }
    }
  }

  toggleVendorStatus(): void {
    if (this.vendor) {
      this.vendorService.toggleVendorStatus(this.vendor.id);
      this.loadVendor();
    }
  }

  deleteVendor(): void {
    if (this.vendor && confirm(`Are you sure you want to delete ${this.vendor.name}?`)) {
      this.vendorService.deleteVendor(this.vendor.id);
      this.router.navigate(['/vendors']);
    }
  }

  getTestTypeLabel(testType: TestType): string {
    return testType.replace('_', ' ');
  }

  getAvailableLabDetailsCount(): number {
    return this.vendor?.labDetails.filter(lab => lab.isAvailable).length || 0;
  }

  getTotalLabDetailsCount(): number {
    return this.vendor?.labDetails.length || 0;
  }
}
