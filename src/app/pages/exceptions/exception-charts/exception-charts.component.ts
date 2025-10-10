import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { Subject, takeUntil, combineLatest } from 'rxjs';

import { ExceptionService } from '../../../services/exception.service';
import { 
  ExceptionByCategoryData, 
  ExceptionByVendorData, 
  ExceptionByDateData 
} from '../../../models/exception.model';

declare var Chart: any;

@Component({
  selector: 'app-exception-charts',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatSelectModule,
    MatTabsModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatChipsModule
  ],
  templateUrl: './exception-charts.component.html',
  styleUrls: ['./exception-charts.component.scss']
})
export class ExceptionChartsComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('categoryChart', { static: false }) categoryChartRef!: ElementRef;
  @ViewChild('vendorChart', { static: false }) vendorChartRef!: ElementRef;
  @ViewChild('dateChart', { static: false }) dateChartRef!: ElementRef;
  @ViewChild('severityChart', { static: false }) severityChartRef!: ElementRef;
  @ViewChild('statusChart', { static: false }) statusChartRef!: ElementRef;

  private destroy$ = new Subject<void>();
  private charts: any[] = [];

  // Data
  categoryData: ExceptionByCategoryData[] = [];
  vendorData: ExceptionByVendorData[] = [];
  dateData: ExceptionByDateData[] = [];
  loading = true;

  // Chart options
  dateGroupBy: 'day' | 'week' | 'month' = 'day';
  maxVendors = 10;

  // Chart instances
  categoryChart: any;
  vendorChart: any;
  dateChart: any;
  severityChart: any;
  statusChart: any;

  constructor(private exceptionService: ExceptionService) {}

  ngOnInit(): void {
    this.loadData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.destroyCharts();
  }

  ngAfterViewInit(): void {
    // Charts will be created after data loads
  }

  private loadData(): void {
    this.loading = true;

    combineLatest([
      this.exceptionService.getExceptionsByCategory(),
      this.exceptionService.getExceptionsByVendor(),
      this.exceptionService.getExceptionsByDateRange(
        new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
        new Date(),
        this.dateGroupBy
      )
    ])
    .pipe(takeUntil(this.destroy$))
    .subscribe(([categoryData, vendorData, dateData]) => {
      this.categoryData = categoryData;
      this.vendorData = vendorData.slice(0, this.maxVendors);
      this.dateData = dateData;
      this.loading = false;
      
      // Create charts after data loads
      setTimeout(() => {
        this.createCharts();
      }, 100);
    });
  }

  private createCharts(): void {
    this.createCategoryChart();
    this.createVendorChart();
    this.createDateChart();
    this.createSeverityChart();
    this.createStatusChart();
  }

  private createCategoryChart(): void {
    if (!this.categoryChartRef || this.categoryData.length === 0) return;

    const ctx = this.categoryChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    const labels = this.categoryData.map(d => d.category.replace('_', ' '));
    const data = this.categoryData.map(d => d.count);
    const colors = this.generateColors(this.categoryData.length);

    this.categoryChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Exception Count',
          data,
          backgroundColor: colors,
          borderColor: colors,
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: 'Exceptions by Category'
          },
          legend: {
            display: false
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1
            }
          },
          x: {
            ticks: {
              maxRotation: 45,
              minRotation: 45
            }
          }
        }
      }
    });

    this.charts.push(this.categoryChart);
  }

  private createVendorChart(): void {
    if (!this.vendorChartRef || this.vendorData.length === 0) return;

    const ctx = this.vendorChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    const labels = this.vendorData.map(d => d.vendorName);
    const data = this.vendorData.map(d => d.totalExceptions);
    const colors = this.generateColors(this.vendorData.length);

    this.vendorChart = new Chart(ctx, {
      type: 'horizontalBar',
      data: {
        labels,
        datasets: [{
          label: 'Exception Count',
          data,
          backgroundColor: colors,
          borderColor: colors,
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: `Top ${this.maxVendors} Vendors by Exception Count`
          },
          legend: {
            display: false
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: {
              stepSize: 1
            }
          }
        }
      }
    });

    this.charts.push(this.vendorChart);
  }

  private createDateChart(): void {
    if (!this.dateChartRef || this.dateData.length === 0) return;

    const ctx = this.dateChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    const labels = this.dateData.map(d => d.date);
    const totalData = this.dateData.map(d => d.totalExceptions);
    const openData = this.dateData.map(d => d.openCount);
    const resolvedData = this.dateData.map(d => d.resolvedCount);

    this.dateChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Total Exceptions',
            data: totalData,
            borderColor: '#667eea',
            backgroundColor: 'rgba(102, 126, 234, 0.1)',
            tension: 0.4
          },
          {
            label: 'Open',
            data: openData,
            borderColor: '#f093fb',
            backgroundColor: 'rgba(240, 147, 251, 0.1)',
            tension: 0.4
          },
          {
            label: 'Resolved',
            data: resolvedData,
            borderColor: '#4ecdc4',
            backgroundColor: 'rgba(78, 205, 196, 0.1)',
            tension: 0.4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: 'Exception Trends Over Time'
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1
            }
          }
        }
      }
    });

    this.charts.push(this.dateChart);
  }

  private createSeverityChart(): void {
    if (!this.severityChartRef || this.categoryData.length === 0) return;

    const ctx = this.severityChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    // Calculate severity distribution from category data
    const severityCounts = {
      critical: this.categoryData.reduce((sum, d) => sum + d.criticalCount, 0),
      high: this.categoryData.reduce((sum, d) => sum + d.highCount, 0),
      medium: this.categoryData.reduce((sum, d) => sum + d.mediumCount, 0),
      low: this.categoryData.reduce((sum, d) => sum + d.lowCount, 0)
    };

    this.severityChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Critical', 'High', 'Medium', 'Low'],
        datasets: [{
          data: [severityCounts.critical, severityCounts.high, severityCounts.medium, severityCounts.low],
          backgroundColor: ['#ff6b6b', '#f093fb', '#4ecdc4', '#45b7d1'],
          borderWidth: 2,
          borderColor: '#fff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: 'Exception Severity Distribution'
          },
          legend: {
            position: 'bottom'
          }
        }
      }
    });

    this.charts.push(this.severityChart);
  }

  private createStatusChart(): void {
    if (!this.statusChartRef || this.dateData.length === 0) return;

    const ctx = this.statusChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    // Calculate status distribution from date data
    const totalOpen = this.dateData.reduce((sum, d) => sum + d.openCount, 0);
    const totalResolved = this.dateData.reduce((sum, d) => sum + d.resolvedCount, 0);

    this.statusChart = new Chart(ctx, {
      type: 'pie',
      data: {
        labels: ['Open', 'Resolved'],
        datasets: [{
          data: [totalOpen, totalResolved],
          backgroundColor: ['#f093fb', '#4ecdc4'],
          borderWidth: 2,
          borderColor: '#fff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: 'Exception Status Distribution'
          },
          legend: {
            position: 'bottom'
          }
        }
      }
    });

    this.charts.push(this.statusChart);
  }

  private generateColors(count: number): string[] {
    const colors = [
      '#667eea', '#764ba2', '#f093fb', '#f5576c',
      '#4ecdc4', '#44a08d', '#45b7d1', '#96c93d',
      '#feca57', '#ff9ff3', '#54a0ff', '#5f27cd'
    ];
    
    const result = [];
    for (let i = 0; i < count; i++) {
      result.push(colors[i % colors.length]);
    }
    return result;
  }

  private destroyCharts(): void {
    this.charts.forEach(chart => {
      if (chart) {
        chart.destroy();
      }
    });
    this.charts = [];
  }

  onDateGroupChange(): void {
    this.loadData();
  }

  onMaxVendorsChange(): void {
    this.loadData();
  }

  refreshCharts(): void {
    this.destroyCharts();
    this.loadData();
  }

  exportChart(chartType: string): void {
    // Implementation for chart export
    console.log(`Exporting ${chartType} chart`);
  }

  getTotalExceptions(): number {
    return this.categoryData.reduce((sum, d) => sum + d.count, 0);
  }
}
