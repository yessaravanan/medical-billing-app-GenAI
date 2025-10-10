import { Component, Input, OnInit, OnChanges, SimpleChanges } from '@angular/core';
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
import { PriceAnomaly, PriceAnomalyStats, VendorAnomalySummary } from '../../services/price-anomaly.service';

@Component({
  selector: 'app-price-anomaly-charts',
  host: { 'data-component-id': 'price-anomaly-charts' },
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
    MatSnackBarModule
  ],
  templateUrl: './price-anomaly-charts.component.html',
  styleUrls: ['./price-anomaly-charts.component.scss']
})
export class PriceAnomalyChartsComponent implements OnInit, OnChanges {
  @Input() anomalies: PriceAnomaly[] = [];
  @Input() stats: PriceAnomalyStats | null = null;
  @Input() vendorSummaries: VendorAnomalySummary[] = [];

  // Chart data properties
  spikeScatterData: any = {};
  severityBarData: any = {};
  vendorAnomalyData: any = {};
  timeTrendData: any = {};

  // Chart options
  spikeScatterOptions: any = {};
  severityBarOptions: any = {};
  vendorAnomalyOptions: any = {};
  timeTrendOptions: any = {};

  ngOnInit(): void {
    this.setupCharts();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['anomalies'] || changes['stats'] || changes['vendorSummaries']) {
      this.setupCharts();
    }
  }

  private setupCharts(): void {
    this.setupSpikeScatterChart();
    this.setupSeverityBarChart();
    this.setupVendorAnomalyChart();
    this.setupTimeTrendChart();
  }

  private setupSpikeScatterChart(): void {
    this.spikeScatterData = {
      datasets: [{
        label: 'Price Spikes',
        data: this.anomalies.map(anomaly => ({
          x: anomaly.basePrice,
          y: anomaly.actualPrice,
          backgroundColor: this.getSeverityColor(anomaly.severity)
        })),
        backgroundColor: this.anomalies.map(anomaly => this.getSeverityColor(anomaly.severity))
      }]
    };

    this.spikeScatterOptions = {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: 'Price Spike Anomaly Detection',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: false
        }
      },
      scales: {
        x: {
          title: {
            display: true,
            text: 'Base Price ($)'
          }
        },
        y: {
          title: {
            display: true,
            text: 'Actual Price ($)'
          }
        }
      }
    };
  }

  private setupSeverityBarChart(): void {
    if (!this.stats) return;

    this.severityBarData = {
      labels: ['Critical', 'High', 'Medium', 'Low'],
      datasets: [{
        label: 'Anomaly Count',
        data: [
          this.stats.criticalAnomalies,
          this.stats.highAnomalies,
          this.stats.mediumAnomalies,
          this.stats.lowAnomalies
        ],
        backgroundColor: ['#d32f2f', '#f57c00', '#fbc02d', '#689f38']
      }]
    };

    this.severityBarOptions = {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: 'Anomaly Severity Distribution',
          font: { size: 16, weight: 'bold' }
        }
      },
      scales: {
        y: {
          beginAtZero: true
        }
      }
    };
  }

  private setupVendorAnomalyChart(): void {
    this.vendorAnomalyData = {
      labels: this.vendorSummaries.map(v => v.vendorName),
      datasets: [{
        label: 'Anomaly Count',
        data: this.vendorSummaries.map(v => v.anomalyCount),
        backgroundColor: '#2196f3'
      }]
    };

    this.vendorAnomalyOptions = {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: 'Vendor Anomaly Risk Analysis',
          font: { size: 16, weight: 'bold' }
        }
      },
      scales: {
        y: {
          beginAtZero: true
        }
      }
    };
  }

  private setupTimeTrendChart(): void {
    const monthlyData = this.prepareTimeTrendData();
    
    this.timeTrendData = {
      labels: monthlyData.labels,
      datasets: [{
        label: 'Anomaly Count',
        data: monthlyData.counts,
        borderColor: '#ff5722',
        backgroundColor: 'rgba(255, 87, 34, 0.1)',
        fill: true
      }]
    };

    this.timeTrendOptions = {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: 'Price Anomaly Trends Over Time',
          font: { size: 16, weight: 'bold' }
        }
      },
      scales: {
        y: {
          beginAtZero: true
        }
      }
    };
  }

  private prepareTimeTrendData(): { labels: string[], counts: number[] } {
    const monthlyCounts = new Map<string, number>();
    
    this.anomalies.forEach(anomaly => {
      const monthKey = `${anomaly.date.getFullYear()}-${(anomaly.date.getMonth() + 1).toString().padStart(2, '0')}`;
      monthlyCounts.set(monthKey, (monthlyCounts.get(monthKey) || 0) + 1);
    });

    const sortedMonths = Array.from(monthlyCounts.keys()).sort();
    return {
      labels: sortedMonths,
      counts: sortedMonths.map(month => monthlyCounts.get(month) || 0)
    };
  }

  private getSeverityColor(severity: string): string {
    switch (severity) {
      case 'CRITICAL': return '#d32f2f';
      case 'HIGH': return '#f57c00';
      case 'MEDIUM': return '#fbc02d';
      case 'LOW': return '#689f38';
      default: return '#9e9e9e';
    }
  }

  getRecentAnomalies(): PriceAnomaly[] {
    return this.anomalies
      .sort((a, b) => b.date.getTime() - a.date.getTime())
      .slice(0, 5);
  }

  getPeakMonth(): string {
    const monthlyData = this.prepareTimeTrendData();
    const maxCount = Math.max(...monthlyData.counts);
    const maxIndex = monthlyData.counts.indexOf(maxCount);
    return monthlyData.labels[maxIndex] || 'N/A';
  }

  getTrendDirection(): string {
    const monthlyData = this.prepareTimeTrendData();
    if (monthlyData.counts.length < 2) return 'stable';
    
    const recent = monthlyData.counts.slice(-3);
    const older = monthlyData.counts.slice(-6, -3);
    
    const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
    
    if (recentAvg > olderAvg * 1.1) return 'increasing';
    if (recentAvg < olderAvg * 0.9) return 'decreasing';
    return 'stable';
  }

  getTopAnomalies(): PriceAnomaly[] {
    return this.anomalies
      .sort((a, b) => b.increasePercent - a.increasePercent)
      .slice(0, 10);
  }
}
