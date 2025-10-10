import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatBadgeModule } from '@angular/material/badge';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { RouterModule } from '@angular/router';
import { PriceAnomalyService, PriceAnomaly, PriceAnomalyStats, VendorAnomalySummary } from '../../../services/price-anomaly.service';
import { BillService } from '../../../services/bill.service';
import { VendorService } from '../../../services/vendor.service';
import { PriceAnomalyChartsComponent } from '../../../components/price-anomaly-charts/price-anomaly-charts.component';

@Component({
  selector: 'app-price-anomaly-dashboard',
  host: { 'data-component-id': 'price-anomaly-dashboard' },
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatChipsModule,
    MatTooltipModule,
    MatMenuModule,
    MatDividerModule,
    MatBadgeModule,
    MatSnackBarModule,
    RouterModule,
    PriceAnomalyChartsComponent
  ],
  templateUrl: './price-anomaly-dashboard.component.html',
  styleUrls: ['./price-anomaly-dashboard.component.scss']
})
export class PriceAnomalyDashboardComponent implements OnInit {
  loading = true;
  anomalies: PriceAnomaly[] = [];
  stats: PriceAnomalyStats | null = null;
  vendorSummaries: VendorAnomalySummary[] = [];

  // Filter options
  selectedSeverity: string = 'all';
  selectedVendor: string = 'all';
  dateRange: { start: Date | null, end: Date | null } = { start: null, end: null };

  constructor(
    private priceAnomalyService: PriceAnomalyService,
    private billService: BillService,
    private vendorService: VendorService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  public loadData(): void {
    this.loading = true;
    
    // Load bills and vendors using observables
    this.billService.getAllBills().subscribe({
      next: (bills) => {
        this.vendorService.getAllVendors().subscribe({
          next: (vendors) => {
            try {
              // Detect anomalies
              this.anomalies = this.priceAnomalyService.detectPriceAnomalies(bills || [], vendors || []);
              
              // Calculate stats
              this.stats = this.priceAnomalyService.calculateAnomalyStats(this.anomalies);
              
              // Get vendor summaries
              this.vendorSummaries = this.priceAnomalyService.getVendorAnomalySummary(this.anomalies);
              
            } catch (error) {
              console.error('Error processing anomaly data:', error);
            } finally {
              this.loading = false;
            }
          },
          error: (error) => {
            console.error('Error loading vendors:', error);
            this.loading = false;
          }
        });
      },
      error: (error) => {
        console.error('Error loading bills:', error);
        this.loading = false;
      }
    });
  }

  get filteredAnomalies(): PriceAnomaly[] {
    let filtered = [...this.anomalies];

    // Filter by severity
    if (this.selectedSeverity !== 'all') {
      filtered = filtered.filter(anomaly => 
        anomaly.severity.toLowerCase() === this.selectedSeverity.toLowerCase()
      );
    }

    // Filter by vendor
    if (this.selectedVendor !== 'all') {
      filtered = filtered.filter(anomaly => anomaly.vendorName === this.selectedVendor);
    }

    // Filter by date range
    if (this.dateRange.start) {
      filtered = filtered.filter(anomaly => anomaly.date >= this.dateRange.start!);
    }
    if (this.dateRange.end) {
      filtered = filtered.filter(anomaly => anomaly.date <= this.dateRange.end!);
    }

    return filtered;
  }

  get filteredStats(): PriceAnomalyStats {
    const filteredAnomalies = this.filteredAnomalies;
    return this.priceAnomalyService.calculateAnomalyStats(filteredAnomalies);
  }

  get uniqueVendors(): string[] {
    return [...new Set(this.anomalies.map(a => a.vendorName))].sort();
  }

  clearFilters(): void {
    this.selectedSeverity = 'all';
    this.selectedVendor = 'all';
    this.dateRange = { start: null, end: null };
  }

  exportData(): void {
    // Simple CSV export
    const csvContent = this.generateCSV();
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'price-anomalies.csv';
    link.click();
    window.URL.revokeObjectURL(url);
  }

  private generateCSV(): string {
    const headers = ['Test Name', 'Vendor', 'Base Price', 'Actual Price', 'Increase %', 'Increase Amount', 'Severity', 'Risk Score', 'Date'];
    const rows = this.filteredAnomalies.map(anomaly => [
      anomaly.testName,
      anomaly.vendorName,
      anomaly.basePrice.toFixed(2),
      anomaly.actualPrice.toFixed(2),
      anomaly.increasePercent.toFixed(2),
      anomaly.increaseAmount.toFixed(2),
      anomaly.severity,
      anomaly.riskScore.toFixed(1),
      anomaly.date.toISOString().split('T')[0]
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }
}
