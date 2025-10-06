import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AnalyticsService } from '../../services/analytics.service';
import { AnalyticsData, FinancialMetrics, CustomerInsights, VendorPerformance, PredictiveAnalytics, OperationalMetrics, MarketIntelligence } from '../../models/analytics.model';

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatTooltipModule
  ],
  templateUrl: './analytics.component.html',
  styleUrls: ['./analytics.component.scss']
})
export class AnalyticsComponent implements OnInit {
  analyticsData: AnalyticsData | null = null;
  loading = true;
  selectedTab = 0;
  showGenAI = false;

  // Financial metrics
  financialMetrics: FinancialMetrics | null = null;
  
  // Customer insights
  customerInsights: CustomerInsights | null = null;
  
  // Vendor performance
  vendorPerformance: VendorPerformance | null = null;
  
  // Predictive analytics
  predictiveAnalytics: PredictiveAnalytics | null = null;
  
  // Operational metrics
  operationalMetrics: OperationalMetrics | null = null;
  
  // Market intelligence
  marketIntelligence: MarketIntelligence | null = null;

  constructor(private analyticsService: AnalyticsService) {}

  ngOnInit(): void {
    this.loadAnalyticsData();
  }

  private loadAnalyticsData(): void {
    this.loading = true;
    this.analyticsService.getAnalyticsData().subscribe(data => {
      this.analyticsData = data;
      if (data) {
        this.financialMetrics = data.financialMetrics;
        this.customerInsights = data.customerInsights;
        this.vendorPerformance = data.vendorPerformance;
        this.predictiveAnalytics = data.predictiveAnalytics;
        this.operationalMetrics = data.operationalMetrics;
        this.marketIntelligence = data.marketIntelligence;
      }
      this.loading = false;
    });
  }

  onTabChange(index: number): void {
    this.selectedTab = index;
  }

  refreshData(): void {
    this.analyticsService.refreshAnalyticsData();
    this.loadAnalyticsData();
  }

  // Financial metrics helpers
  getTotalRevenue(): number {
    if (!this.financialMetrics) return 0;
    return this.financialMetrics.revenueTrends.reduce((sum, trend) => sum + trend.revenue, 0);
  }

  getAverageGrowth(): number {
    if (!this.financialMetrics) return 0;
    const totalGrowth = this.financialMetrics.revenueTrends.reduce((sum, trend) => sum + trend.growth, 0);
    return totalGrowth / this.financialMetrics.revenueTrends.length;
  }

  getOutstandingAmount(): number {
    if (!this.financialMetrics) return 0;
    return this.financialMetrics.outstandingBalances.reduce((sum, balance) => sum + balance.amount, 0);
  }

  getHighRiskCustomers(): number {
    if (!this.financialMetrics) return 0;
    return this.financialMetrics.outstandingBalances.filter(balance => balance.riskScore > 0.6).length;
  }

  // Customer insights helpers
  getTotalCustomers(): number {
    if (!this.customerInsights) return 0;
    return this.customerInsights.customerSegments.reduce((sum, segment) => sum + segment.count, 0);
  }

  getHighValueCustomers(): number {
    if (!this.customerInsights) return 0;
    const highValueSegment = this.customerInsights.customerSegments.find(s => s.segment === 'High Value');
    return highValueSegment ? highValueSegment.count : 0;
  }

  getChurnRiskCustomers(): number {
    if (!this.customerInsights) return 0;
    return this.customerInsights.churnRisk.filter(risk => risk.riskScore > 0.6).length;
  }

  getAverageSatisfaction(): number {
    if (!this.customerInsights) return 0;
    const totalScore = this.customerInsights.satisfactionScores.reduce((sum, score) => sum + score.score, 0);
    return totalScore / this.customerInsights.satisfactionScores.length;
  }

  // Vendor performance helpers
  getTotalVendors(): number {
    if (!this.vendorPerformance) return 0;
    return this.vendorPerformance.vendorMetrics.length;
  }

  getTopPerformingVendors(): number {
    if (!this.vendorPerformance) return 0;
    return this.vendorPerformance.vendorMetrics.filter(vendor => vendor.overallScore > 0.9).length;
  }

  getAverageVendorScore(): number {
    if (!this.vendorPerformance) return 0;
    const totalScore = this.vendorPerformance.vendorMetrics.reduce((sum, vendor) => sum + vendor.overallScore, 0);
    return totalScore / this.vendorPerformance.vendorMetrics.length;
  }

  getHighPriorityRecommendations(): number {
    if (!this.vendorPerformance) return 0;
    return this.vendorPerformance.recommendations.filter(rec => rec.priority === 'high').length;
  }

  // Predictive analytics helpers
  getNextMonthRevenue(): number {
    if (!this.predictiveAnalytics) return 0;
    const nextForecast = this.predictiveAnalytics.revenueForecast[0];
    return nextForecast ? nextForecast.predictedRevenue : 0;
  }

  getHighRiskPayments(): number {
    if (!this.predictiveAnalytics) return 0;
    return this.predictiveAnalytics.paymentPredictions.filter(payment => payment.paymentProbability < 0.7).length;
  }

  getGrowthRate(): number {
    if (!this.predictiveAnalytics) return 0;
    const revenueGrowth = this.predictiveAnalytics.growthProjections.find(proj => proj.metric === 'Revenue');
    return revenueGrowth ? revenueGrowth.growthRate : 0;
  }

  // Operational metrics helpers
  getProcessEfficiency(): number {
    if (!this.operationalMetrics) return 0;
    const totalEfficiency = this.operationalMetrics.processEfficiency.reduce((sum, process) => sum + process.efficiency, 0);
    return totalEfficiency / this.operationalMetrics.processEfficiency.length;
  }

  getAutomationPotential(): number {
    if (!this.operationalMetrics) return 0;
    const totalPotential = this.operationalMetrics.automationOpportunities.reduce((sum, opp) => sum + opp.automationPotential, 0);
    return totalPotential / this.operationalMetrics.automationOpportunities.length;
  }

  getHighPriorityKPIs(): number {
    if (!this.operationalMetrics) return 0;
    return this.operationalMetrics.performanceKPIs.filter(kpi => kpi.performance < 0.8).length;
  }

  // Market intelligence helpers
  getPositiveTrends(): number {
    if (!this.marketIntelligence) return 0;
    return this.marketIntelligence.marketTrends.filter(trend => trend.impact === 'positive').length;
  }

  getHighPriorityOpportunities(): number {
    if (!this.marketIntelligence) return 0;
    return this.marketIntelligence.opportunityAnalysis.filter(opp => opp.priority === 'high').length;
  }

  getAboveAverageMetrics(): number {
    if (!this.marketIntelligence) return 0;
    return this.marketIntelligence.industryBenchmarks.filter(benchmark => benchmark.performance === 'above').length;
  }

  // Utility methods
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

  getTrendIcon(trend: string): string {
    switch (trend) {
      case 'up': return 'trending_up';
      case 'down': return 'trending_down';
      default: return 'trending_flat';
    }
  }

  getPriorityColor(priority: string): string {
    switch (priority) {
      case 'high': return 'warn';
      case 'medium': return 'accent';
      default: return 'primary';
    }
  }

  // GenAI removed
}
