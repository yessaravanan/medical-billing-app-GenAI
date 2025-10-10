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
import { PaymentService } from '../../../services/payment.service';
import { PriceAnomalyChartsComponent } from '../../../components/price-anomaly-charts/price-anomaly-charts.component';

export interface AnomalyDetectionSummary {
  totalAnomalies: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  totalFinancialImpact: number;
  averageRiskScore: number;
  topVendor: string;
  recentAnomalies: PriceAnomaly[];
}

@Component({
  selector: 'app-anomaly-detection',
  host: { 'data-component-id': 'anomaly-detection' },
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
  templateUrl: './anomaly-detection.component.html',
  styleUrls: ['./anomaly-detection.component.scss']
})
export class AnomalyDetectionComponent implements OnInit {
  loading = true;
  anomalies: PriceAnomaly[] = [];
  stats: PriceAnomalyStats | null = null;
  vendorSummaries: VendorAnomalySummary[] = [];
  summary: AnomalyDetectionSummary = {
    totalAnomalies: 0,
    criticalCount: 0,
    highCount: 0,
    mediumCount: 0,
    lowCount: 0,
    totalFinancialImpact: 0,
    averageRiskScore: 0,
    topVendor: '',
    recentAnomalies: []
  };

  constructor(
    private priceAnomalyService: PriceAnomalyService,
    private billService: BillService,
    private vendorService: VendorService,
    private paymentService: PaymentService
  ) {}

  ngOnInit(): void {
    this.loadAllAnomalyData();
  }

  public loadAllAnomalyData(): void {
    this.loading = true;
    
    // Load all data using observables
    this.billService.getAllBills().subscribe({
      next: (bills) => {
        this.vendorService.getAllVendors().subscribe({
          next: (vendors) => {
            this.paymentService.getAllPayments().subscribe({
              next: (payments) => {
                try {
                  // Detect price anomalies
                  this.anomalies = this.priceAnomalyService.detectPriceAnomalies(bills || [], vendors || []);
                  
                  // Calculate stats
                  this.stats = this.priceAnomalyService.calculateAnomalyStats(this.anomalies);
                  
                  // Get vendor summaries
                  this.vendorSummaries = this.priceAnomalyService.getVendorAnomalySummary(this.anomalies);
                  
                  // Create summary
                  this.summary = this.createSummary();
                  
                } catch (error) {
                  console.error('Error processing anomaly data:', error);
                } finally {
                  this.loading = false;
                }
              },
              error: (error) => {
                console.error('Error loading payments:', error);
                this.loading = false;
              }
            });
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

  private createSummary(): AnomalyDetectionSummary {
    const recentAnomalies = this.anomalies
      .sort((a, b) => b.date.getTime() - a.date.getTime())
      .slice(0, 5);

    const topVendor = this.vendorSummaries.length > 0 
      ? this.vendorSummaries[0].vendorName 
      : 'N/A';

    const averageRiskScore = this.anomalies.length > 0
      ? this.anomalies.reduce((sum, a) => sum + a.riskScore, 0) / this.anomalies.length
      : 0;

    return {
      totalAnomalies: this.anomalies.length,
      criticalCount: this.stats?.criticalAnomalies || 0,
      highCount: this.stats?.highAnomalies || 0,
      mediumCount: this.stats?.mediumAnomalies || 0,
      lowCount: this.stats?.lowAnomalies || 0,
      totalFinancialImpact: this.stats?.totalFinancialImpact || 0,
      averageRiskScore: averageRiskScore,
      topVendor: topVendor,
      recentAnomalies: recentAnomalies
    };
  }

  getSeverityColor(severity: string): string {
    switch (severity) {
      case 'CRITICAL': return '#d32f2f';
      case 'HIGH': return '#f57c00';
      case 'MEDIUM': return '#fbc02d';
      case 'LOW': return '#689f38';
      default: return '#9e9e9e';
    }
  }

  getSeverityIcon(severity: string): string {
    switch (severity) {
      case 'CRITICAL': return 'error';
      case 'HIGH': return 'warning';
      case 'MEDIUM': return 'info';
      case 'LOW': return 'check_circle';
      default: return 'help';
    }
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  formatPercentage(value: number): string {
    return `${value.toFixed(1)}%`;
  }
}
