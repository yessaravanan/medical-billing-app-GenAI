export interface AnalyticsData {
  financialMetrics: FinancialMetrics;
  customerInsights: CustomerInsights;
  vendorPerformance: VendorPerformance;
  predictiveAnalytics: PredictiveAnalytics;
  operationalMetrics: OperationalMetrics;
  marketIntelligence: MarketIntelligence;
}

export interface FinancialMetrics {
  revenueTrends: RevenueTrend[];
  cashFlowAnalysis: CashFlowData;
  profitMargins: ProfitMarginData[];
  outstandingBalances: OutstandingBalance[];
  paymentEfficiency: PaymentEfficiency;
}

export interface RevenueTrend {
  month: string;
  revenue: number;
  growth: number;
  forecast: number;
  confidence: number;
}

export interface CashFlowData {
  currentMonth: number;
  previousMonth: number;
  projectedNextMonth: number;
  averageDailyCashFlow: number;
  peakCashFlowDay: string;
  lowCashFlowDay: string;
}

export interface ProfitMarginData {
  serviceType: string;
  margin: number;
  revenue: number;
  cost: number;
  trend: 'up' | 'down' | 'stable';
}

export interface OutstandingBalance {
  customerId: string;
  customerName: string;
  amount: number;
  daysOverdue: number;
  riskScore: number;
  paymentProbability: number;
}

export interface PaymentEfficiency {
  averagePaymentTime: number;
  onTimePaymentRate: number;
  latePaymentRate: number;
  collectionRate: number;
  preferredPaymentMethod: string;
}

export interface CustomerInsights {
  customerSegments: CustomerSegment[];
  lifetimeValues: CustomerLifetimeValue[];
  behaviorPatterns: BehaviorPattern[];
  churnRisk: ChurnRisk[];
  satisfactionScores: SatisfactionScore[];
}

export interface CustomerSegment {
  segment: string;
  count: number;
  averageValue: number;
  growthRate: number;
  characteristics: string[];
}

export interface CustomerLifetimeValue {
  customerId: string;
  customerName: string;
  totalValue: number;
  averageMonthlyValue: number;
  predictedValue: number;
  riskLevel: 'low' | 'medium' | 'high';
}

export interface BehaviorPattern {
  pattern: string;
  frequency: number;
  impact: 'positive' | 'negative' | 'neutral';
  description: string;
  recommendation: string;
}

export interface ChurnRisk {
  customerId: string;
  customerName: string;
  riskScore: number;
  riskFactors: string[];
  retentionProbability: number;
  recommendedActions: string[];
}

export interface SatisfactionScore {
  metric: string;
  score: number;
  trend: 'up' | 'down' | 'stable';
  benchmark: number;
  improvement: number;
}

export interface VendorPerformance {
  vendorMetrics: VendorMetric[];
  efficiencyScores: EfficiencyScore[];
  costAnalysis: CostAnalysis[];
  qualityRatings: QualityRating[];
  recommendations: VendorRecommendation[];
}

export interface VendorMetric {
  vendorId: string;
  vendorName: string;
  responseTime: number;
  accuracy: number;
  reliability: number;
  costEffectiveness: number;
  overallScore: number;
}

export interface EfficiencyScore {
  vendorId: string;
  vendorName: string;
  processingTime: number;
  errorRate: number;
  customerSatisfaction: number;
  efficiencyScore: number;
}

export interface CostAnalysis {
  vendorId: string;
  vendorName: string;
  totalCost: number;
  costPerService: number;
  valueScore: number;
  recommendation: string;
}

export interface QualityRating {
  vendorId: string;
  vendorName: string;
  serviceQuality: number;
  communicationQuality: number;
  timeliness: number;
  overallRating: number;
}

export interface VendorRecommendation {
  vendorId: string;
  vendorName: string;
  recommendation: string;
  reason: string;
  expectedImpact: string;
  priority: 'high' | 'medium' | 'low';
}

export interface PredictiveAnalytics {
  revenueForecast: RevenueForecast[];
  paymentPredictions: PaymentPrediction[];
  demandForecast: DemandForecast[];
  riskAssessments: RiskAssessment[];
  growthProjections: GrowthProjection[];
}

export interface RevenueForecast {
  period: string;
  predictedRevenue: number;
  confidence: number;
  factors: string[];
  recommendations: string[];
}

export interface PaymentPrediction {
  billId: string;
  customerName: string;
  amount: number;
  paymentProbability: number;
  expectedPaymentDate: string;
  riskFactors: string[];
}

export interface DemandForecast {
  serviceType: string;
  predictedDemand: number;
  currentDemand: number;
  growthRate: number;
  seasonalFactors: string[];
}

export interface RiskAssessment {
  riskType: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  probability: number;
  impact: number;
  mitigation: string[];
  monitoring: string[];
}

export interface GrowthProjection {
  metric: string;
  currentValue: number;
  projectedValue: number;
  growthRate: number;
  timeframe: string;
  assumptions: string[];
}

export interface OperationalMetrics {
  processEfficiency: ProcessEfficiency[];
  resourceUtilization: ResourceUtilization[];
  automationOpportunities: AutomationOpportunity[];
  workflowOptimization: WorkflowOptimization[];
  performanceKPIs: PerformanceKPI[];
}

export interface ProcessEfficiency {
  process: string;
  efficiency: number;
  bottlenecks: string[];
  improvements: string[];
  timeSaved: number;
}

export interface ResourceUtilization {
  resource: string;
  utilization: number;
  capacity: number;
  efficiency: number;
  recommendations: string[];
}

export interface AutomationOpportunity {
  process: string;
  automationPotential: number;
  timeSaved: number;
  costSaved: number;
  implementation: string;
  priority: 'high' | 'medium' | 'low';
}

export interface WorkflowOptimization {
  workflow: string;
  currentEfficiency: number;
  optimizedEfficiency: number;
  improvements: string[];
  expectedBenefits: string[];
}

export interface PerformanceKPI {
  kpi: string;
  currentValue: number;
  targetValue: number;
  performance: number;
  trend: 'up' | 'down' | 'stable';
  action: string;
}

export interface MarketIntelligence {
  marketTrends: MarketTrend[];
  competitiveAnalysis: CompetitiveAnalysis[];
  pricingInsights: PricingInsight[];
  opportunityAnalysis: OpportunityAnalysis[];
  industryBenchmarks: IndustryBenchmark[];
}

export interface MarketTrend {
  trend: string;
  impact: 'positive' | 'negative' | 'neutral';
  magnitude: number;
  timeframe: string;
  implications: string[];
}

export interface CompetitiveAnalysis {
  competitor: string;
  strength: number;
  weakness: number;
  opportunity: number;
  threat: number;
  recommendation: string;
}

export interface PricingInsight {
  service: string;
  currentPrice: number;
  marketPrice: number;
  recommendation: string;
  expectedImpact: number;
  confidence: number;
}

export interface OpportunityAnalysis {
  opportunity: string;
  potential: number;
  effort: number;
  priority: 'high' | 'medium' | 'low';
  timeline: string;
  requirements: string[];
}

export interface IndustryBenchmark {
  metric: string;
  yourValue: number;
  industryAverage: number;
  topQuartile: number;
  performance: 'above' | 'average' | 'below';
  recommendation: string;
}
