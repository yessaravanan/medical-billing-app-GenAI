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

// Chart.js will be loaded dynamically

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

    // Simple placeholder for now - Chart.js integration will be added later
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.fillStyle = '#333';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Category Chart - Coming Soon', ctx.canvas.width / 2, ctx.canvas.height / 2);
  }

  private createVendorChart(): void {
    if (!this.vendorChartRef || this.vendorData.length === 0) return;

    const ctx = this.vendorChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    // Simple placeholder for now
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.fillStyle = '#333';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Vendor Chart - Coming Soon', ctx.canvas.width / 2, ctx.canvas.height / 2);
  }

  private createDateChart(): void {
    if (!this.dateChartRef || this.dateData.length === 0) return;

    const ctx = this.dateChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    // Simple placeholder for now
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.fillStyle = '#333';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Date Trend Chart - Coming Soon', ctx.canvas.width / 2, ctx.canvas.height / 2);
  }

  private createSeverityChart(): void {
    if (!this.severityChartRef || this.categoryData.length === 0) return;

    const ctx = this.severityChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    // Simple placeholder for now
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.fillStyle = '#333';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Severity Chart - Coming Soon', ctx.canvas.width / 2, ctx.canvas.height / 2);
  }

  private createStatusChart(): void {
    if (!this.statusChartRef || this.dateData.length === 0) return;

    const ctx = this.statusChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    // Simple placeholder for now
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.fillStyle = '#333';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Status Chart - Coming Soon', ctx.canvas.width / 2, ctx.canvas.height / 2);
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
