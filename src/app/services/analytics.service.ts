import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { AnalyticsData, FinancialMetrics, CustomerInsights, VendorPerformance, PredictiveAnalytics, OperationalMetrics, MarketIntelligence } from '../models/analytics.model';

@Injectable({
  providedIn: 'root'
})
export class AnalyticsService {
  private analyticsSubject = new BehaviorSubject<AnalyticsData | null>(null);
  public analytics$ = this.analyticsSubject.asObservable();

  private readonly STORAGE_KEY = 'medical_billing_analytics';

  constructor() {
    this.loadAnalyticsData();
  }

  private loadAnalyticsData(): void {
    const stored = localStorage.getItem(this.STORAGE_KEY);
    if (stored) {
      const data = JSON.parse(stored);
      this.analyticsSubject.next(data);
    } else {
      this.generateMockupData();
    }
  }

  private generateMockupData(): void {
    const analyticsData: AnalyticsData = {
      financialMetrics: this.generateFinancialMetrics(),
      customerInsights: this.generateCustomerInsights(),
      vendorPerformance: this.generateVendorPerformance(),
      predictiveAnalytics: this.generatePredictiveAnalytics(),
      operationalMetrics: this.generateOperationalMetrics(),
      marketIntelligence: this.generateMarketIntelligence()
    };

    this.analyticsSubject.next(analyticsData);
    this.saveAnalyticsData(analyticsData);
  }

  private generateFinancialMetrics(): FinancialMetrics {
    return {
      revenueTrends: [
        { month: 'Jan 2025', revenue: 125000, growth: 8.5, forecast: 135000, confidence: 0.85 },
        { month: 'Feb 2025', revenue: 142000, growth: 13.6, forecast: 148000, confidence: 0.82 },
        { month: 'Mar 2025', revenue: 138000, growth: -2.8, forecast: 152000, confidence: 0.78 },
        { month: 'Apr 2025', revenue: 156000, growth: 13.0, forecast: 165000, confidence: 0.88 },
        { month: 'May 2025', revenue: 148000, growth: -5.1, forecast: 172000, confidence: 0.75 },
        { month: 'Jun 2025', revenue: 165000, growth: 11.5, forecast: 178000, confidence: 0.90 }
      ],
      cashFlowAnalysis: {
        currentMonth: 165000,
        previousMonth: 148000,
        projectedNextMonth: 178000,
        averageDailyCashFlow: 5500,
        peakCashFlowDay: 'Tuesday',
        lowCashFlowDay: 'Friday'
      },
      profitMargins: [
        { serviceType: 'Blood Tests', margin: 0.35, revenue: 45000, cost: 29250, trend: 'up' },
        { serviceType: 'MRI Scans', margin: 0.28, revenue: 38000, cost: 27360, trend: 'stable' },
        { serviceType: 'X-Ray', margin: 0.42, revenue: 32000, cost: 18560, trend: 'up' },
        { serviceType: 'CT Scans', margin: 0.31, revenue: 28000, cost: 19320, trend: 'down' },
        { serviceType: 'Ultrasound', margin: 0.38, revenue: 22000, cost: 13640, trend: 'up' }
      ],
      outstandingBalances: [
        { customerId: 'customer-5', customerName: 'Jesse Pinkman', amount: 864, daysOverdue: 15, riskScore: 0.7, paymentProbability: 0.6 },
        { customerId: 'customer-7', customerName: 'Hank Schrader', amount: 1944, daysOverdue: 8, riskScore: 0.4, paymentProbability: 0.8 },
        { customerId: 'customer-9', customerName: 'Saul Goodman', amount: 1620, daysOverdue: 12, riskScore: 0.6, paymentProbability: 0.7 },
        { customerId: 'customer-11', customerName: 'Mike Ehrmantraut', amount: 648, daysOverdue: 5, riskScore: 0.3, paymentProbability: 0.9 },
        { customerId: 'customer-12', customerName: 'Lydia Rodarte-Quayle', amount: 1728, daysOverdue: 3, riskScore: 0.2, paymentProbability: 0.95 }
      ],
      paymentEfficiency: {
        averagePaymentTime: 12.5,
        onTimePaymentRate: 0.78,
        latePaymentRate: 0.22,
        collectionRate: 0.85,
        preferredPaymentMethod: 'Credit Card'
      }
    };
  }

  private generateCustomerInsights(): CustomerInsights {
    return {
      customerSegments: [
        { segment: 'High Value', count: 4, averageValue: 2500, growthRate: 15.2, characteristics: ['Regular payments', 'Multiple services', 'Long-term relationship'] },
        { segment: 'Medium Value', count: 6, averageValue: 1200, growthRate: 8.7, characteristics: ['Occasional services', 'Standard payment terms', 'Growing relationship'] },
        { segment: 'Low Value', count: 3, averageValue: 600, growthRate: 3.1, characteristics: ['Basic services', 'Payment delays', 'New customers'] }
      ],
      lifetimeValues: [
        { customerId: 'customer-4', customerName: 'Walter White', totalValue: 15000, averageMonthlyValue: 2500, predictedValue: 18000, riskLevel: 'low' },
        { customerId: 'customer-6', customerName: 'Skyler White', totalValue: 12000, averageMonthlyValue: 2000, predictedValue: 15000, riskLevel: 'low' },
        { customerId: 'customer-10', customerName: 'Gustavo Fring', totalValue: 10000, averageMonthlyValue: 1667, predictedValue: 12000, riskLevel: 'low' },
        { customerId: 'customer-5', customerName: 'Jesse Pinkman', totalValue: 5000, averageMonthlyValue: 833, predictedValue: 6000, riskLevel: 'high' },
        { customerId: 'customer-9', customerName: 'Saul Goodman', totalValue: 8000, averageMonthlyValue: 1333, predictedValue: 9500, riskLevel: 'medium' }
      ],
      behaviorPatterns: [
        { pattern: 'Early Payment', frequency: 0.35, impact: 'positive', description: 'Customers who pay before due date', recommendation: 'Offer early payment discounts' },
        { pattern: 'Service Bundling', frequency: 0.28, impact: 'positive', description: 'Customers who use multiple services', recommendation: 'Create service packages' },
        { pattern: 'Payment Delays', frequency: 0.22, impact: 'negative', description: 'Customers with consistent late payments', recommendation: 'Implement payment reminders' },
        { pattern: 'Seasonal Usage', frequency: 0.18, impact: 'neutral', description: 'Customers with seasonal service needs', recommendation: 'Plan for seasonal variations' }
      ],
      churnRisk: [
        { customerId: 'customer-5', customerName: 'Jesse Pinkman', riskScore: 0.8, riskFactors: ['Payment delays', 'Service dissatisfaction'], retentionProbability: 0.3, recommendedActions: ['Payment plan', 'Service review'] },
        { customerId: 'customer-9', customerName: 'Saul Goodman', riskScore: 0.6, riskFactors: ['Irregular usage', 'Communication issues'], retentionProbability: 0.5, recommendedActions: ['Regular check-ins', 'Service optimization'] },
        { customerId: 'customer-11', customerName: 'Mike Ehrmantraut', riskScore: 0.4, riskFactors: ['Age-related concerns'], retentionProbability: 0.7, recommendedActions: ['Accessibility improvements', 'Senior-friendly services'] }
      ],
      satisfactionScores: [
        { metric: 'Overall Satisfaction', score: 4.2, trend: 'up', benchmark: 4.0, improvement: 0.2 },
        { metric: 'Service Quality', score: 4.5, trend: 'stable', benchmark: 4.2, improvement: 0.3 },
        { metric: 'Billing Clarity', score: 3.8, trend: 'up', benchmark: 3.5, improvement: 0.3 },
        { metric: 'Payment Process', score: 4.0, trend: 'stable', benchmark: 3.8, improvement: 0.2 },
        { metric: 'Communication', score: 4.1, trend: 'up', benchmark: 3.9, improvement: 0.2 }
      ]
    };
  }

  private generateVendorPerformance(): VendorPerformance {
    return {
      vendorMetrics: [
        { vendorId: 'vendor-1', vendorName: 'Dr. Smith Clinic', responseTime: 2.5, accuracy: 0.95, reliability: 0.92, costEffectiveness: 0.88, overallScore: 0.92 },
        { vendorId: 'vendor-2', vendorName: 'ABC Hospital', responseTime: 3.2, accuracy: 0.89, reliability: 0.87, costEffectiveness: 0.85, overallScore: 0.87 },
        { vendorId: 'vendor-3', vendorName: 'City Medical Center', responseTime: 2.8, accuracy: 0.91, reliability: 0.89, costEffectiveness: 0.82, overallScore: 0.88 },
        { vendorId: 'vendor-4', vendorName: 'Family Health Clinic', responseTime: 2.1, accuracy: 0.93, reliability: 0.94, costEffectiveness: 0.90, overallScore: 0.92 },
        { vendorId: 'vendor-5', vendorName: 'Regional Hospital', responseTime: 3.5, accuracy: 0.87, reliability: 0.85, costEffectiveness: 0.78, overallScore: 0.84 },
        { vendorId: 'vendor-6', vendorName: 'Metro Medical', responseTime: 2.9, accuracy: 0.90, reliability: 0.88, costEffectiveness: 0.86, overallScore: 0.88 }
      ],
      efficiencyScores: [
        { vendorId: 'vendor-1', vendorName: 'Dr. Smith Clinic', processingTime: 1.8, errorRate: 0.02, customerSatisfaction: 4.5, efficiencyScore: 0.94 },
        { vendorId: 'vendor-2', vendorName: 'ABC Hospital', processingTime: 2.3, errorRate: 0.05, customerSatisfaction: 4.2, efficiencyScore: 0.87 },
        { vendorId: 'vendor-3', vendorName: 'City Medical Center', processingTime: 2.1, errorRate: 0.03, customerSatisfaction: 4.3, efficiencyScore: 0.89 },
        { vendorId: 'vendor-4', vendorName: 'Family Health Clinic', processingTime: 1.6, errorRate: 0.01, customerSatisfaction: 4.6, efficiencyScore: 0.95 },
        { vendorId: 'vendor-5', vendorName: 'Regional Hospital', processingTime: 2.8, errorRate: 0.07, customerSatisfaction: 4.0, efficiencyScore: 0.82 },
        { vendorId: 'vendor-6', vendorName: 'Metro Medical', processingTime: 2.2, errorRate: 0.04, customerSatisfaction: 4.1, efficiencyScore: 0.86 }
      ],
      costAnalysis: [
        { vendorId: 'vendor-1', vendorName: 'Dr. Smith Clinic', totalCost: 45000, costPerService: 150, valueScore: 0.92, recommendation: 'Maintain partnership' },
        { vendorId: 'vendor-2', vendorName: 'ABC Hospital', totalCost: 38000, costPerService: 190, valueScore: 0.85, recommendation: 'Negotiate pricing' },
        { vendorId: 'vendor-3', vendorName: 'City Medical Center', totalCost: 32000, costPerService: 160, valueScore: 0.88, recommendation: 'Continue current terms' },
        { vendorId: 'vendor-4', vendorName: 'Family Health Clinic', totalCost: 28000, costPerService: 140, valueScore: 0.94, recommendation: 'Expand partnership' },
        { vendorId: 'vendor-5', vendorName: 'Regional Hospital', totalCost: 35000, costPerService: 175, valueScore: 0.82, recommendation: 'Review contract terms' },
        { vendorId: 'vendor-6', vendorName: 'Metro Medical', totalCost: 30000, costPerService: 150, valueScore: 0.86, recommendation: 'Monitor performance' }
      ],
      qualityRatings: [
        { vendorId: 'vendor-1', vendorName: 'Dr. Smith Clinic', serviceQuality: 4.6, communicationQuality: 4.5, timeliness: 4.7, overallRating: 4.6 },
        { vendorId: 'vendor-2', vendorName: 'ABC Hospital', serviceQuality: 4.2, communicationQuality: 4.0, timeliness: 4.1, overallRating: 4.1 },
        { vendorId: 'vendor-3', vendorName: 'City Medical Center', serviceQuality: 4.3, communicationQuality: 4.2, timeliness: 4.4, overallRating: 4.3 },
        { vendorId: 'vendor-4', vendorName: 'Family Health Clinic', serviceQuality: 4.7, communicationQuality: 4.6, timeliness: 4.8, overallRating: 4.7 },
        { vendorId: 'vendor-5', vendorName: 'Regional Hospital', serviceQuality: 4.0, communicationQuality: 3.8, timeliness: 3.9, overallRating: 3.9 },
        { vendorId: 'vendor-6', vendorName: 'Metro Medical', serviceQuality: 4.1, communicationQuality: 4.0, timeliness: 4.2, overallRating: 4.1 }
      ],
      recommendations: [
        { vendorId: 'vendor-4', vendorName: 'Family Health Clinic', recommendation: 'Expand partnership', reason: 'Highest quality and efficiency scores', expectedImpact: 'Increase service quality by 15%', priority: 'high' },
        { vendorId: 'vendor-2', vendorName: 'ABC Hospital', recommendation: 'Performance improvement plan', reason: 'Below average efficiency and quality', expectedImpact: 'Improve customer satisfaction by 20%', priority: 'medium' },
        { vendorId: 'vendor-5', vendorName: 'Regional Hospital', recommendation: 'Contract review', reason: 'High costs with low quality scores', expectedImpact: 'Reduce costs by 10%', priority: 'high' }
      ]
    };
  }

  private generatePredictiveAnalytics(): PredictiveAnalytics {
    return {
      revenueForecast: [
        { period: 'Jul 2025', predictedRevenue: 172000, confidence: 0.85, factors: ['Seasonal trends', 'Customer growth'], recommendations: ['Increase marketing', 'Expand services'] },
        { period: 'Aug 2025', predictedRevenue: 185000, confidence: 0.82, factors: ['Back-to-school season', 'New customer acquisition'], recommendations: ['Prepare for peak demand', 'Staff planning'] },
        { period: 'Sep 2025', predictedRevenue: 178000, confidence: 0.80, factors: ['Post-summer adjustment', 'Market conditions'], recommendations: ['Maintain current operations', 'Monitor trends'] }
      ],
      paymentPredictions: [
        { billId: 'bill-8', customerName: 'Jesse Pinkman', amount: 864, paymentProbability: 0.6, expectedPaymentDate: '2025-07-15', riskFactors: ['Payment history', 'Financial stability'] },
        { billId: 'bill-10', customerName: 'Hank Schrader', amount: 1944, paymentProbability: 0.8, expectedPaymentDate: '2025-07-10', riskFactors: ['Insurance coverage', 'Employment status'] },
        { billId: 'bill-12', customerName: 'Saul Goodman', amount: 1620, paymentProbability: 0.7, expectedPaymentDate: '2025-07-12', riskFactors: ['Business cash flow', 'Seasonal patterns'] }
      ],
      demandForecast: [
        { serviceType: 'Blood Tests', predictedDemand: 45, currentDemand: 38, growthRate: 18.4, seasonalFactors: ['Summer health checks', 'Annual physicals'] },
        { serviceType: 'MRI Scans', predictedDemand: 28, currentDemand: 25, growthRate: 12.0, seasonalFactors: ['Sports injuries', 'Accident season'] },
        { serviceType: 'X-Ray', predictedDemand: 35, currentDemand: 32, growthRate: 9.4, seasonalFactors: ['Fracture season', 'Elderly care'] },
        { serviceType: 'CT Scans', predictedDemand: 22, currentDemand: 20, growthRate: 10.0, seasonalFactors: ['Emergency cases', 'Diagnostic needs'] }
      ],
      riskAssessments: [
        { riskType: 'Payment Default', riskLevel: 'medium', probability: 0.25, impact: 0.7, mitigation: ['Payment plans', 'Early intervention'], monitoring: ['Payment tracking', 'Customer communication'] },
        { riskType: 'Vendor Reliability', riskLevel: 'low', probability: 0.15, impact: 0.5, mitigation: ['Backup vendors', 'Quality monitoring'], monitoring: ['Performance metrics', 'Customer feedback'] },
        { riskType: 'Market Competition', riskLevel: 'medium', probability: 0.35, impact: 0.6, mitigation: ['Service differentiation', 'Pricing strategy'], monitoring: ['Market analysis', 'Competitor tracking'] }
      ],
      growthProjections: [
        { metric: 'Revenue', currentValue: 165000, projectedValue: 200000, growthRate: 21.2, timeframe: '12 months', assumptions: ['Customer retention', 'Market growth'] },
        { metric: 'Customer Base', currentValue: 13, projectedValue: 18, growthRate: 38.5, timeframe: '12 months', assumptions: ['Marketing effectiveness', 'Service quality'] },
        { metric: 'Service Volume', currentValue: 150, projectedValue: 200, growthRate: 33.3, timeframe: '12 months', assumptions: ['Demand growth', 'Capacity expansion'] }
      ]
    };
  }

  private generateOperationalMetrics(): OperationalMetrics {
    return {
      processEfficiency: [
        { process: 'Bill Generation', efficiency: 0.85, bottlenecks: ['Manual data entry', 'Approval delays'], improvements: ['Automated templates', 'Streamlined approval'], timeSaved: 2.5 },
        { process: 'Payment Processing', efficiency: 0.78, bottlenecks: ['Manual reconciliation', 'Bank delays'], improvements: ['Automated matching', 'Real-time processing'], timeSaved: 1.8 },
        { process: 'Customer Onboarding', efficiency: 0.82, bottlenecks: ['Document collection', 'Verification delays'], improvements: ['Digital forms', 'Automated verification'], timeSaved: 3.2 }
      ],
      resourceUtilization: [
        { resource: 'Billing Staff', utilization: 0.75, capacity: 100, efficiency: 0.82, recommendations: ['Cross-training', 'Workload balancing'] },
        { resource: 'IT Systems', utilization: 0.65, capacity: 100, efficiency: 0.88, recommendations: ['System optimization', 'Capacity planning'] },
        { resource: 'Customer Service', utilization: 0.70, capacity: 100, efficiency: 0.85, recommendations: ['Training programs', 'Process improvement'] }
      ],
      automationOpportunities: [
        { process: 'Invoice Generation', automationPotential: 0.90, timeSaved: 4.5, costSaved: 2500, implementation: 'Template automation', priority: 'high' },
        { process: 'Payment Reminders', automationPotential: 0.85, timeSaved: 2.0, costSaved: 1200, implementation: 'Automated email system', priority: 'high' },
        { process: 'Report Generation', automationPotential: 0.80, timeSaved: 3.0, costSaved: 1800, implementation: 'Scheduled reporting', priority: 'medium' }
      ],
      workflowOptimization: [
        { workflow: 'Bill-to-Payment', currentEfficiency: 0.72, optimizedEfficiency: 0.88, improvements: ['Automated matching', 'Real-time updates'], expectedBenefits: ['Faster processing', 'Reduced errors'] },
        { workflow: 'Customer Communication', currentEfficiency: 0.68, optimizedEfficiency: 0.85, improvements: ['Automated notifications', 'Self-service portal'], expectedBenefits: ['Better experience', 'Reduced workload'] }
      ],
      performanceKPIs: [
        { kpi: 'Average Processing Time', currentValue: 2.5, targetValue: 2.0, performance: 0.80, trend: 'up', action: 'Process automation' },
        { kpi: 'Customer Satisfaction', currentValue: 4.2, targetValue: 4.5, performance: 0.93, trend: 'up', action: 'Service improvement' },
        { kpi: 'Payment Collection Rate', currentValue: 0.85, targetValue: 0.90, performance: 0.94, trend: 'up', action: 'Payment optimization' }
      ]
    };
  }

  private generateMarketIntelligence(): MarketIntelligence {
    return {
      marketTrends: [
        { trend: 'Digital Health Adoption', impact: 'positive', magnitude: 0.8, timeframe: '6-12 months', implications: ['Increased demand', 'Technology requirements'] },
        { trend: 'Telemedicine Growth', impact: 'positive', magnitude: 0.7, timeframe: '3-6 months', implications: ['Service expansion', 'Competitive advantage'] },
        { trend: 'Regulatory Changes', impact: 'negative', magnitude: 0.4, timeframe: '12+ months', implications: ['Compliance costs', 'Process changes'] }
      ],
      competitiveAnalysis: [
        { competitor: 'MedTech Solutions', strength: 0.7, weakness: 0.3, opportunity: 0.6, threat: 0.4, recommendation: 'Focus on service quality' },
        { competitor: 'HealthCare Pro', strength: 0.8, weakness: 0.2, opportunity: 0.5, threat: 0.7, recommendation: 'Differentiate pricing' },
        { competitor: 'MediBilling Plus', strength: 0.6, weakness: 0.4, opportunity: 0.7, threat: 0.3, recommendation: 'Leverage technology advantage' }
      ],
      pricingInsights: [
        { service: 'Blood Tests', currentPrice: 150, marketPrice: 145, recommendation: 'Maintain current pricing', expectedImpact: 0.05, confidence: 0.85 },
        { service: 'MRI Scans', currentPrice: 800, marketPrice: 750, recommendation: 'Consider price adjustment', expectedImpact: -0.08, confidence: 0.78 },
        { service: 'X-Ray', currentPrice: 120, marketPrice: 125, recommendation: 'Increase pricing', expectedImpact: 0.12, confidence: 0.82 }
      ],
      opportunityAnalysis: [
        { opportunity: 'Telemedicine Services', potential: 0.8, effort: 0.6, priority: 'high', timeline: '6 months', requirements: ['Technology platform', 'Regulatory compliance'] },
        { opportunity: 'Mobile App Development', potential: 0.7, effort: 0.8, priority: 'medium', timeline: '9 months', requirements: ['Development team', 'User research'] },
        { opportunity: 'AI-Powered Analytics', potential: 0.9, effort: 0.7, priority: 'high', timeline: '12 months', requirements: ['Data infrastructure', 'ML expertise'] }
      ],
      industryBenchmarks: [
        { metric: 'Payment Collection Rate', yourValue: 0.85, industryAverage: 0.78, topQuartile: 0.90, performance: 'above', recommendation: 'Maintain current practices' },
        { metric: 'Customer Satisfaction', yourValue: 4.2, industryAverage: 3.8, topQuartile: 4.5, performance: 'above', recommendation: 'Continue service excellence' },
        { metric: 'Processing Efficiency', yourValue: 0.82, industryAverage: 0.75, topQuartile: 0.88, performance: 'above', recommendation: 'Optimize further' }
      ]
    };
  }

  private saveAnalyticsData(data: AnalyticsData): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
  }

  public getAnalyticsData(): Observable<AnalyticsData | null> {
    return this.analytics$;
  }

  public refreshAnalyticsData(): void {
    this.generateMockupData();
  }

  public getFinancialMetrics(): Observable<FinancialMetrics> {
    return new Observable(observer => {
      this.analytics$.subscribe(data => {
        if (data) {
          observer.next(data.financialMetrics);
        }
      });
    });
  }

  public getCustomerInsights(): Observable<CustomerInsights> {
    return new Observable(observer => {
      this.analytics$.subscribe(data => {
        if (data) {
          observer.next(data.customerInsights);
        }
      });
    });
  }

  public getVendorPerformance(): Observable<VendorPerformance> {
    return new Observable(observer => {
      this.analytics$.subscribe(data => {
        if (data) {
          observer.next(data.vendorPerformance);
        }
      });
    });
  }

  public getPredictiveAnalytics(): Observable<PredictiveAnalytics> {
    return new Observable(observer => {
      this.analytics$.subscribe(data => {
        if (data) {
          observer.next(data.predictiveAnalytics);
        }
      });
    });
  }

  public getOperationalMetrics(): Observable<OperationalMetrics> {
    return new Observable(observer => {
      this.analytics$.subscribe(data => {
        if (data) {
          observer.next(data.operationalMetrics);
        }
      });
    });
  }

  public getMarketIntelligence(): Observable<MarketIntelligence> {
    return new Observable(observer => {
      this.analytics$.subscribe(data => {
        if (data) {
          observer.next(data.marketIntelligence);
        }
      });
    });
  }
}
