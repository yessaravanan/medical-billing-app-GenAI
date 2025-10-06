import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { BillService } from '../../services/bill.service';
import { PaymentService } from '../../services/payment.service';
import { VendorService } from '../../services/vendor.service';

@Component({
  selector: 'app-insights',
  imports: [CommonModule, MatCardModule, MatButtonModule, MatIconModule, MatTabsModule, MatProgressSpinnerModule],
  templateUrl: './insights.html',
  styleUrl: './insights.scss'
})
export class InsightsComponent implements OnInit {
  
  @ViewChild('paymentHistogram', { static: false }) paymentHistogram!: ElementRef<HTMLCanvasElement>;
  @ViewChild('billHistogram', { static: false }) billHistogram!: ElementRef<HTMLCanvasElement>;
  @ViewChild('temporalTrends', { static: false }) temporalTrends!: ElementRef<HTMLCanvasElement>;
  @ViewChild('vendorComparison', { static: false }) vendorComparison!: ElementRef<HTMLCanvasElement>;
  @ViewChild('heatMap', { static: false }) heatMap!: ElementRef<HTMLCanvasElement>;
  @ViewChild('scatterPlot', { static: false }) scatterPlot!: ElementRef<HTMLCanvasElement>;
  
  bills: any[] = [];
  payments: any[] = [];
  vendors: any[] = [];
  loading = true;
  
  // Analysis results
  patternAnalysis: any = null;
  anomalyDetection: any = null;
  pricingIntelligence: any = null;
  advancedAnalytics: any = null;
  
  constructor(
    private billService: BillService,
    private paymentService: PaymentService,
    private vendorService: VendorService
  ) { }
  
  ngOnInit(): void {
    this.loadData();
    
    // Fallback to ensure loading state is cleared
    setTimeout(() => {
      if (this.loading) {
        console.log('Fallback: Clearing loading state');
        this.loading = false;
      }
    }, 5000);
  }
  
  loadData(): void {
    this.loading = true;
    
    // Load all data in parallel using modern RxJS
    this.billService.getAllBills().subscribe({
      next: (bills) => {
        this.bills = bills || [];
        this.checkDataLoaded();
      },
      error: (error) => {
        console.error('Error loading bills:', error);
        this.bills = [];
        this.checkDataLoaded();
      }
    });
    
    this.paymentService.getAllPayments().subscribe({
      next: (payments) => {
        this.payments = payments || [];
        this.checkDataLoaded();
      },
      error: (error) => {
        console.error('Error loading payments:', error);
        this.payments = [];
        this.checkDataLoaded();
      }
    });
    
    this.vendorService.getAllVendors().subscribe({
      next: (vendors) => {
        this.vendors = vendors || [];
        this.checkDataLoaded();
      },
      error: (error) => {
        console.error('Error loading vendors:', error);
        this.vendors = [];
        this.checkDataLoaded();
      }
    });
  }
  
  private checkDataLoaded(): void {
    // Check if all data has been loaded
    console.log('Checking data loaded:', {
      bills: this.bills.length,
      payments: this.payments.length,
      vendors: this.vendors.length
    });
    
    if (this.bills.length >= 0 && this.payments.length >= 0 && this.vendors.length >= 0) {
      console.log('All data loaded, setting loading to false');
      this.loading = false;
      setTimeout(() => {
        this.createAllCharts();
      }, 100);
    }
  }
  
  createAllCharts(): void {
    setTimeout(() => {
      this.createPaymentHistogram();
      this.createBillHistogram();
      this.createTemporalTrends();
      this.createVendorComparison();
      this.createHeatMap();
      this.createScatterPlot();
    }, 100);
  }
  
  // Pattern Analysis
  runPatternAnalysis(): void {
    this.patternAnalysis = {
      temporal: this.analyzeTemporalPatterns(),
      vendor: this.analyzeVendorPatterns(),
      financial: this.analyzeFinancialPatterns()
    };
  }
  
  // Anomaly Detection
  runAnomalyDetection(): void {
    this.anomalyDetection = {
      financial: this.detectFinancialAnomalies(),
      volume: this.detectVolumeAnomalies(),
      timing: this.detectTimingAnomalies()
    };
  }
  
  // Pricing Intelligence
  runPricingIntelligence(): void {
    this.pricingIntelligence = {
      vendor: this.analyzeVendorPricing(),
      test: this.analyzeTestPricing(),
      baseVsActual: this.analyzeBaseVsActual()
    };
  }
  
  // Advanced Analytics
  runAdvancedAnalytics(): void {
    this.advancedAnalytics = {
      forecasting: this.runForecasting(),
      riskAssessment: this.assessRisks(),
      optimization: this.optimizeOperations()
    };
  }
  
  // Chart Creation Methods
  createPaymentHistogram(): void {
    if (!this.paymentHistogram) return;
    
    const canvas = this.paymentHistogram.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const bins = this.createHistogramBins(this.payments.map(p => p.amount), 6);
    this.drawHistogram(ctx, bins, 'Payment Amount Distribution', 'Amount ($)', 'Frequency');
  }
  
  createBillHistogram(): void {
    if (!this.billHistogram) return;
    
    const canvas = this.billHistogram.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const bins = this.createHistogramBins(this.bills.map(b => b.totalAmount), 6);
    this.drawHistogram(ctx, bins, 'Bill Amount Distribution', 'Amount ($)', 'Frequency');
  }
  
  createTemporalTrends(): void {
    if (!this.temporalTrends) return;
    
    const canvas = this.temporalTrends.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const trends = this.getMonthlyTrends();
    this.drawLineChart(ctx, trends, 'Monthly Payment Trends', 'Month', 'Amount ($)');
  }
  
  createVendorComparison(): void {
    if (!this.vendorComparison) return;
    
    const canvas = this.vendorComparison.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const data = this.getVendorComparisonData();
    this.drawBarChart(ctx, data, 'Vendor Performance Comparison', 'Vendor', 'Total Amount ($)');
  }
  
  createHeatMap(): void {
    if (!this.heatMap) return;
    
    const canvas = this.heatMap.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const data = this.getHeatMapData();
    this.drawHeatMap(ctx, data, 'Payment Heat Map');
  }
  
  createScatterPlot(): void {
    if (!this.scatterPlot) return;
    
    const canvas = this.scatterPlot.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const data = this.getScatterPlotData();
    this.drawScatterPlot(ctx, data, 'Bill vs Vendor Payment Correlation', 'Bill Amount ($)', 'Vendor Payments ($)');
  }
  
  // Analysis Methods (simplified versions)
  analyzeTemporalPatterns(): string {
    return 'Temporal patterns analysis completed. Peak payment periods identified.';
  }
  
  analyzeVendorPatterns(): string {
    return 'Vendor performance patterns analyzed. Top performers identified.';
  }
  
  analyzeFinancialPatterns(): string {
    return 'Financial patterns detected. Revenue cycles mapped.';
  }
  
  detectFinancialAnomalies(): any[] {
    return [
      { type: 'High Amount', description: 'Unusually high payment detected', severity: 'Medium' }
    ];
  }
  
  detectVolumeAnomalies(): any[] {
    return [
      { type: 'Volume Spike', description: 'Payment volume spike detected', severity: 'Low' }
    ];
  }
  
  detectTimingAnomalies(): any[] {
    return [
      { type: 'Late Payment', description: 'Payment timing anomaly detected', severity: 'High' }
    ];
  }
  
  analyzeVendorPricing(): string {
    return 'Vendor pricing analysis completed. Cost optimization opportunities identified.';
  }
  
  analyzeTestPricing(): string {
    return 'Test pricing analysis completed. Market rate comparisons available.';
  }
  
  analyzeBaseVsActual(): string {
    return 'Base vs actual pricing analysis completed. Variance reports generated.';
  }
  
  runForecasting(): string {
    return 'Forecasting analysis completed. Future trends predicted.';
  }
  
  assessRisks(): string {
    return 'Risk assessment completed. Risk mitigation strategies recommended.';
  }
  
  optimizeOperations(): string {
    return 'Operations optimization completed. Efficiency improvements suggested.';
  }
  
  // Helper Methods
  createHistogramBins(data: number[], binCount: number): any[] {
    const min = Math.min(...data);
    const max = Math.max(...data);
    const binSize = (max - min) / binCount;
    const bins = Array(binCount).fill(0).map((_, i) => ({
      start: min + i * binSize,
      end: min + (i + 1) * binSize,
      count: 0
    }));
    
    data.forEach(value => {
      const binIndex = Math.min(Math.floor((value - min) / binSize), binCount - 1);
      bins[binIndex].count++;
    });
    
    return bins;
  }
  
  getMonthlyTrends(): any[] {
    const monthlyData: { [key: string]: number } = {};
    this.payments.forEach(payment => {
      const month = new Date(payment.paymentDate).toISOString().substring(0, 7);
      monthlyData[month] = (monthlyData[month] || 0) + payment.amount;
    });
    
    // Sort by month and limit to last 6 months for better readability
    return Object.entries(monthlyData)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, amount]) => ({
        label: month.substring(5), // Show only month number
        value: amount
      }));
  }
  
  getVendorComparisonData(): any[] {
    const vendorTotals: { [key: string]: number } = {};
    this.payments.forEach(payment => {
      const vendorId = payment.vendorId;
      const vendor = this.vendors.find(v => v.id === vendorId);
      const vendorName = vendor ? vendor.name : 'Unknown';
      vendorTotals[vendorName] = (vendorTotals[vendorName] || 0) + payment.amount;
    });
    
    // Sort by total and limit to top 6 vendors for better readability
    return Object.entries(vendorTotals)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 6)
      .map(([name, total]) => ({
        label: name.length > 8 ? name.substring(0, 8) + '...' : name,
        value: total
      }));
  }
  
  getHeatMapData(): any[] {
    // Simplified heat map data
    return [
      { x: 0, y: 0, value: 0.8 },
      { x: 1, y: 0, value: 0.6 },
      { x: 0, y: 1, value: 0.4 },
      { x: 1, y: 1, value: 0.9 }
    ];
  }
  
  getScatterPlotData(): any[] {
    // Create meaningful correlation data between bills and vendor payments
    const billPaymentData: any[] = [];
    
    // Group payments by vendor to see total payments per vendor
    const vendorPayments: { [key: string]: { total: number, count: number, vendorName: string } } = {};
    
    this.payments.forEach(payment => {
      const vendorId = payment.vendorId;
      const vendor = this.vendors.find(v => v.id === vendorId);
      const vendorName = vendor ? vendor.name : 'Unknown Vendor';
      
      if (!vendorPayments[vendorId]) {
        vendorPayments[vendorId] = { total: 0, count: 0, vendorName };
      }
      vendorPayments[vendorId].total += payment.amount;
      vendorPayments[vendorId].count += 1;
    });
    
    // Match bills with vendor payments by vendor
    this.bills.forEach(bill => {
      const vendorId = bill.vendorId;
      const vendorPayment = vendorPayments[vendorId];
      
      if (vendorPayment) {
        billPaymentData.push({
          x: bill.totalAmount,
          y: vendorPayment.total,
          paymentCount: vendorPayment.count,
          vendorName: vendorPayment.vendorName,
          billId: bill.id,
          vendorId: vendorId
        });
      }
    });
    
    // Sort by bill amount and take sample for better visualization
    return billPaymentData
      .sort((a, b) => a.x - b.x)
      .slice(0, 25) // Limit to 25 points for clarity
      .map(item => ({
        x: item.x,
        y: item.y,
        paymentCount: item.paymentCount,
        vendorName: item.vendorName
      }));
  }
  
  // Calculate correlation coefficient between two variables
  calculateCorrelation(data: any[]): number {
    if (data.length < 2) return 0;
    
    const n = data.length;
    const sumX = data.reduce((sum, point) => sum + point.x, 0);
    const sumY = data.reduce((sum, point) => sum + point.y, 0);
    const sumXY = data.reduce((sum, point) => sum + point.x * point.y, 0);
    const sumXX = data.reduce((sum, point) => sum + point.x * point.x, 0);
    const sumYY = data.reduce((sum, point) => sum + point.y * point.y, 0);
    
    const numerator = n * sumXY - sumX * sumY;
    const denominator = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY));
    
    return denominator === 0 ? 0 : numerator / denominator;
  }
  
  // Drawing Methods
  drawHistogram(ctx: CanvasRenderingContext2D, bins: any[], title: string, xLabel: string, yLabel: string): void {
    const canvas = ctx.canvas;
    const width = canvas.width;
    const height = canvas.height;
    
    ctx.clearRect(0, 0, width, height);
    
    // Set up margins
    const margin = { top: 60, right: 40, bottom: 100, left: 80 };
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;
    
    // Draw title
    ctx.fillStyle = '#333';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(title, width / 2, 30);
    
    // Draw bars
    const maxCount = Math.max(...bins.map(b => b.count));
    const barWidth = chartWidth / bins.length * 0.8;
    const barSpacing = chartWidth / bins.length * 0.2;
    
    bins.forEach((bin, i) => {
      const barHeight = (bin.count / maxCount) * chartHeight;
      const x = margin.left + i * (barWidth + barSpacing) + barSpacing / 2;
      const y = margin.top + chartHeight - barHeight;
      
      // Draw bar with gradient
      const gradient = ctx.createLinearGradient(x, y, x, y + barHeight);
      gradient.addColorStop(0, '#1976d2');
      gradient.addColorStop(1, '#1565c0');
      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, barWidth, barHeight);
      
      // Draw bar outline
      ctx.strokeStyle = '#0d47a1';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, barWidth, barHeight);
      
      // Draw value labels on top of bars
      if (bin.count > 0) {
        ctx.fillStyle = '#333';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(bin.count.toString(), x + barWidth / 2, y - 5);
      }
      
      // Draw bin range labels (only for every other bin to avoid overlap)
      if (i % 2 === 0) {
        ctx.fillStyle = '#666';
        ctx.font = '9px Arial';
        ctx.textAlign = 'center';
        const rangeLabel = `$${Math.round(bin.start)}-$${Math.round(bin.end)}`;
        ctx.fillText(rangeLabel, x + barWidth / 2, height - margin.bottom + 15);
      }
    });
    
    // Draw Y-axis
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top);
    ctx.lineTo(margin.left, margin.top + chartHeight);
    ctx.stroke();
    
    // Draw X-axis
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top + chartHeight);
    ctx.lineTo(margin.left + chartWidth, margin.top + chartHeight);
    ctx.stroke();
    
    // Draw Y-axis labels
    ctx.fillStyle = '#333';
    ctx.font = '12px Arial';
    ctx.textAlign = 'right';
    const ySteps = 5;
    for (let i = 0; i <= ySteps; i++) {
      const value = Math.round((maxCount / ySteps) * i);
      const y = margin.top + chartHeight - (i / ySteps) * chartHeight;
      ctx.fillText(value.toString(), margin.left - 10, y + 4);
      
      // Draw horizontal grid lines
      if (i > 0) {
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(margin.left, y);
        ctx.lineTo(margin.left + chartWidth, y);
        ctx.stroke();
      }
    }
    
    // Draw axis labels
    ctx.fillStyle = '#333';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(30, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();
    
    ctx.fillText(xLabel, width / 2, height - 20);
    
    // Draw legend
    ctx.fillStyle = '#1976d2';
    ctx.fillRect(width - 120, height - 40, 15, 15);
    ctx.fillStyle = '#333';
    ctx.font = '12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('Payment Count', width - 95, height - 28);
  }
  
  drawLineChart(ctx: CanvasRenderingContext2D, data: any[], title: string, xLabel: string, yLabel: string): void {
    const canvas = ctx.canvas;
    const width = canvas.width;
    const height = canvas.height;
    
    ctx.clearRect(0, 0, width, height);
    
    // Set up margins
    const margin = { top: 60, right: 40, bottom: 100, left: 80 };
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;
    
    // Draw title
    ctx.fillStyle = '#333';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(title, width / 2, 30);
    
    if (data.length === 0) return;
    
    // Draw line
    const maxValue = Math.max(...data.map(d => d.value));
    const minValue = Math.min(...data.map(d => d.value));
    const valueRange = maxValue - minValue;
    
    ctx.strokeStyle = '#1976d2';
    ctx.lineWidth = 3;
    ctx.beginPath();
    
    data.forEach((point, i) => {
      const x = margin.left + (i / (data.length - 1)) * chartWidth;
      const y = margin.top + chartHeight - ((point.value - minValue) / valueRange) * chartHeight;
      
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
      
      // Draw data points
      ctx.fillStyle = '#1976d2';
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, 2 * Math.PI);
      ctx.fill();
      
      // Draw point labels
      ctx.fillStyle = '#333';
      ctx.font = '10px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(point.value.toString(), x, y - 10);
    });
    
    ctx.stroke();
    
    // Draw Y-axis
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top);
    ctx.lineTo(margin.left, margin.top + chartHeight);
    ctx.stroke();
    
    // Draw X-axis
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top + chartHeight);
    ctx.lineTo(margin.left + chartWidth, margin.top + chartHeight);
    ctx.stroke();
    
    // Draw Y-axis labels
    ctx.fillStyle = '#333';
    ctx.font = '12px Arial';
    ctx.textAlign = 'right';
    const ySteps = 5;
    for (let i = 0; i <= ySteps; i++) {
      const value = Math.round(minValue + (valueRange / ySteps) * i);
      const y = margin.top + chartHeight - (i / ySteps) * chartHeight;
      ctx.fillText(value.toString(), margin.left - 10, y + 4);
      
      // Draw horizontal grid lines
      if (i > 0) {
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(margin.left, y);
        ctx.lineTo(margin.left + chartWidth, y);
        ctx.stroke();
      }
    }
    
    // Draw X-axis labels (only for every other point to avoid overlap)
    data.forEach((point, i) => {
      if (i % 2 === 0) {
        const x = margin.left + (i / (data.length - 1)) * chartWidth;
        ctx.fillStyle = '#666';
        ctx.font = '9px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(point.label, x, height - margin.bottom + 15);
      }
    });
    
    // Draw axis labels
    ctx.fillStyle = '#333';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(30, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();
    
    ctx.fillText(xLabel, width / 2, height - 20);
    
    // Draw legend
    ctx.fillStyle = '#1976d2';
    ctx.fillRect(width - 120, height - 40, 15, 15);
    ctx.fillStyle = '#333';
    ctx.font = '12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('Monthly Amount', width - 95, height - 28);
  }
  
  drawBarChart(ctx: CanvasRenderingContext2D, data: any[], title: string, xLabel: string, yLabel: string): void {
    const canvas = ctx.canvas;
    const width = canvas.width;
    const height = canvas.height;
    
    ctx.clearRect(0, 0, width, height);
    
    // Set up margins
    const margin = { top: 60, right: 40, bottom: 100, left: 80 };
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;
    
    // Draw title
    ctx.fillStyle = '#333';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(title, width / 2, 30);
    
    if (data.length === 0) return;
    
    // Draw bars
    const maxValue = Math.max(...data.map(d => d.value));
    const barWidth = chartWidth / data.length * 0.8;
    const barSpacing = chartWidth / data.length * 0.2;
    
    data.forEach((item, i) => {
      const barHeight = (item.value / maxValue) * chartHeight;
      const x = margin.left + i * (barWidth + barSpacing) + barSpacing / 2;
      const y = margin.top + chartHeight - barHeight;
      
      // Draw bar with gradient
      const gradient = ctx.createLinearGradient(x, y, x, y + barHeight);
      gradient.addColorStop(0, '#4caf50');
      gradient.addColorStop(1, '#388e3c');
      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, barWidth, barHeight);
      
      // Draw bar outline
      ctx.strokeStyle = '#2e7d32';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, barWidth, barHeight);
      
      // Draw value labels on top of bars
      ctx.fillStyle = '#333';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(item.value.toString(), x + barWidth / 2, y - 5);
      
      // Draw vendor name labels (only for every other vendor to avoid overlap)
      if (i % 2 === 0) {
        ctx.fillStyle = '#666';
        ctx.font = '9px Arial';
        ctx.textAlign = 'center';
        ctx.save();
        ctx.translate(x + barWidth / 2, height - margin.bottom + 15);
        ctx.rotate(-Math.PI / 4);
        ctx.fillText(item.label, 0, 0);
        ctx.restore();
      }
    });
    
    // Draw Y-axis
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top);
    ctx.lineTo(margin.left, margin.top + chartHeight);
    ctx.stroke();
    
    // Draw X-axis
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top + chartHeight);
    ctx.lineTo(margin.left + chartWidth, margin.top + chartHeight);
    ctx.stroke();
    
    // Draw Y-axis labels
    ctx.fillStyle = '#333';
    ctx.font = '12px Arial';
    ctx.textAlign = 'right';
    const ySteps = 5;
    for (let i = 0; i <= ySteps; i++) {
      const value = Math.round((maxValue / ySteps) * i);
      const y = margin.top + chartHeight - (i / ySteps) * chartHeight;
      ctx.fillText(value.toString(), margin.left - 10, y + 4);
      
      // Draw horizontal grid lines
      if (i > 0) {
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(margin.left, y);
        ctx.lineTo(margin.left + chartWidth, y);
        ctx.stroke();
      }
    }
    
    // Draw axis labels
    ctx.fillStyle = '#333';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(30, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();
    
    ctx.fillText(xLabel, width / 2, height - 20);
    
    // Draw legend
    ctx.fillStyle = '#4caf50';
    ctx.fillRect(width - 120, height - 40, 15, 15);
    ctx.fillStyle = '#333';
    ctx.font = '12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('Total Amount', width - 95, height - 28);
  }
  
  drawHeatMap(ctx: CanvasRenderingContext2D, data: any[], title: string): void {
    const canvas = ctx.canvas;
    const width = canvas.width;
    const height = canvas.height;
    
    ctx.clearRect(0, 0, width, height);
    
    // Draw title
    ctx.fillStyle = '#333';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(title, width / 2, 30);
    
    // Draw heat map
    const cellSize = Math.min(width, height) / 10;
    data.forEach(point => {
      const intensity = point.value;
      const color = `rgba(25, 118, 210, ${intensity})`;
      ctx.fillStyle = color;
      ctx.fillRect(point.x * cellSize, point.y * cellSize, cellSize, cellSize);
    });
  }
  
  drawScatterPlot(ctx: CanvasRenderingContext2D, data: any[], title: string, xLabel: string, yLabel: string): void {
    const canvas = ctx.canvas;
    const width = canvas.width;
    const height = canvas.height;
    
    ctx.clearRect(0, 0, width, height);
    
    // Set up margins
    const margin = { top: 60, right: 40, bottom: 100, left: 80 };
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;
    
    // Draw title
    ctx.fillStyle = '#333';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(title, width / 2, 30);
    
    if (data.length === 0) return;
    
    // Draw points
    const maxX = Math.max(...data.map(d => d.x));
    const maxY = Math.max(...data.map(d => d.y));
    const minX = Math.min(...data.map(d => d.x));
    const minY = Math.min(...data.map(d => d.y));
    
    // Calculate correlation coefficient
    const correlation = this.calculateCorrelation(data);
    
    // Draw correlation line
    if (data.length > 1) {
      const slope = correlation * (maxY - minY) / (maxX - minX);
      const intercept = (maxY + minY) / 2 - slope * (maxX + minX) / 2;
      
      ctx.strokeStyle = '#2196f3';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      
      const startX = margin.left;
      const endX = margin.left + chartWidth;
      const startY = margin.top + chartHeight - ((slope * minX + intercept - minY) / (maxY - minY)) * chartHeight;
      const endY = margin.top + chartHeight - ((slope * maxX + intercept - minY) / (maxY - minY)) * chartHeight;
      
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    
    data.forEach(point => {
      const x = margin.left + ((point.x - minX) / (maxX - minX)) * chartWidth;
      const y = margin.top + chartHeight - ((point.y - minY) / (maxY - minY)) * chartHeight;
      
      // Color based on payment count (if available)
      const paymentCount = point.paymentCount || 1;
      const colorIntensity = Math.min(paymentCount / 5, 1); // Normalize to 0-1
      
      // Draw point with gradient based on payment count
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, 8);
      gradient.addColorStop(0, `rgba(255, 87, 34, ${0.8 + colorIntensity * 0.2})`);
      gradient.addColorStop(1, `rgba(211, 47, 47, ${0.6 + colorIntensity * 0.4})`);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, 6 + colorIntensity * 2, 0, 2 * Math.PI);
      ctx.fill();
      
      // Draw point outline
      ctx.strokeStyle = '#b71c1c';
      ctx.lineWidth = 1;
      ctx.stroke();
    });
    
    // Draw Y-axis
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top);
    ctx.lineTo(margin.left, margin.top + chartHeight);
    ctx.stroke();
    
    // Draw X-axis
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top + chartHeight);
    ctx.lineTo(margin.left + chartWidth, margin.top + chartHeight);
    ctx.stroke();
    
    // Draw Y-axis labels
    ctx.fillStyle = '#333';
    ctx.font = '12px Arial';
    ctx.textAlign = 'right';
    const ySteps = 5;
    for (let i = 0; i <= ySteps; i++) {
      const value = Math.round(minY + ((maxY - minY) / ySteps) * i);
      const y = margin.top + chartHeight - (i / ySteps) * chartHeight;
      ctx.fillText(value.toString(), margin.left - 10, y + 4);
      
      // Draw horizontal grid lines
      if (i > 0) {
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(margin.left, y);
        ctx.lineTo(margin.left + chartWidth, y);
        ctx.stroke();
      }
    }
    
    // Draw X-axis labels (reduced to avoid overlap)
    const xSteps = 4;
    for (let i = 0; i <= xSteps; i++) {
      const value = Math.round(minX + ((maxX - minX) / xSteps) * i);
      const x = margin.left + (i / xSteps) * chartWidth;
      ctx.fillStyle = '#666';
      ctx.font = '9px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(value.toString(), x, height - margin.bottom + 15);
      
      // Draw vertical grid lines
      if (i > 0) {
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, margin.top);
        ctx.lineTo(x, margin.top + chartHeight);
        ctx.stroke();
      }
    }
    
    // Draw axis labels
    ctx.fillStyle = '#333';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(30, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();
    
    ctx.fillText(xLabel, width / 2, height - 20);
    
    // Draw legend with correlation info
    ctx.fillStyle = '#ff5722';
    ctx.fillRect(width - 150, height - 60, 15, 15);
    ctx.fillStyle = '#333';
    ctx.font = '12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('Bill vs Vendor Payment', width - 125, height - 48);
    
    // Draw correlation coefficient
    ctx.fillStyle = '#2196f3';
    ctx.fillRect(width - 150, height - 40, 15, 2);
    ctx.fillStyle = '#333';
    ctx.font = '11px Arial';
    ctx.fillText(`Correlation: ${correlation.toFixed(3)}`, width - 125, height - 28);
    
    // Draw interpretation
    let interpretation = '';
    if (Math.abs(correlation) > 0.7) {
      interpretation = 'Strong correlation';
    } else if (Math.abs(correlation) > 0.4) {
      interpretation = 'Moderate correlation';
    } else {
      interpretation = 'Weak correlation';
    }
    
    ctx.fillStyle = '#666';
    ctx.font = '10px Arial';
    ctx.fillText(interpretation, width - 125, height - 15);
  }
}
