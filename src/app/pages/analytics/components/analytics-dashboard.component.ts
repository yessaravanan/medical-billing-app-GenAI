import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { AnalyticsService } from '../../../services/analytics.service';
import { FinancialMetrics, CustomerInsights, VendorPerformance } from '../../../models/analytics.model';

@Component({
  selector: 'app-analytics-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    MatChipsModule
  ],
  templateUrl: './analytics-dashboard.component.html',
  styleUrls: ['./analytics-dashboard.component.scss']
})
export class AnalyticsDashboardComponent implements OnInit {
  financialMetrics: FinancialMetrics | null = null;
  customerInsights: CustomerInsights | null = null;
  vendorPerformance: VendorPerformance | null = null;

  constructor(private analyticsService: AnalyticsService) {}

  ngOnInit(): void {
    this.loadData();
  }

  private loadData(): void {
    this.analyticsService.getFinancialMetrics().subscribe(metrics => {
      this.financialMetrics = metrics;
    });

    this.analyticsService.getCustomerInsights().subscribe(insights => {
      this.customerInsights = insights;
    });

    this.analyticsService.getVendorPerformance().subscribe(performance => {
      this.vendorPerformance = performance;
    });
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(value);
  }

  formatPercentage(value: number): string {
    return `${(value * 100).toFixed(1)}%`;
  }

  getRiskColor(riskScore: number): string {
    if (riskScore > 0.7) return 'warn';
    if (riskScore > 0.4) return 'accent';
    return 'primary';
  }

  getTotalRevenue(): number {
    if (!this.financialMetrics?.revenueTrends) return 0;
    return this.financialMetrics.revenueTrends.reduce((sum, trend) => sum + trend.revenue, 0);
  }

  getTotalOutstanding(): number {
    if (!this.financialMetrics?.outstandingBalances) return 0;
    return this.financialMetrics.outstandingBalances.reduce((sum, balance) => sum + balance.amount, 0);
  }

  getCollectionRate(): number {
    return this.financialMetrics?.paymentEfficiency?.collectionRate || 0;
  }

  getTotalCustomers(): number {
    if (!this.customerInsights?.customerSegments) return 0;
    return this.customerInsights.customerSegments.reduce((sum, segment) => sum + segment.count, 0);
  }

  getSegmentPercentage(segmentCount: number): number {
    const total = this.getTotalCustomers();
    return total > 0 ? (segmentCount / total) * 100 : 0;
  }
}
