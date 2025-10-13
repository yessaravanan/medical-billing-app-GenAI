import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { SystemData } from './gemini.service';
import { ResponseFormatterService } from './response-formatter.service';

export interface FallbackResponse {
  text: string;
  suggestions?: string[];
  confidence: number;
  dataSources: string[];
  isFallback: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class GenaiFallbackService {

  constructor(private formatter: ResponseFormatterService) {}

  /**
   * Process user input and return fallback response if pattern matches
   */
  processQuery(userInput: string, systemData: SystemData): Observable<FallbackResponse | null> {
    const normalizedInput = userInput.toLowerCase().trim();
    
    // Try to match patterns and return appropriate response
    const response = this.matchPattern(normalizedInput, systemData);
    
    if (response) {
      return of(response);
    }
    
    return of(null); // No pattern matched, let Gemini handle it
  }

  /**
   * Match user input against predefined patterns
   */
  private matchPattern(input: string, systemData: SystemData): FallbackResponse | null {
    
    // Debug logging
    console.log('🔍 [FALLBACK DEBUG] Matching pattern for input:', input);
    console.log('🔍 [FALLBACK DEBUG] System data available:', {
      bills: systemData.bills?.length || 0,
      payments: systemData.payments?.length || 0,
      customers: systemData.customers?.length || 0,
      vendors: systemData.vendors?.length || 0,
      exceptions: systemData.exceptions?.length || 0
    });
    
    // Count queries - only for simple, direct count requests
    if (this.matchesPattern(input, ['count bills', 'count payments', 'count customers', 'count vendors', 'total bills', 'total payments', 'total customers', 'total vendors'])) {
      console.log('🔍 [FALLBACK DEBUG] Matched count query pattern');
      return this.handleCountQuery(input, systemData);
    }
    
    // Revenue and financial queries - only for direct revenue requests
    if (this.matchesPattern(input, ['show revenue', 'total revenue', 'revenue summary', 'show income', 'show earnings'])) {
      return this.handleRevenueQuery(systemData);
    }
    
    // Outstanding balance queries - only for direct outstanding requests
    if (this.matchesPattern(input, ['show outstanding', 'outstanding balance', 'show balance', 'unpaid bills', 'pending payment'])) {
      return this.handleOutstandingQuery(systemData);
    }
    
    // Collection rate queries - only for direct collection rate requests
    if (this.matchesPattern(input, ['show collection rate', 'collection rate', 'show payment rate', 'payment rate', 'show collected'])) {
      return this.handleCollectionRateQuery(systemData);
    }
    
    // Payment analytics queries
    if (this.matchesPattern(input, ['payment analytics', 'payment analysis', 'payment summary', 'payment breakdown'])) {
      return this.handlePaymentAnalyticsQuery(systemData);
    }
    
    // Recent activity queries - only for direct recent activity requests
    if (this.matchesPattern(input, ['show recent', 'show latest', 'show new', 'show last', 'recent activity', 'latest activity'])) {
      return this.handleRecentActivityQuery(input, systemData);
    }
    
    // Specific pending bills query - HIGHEST PRIORITY
    if (this.matchesPattern(input, ['show pending bills', 'pending bills', 'pending bill', 'show pending', 'pending'])) {
      console.log('🔍 [FALLBACK DEBUG] Matched pending bills pattern - using handlePendingBillsQuery');
      return this.handlePendingBillsQuery(systemData);
    }
    
    // Oldest pending bills query
    if (this.matchesPattern(input, ['show oldest pending bills', 'oldest pending bills', 'oldest bills', 'oldest pending'])) {
      console.log('🔍 [FALLBACK DEBUG] Matched oldest pending bills pattern');
      return this.handleOldestPendingBillsQuery(systemData);
    }
    
    // Highest amount bills query
    if (this.matchesPattern(input, ['show highest amount bills', 'highest amount bills', 'highest bills', 'highest amount'])) {
      console.log('🔍 [FALLBACK DEBUG] Matched highest amount bills pattern');
      return this.handleHighestAmountBillsQuery(systemData);
    }
    
    // Bills by vendor query
    if (this.matchesPattern(input, ['show bills by vendor', 'bills by vendor', 'vendor bills', 'bills vendor'])) {
      console.log('🔍 [FALLBACK DEBUG] Matched bills by vendor pattern');
      return this.handleBillsByVendorQuery(systemData);
    }
    
    // Bills by customer query
    if (this.matchesPattern(input, ['show bills by customer', 'bills by customer', 'customer bills', 'bills customer'])) {
      console.log('🔍 [FALLBACK DEBUG] Matched bills by customer pattern');
      return this.handleBillsByCustomerQuery(systemData);
    }
    
    // Bills due this week query
    if (this.matchesPattern(input, ['show bills due this week', 'bills due this week', 'due this week', 'bills due week'])) {
      console.log('🔍 [FALLBACK DEBUG] Matched bills due this week pattern');
      return this.handleBillsDueThisWeekQuery(systemData);
    }
    
    // Work queue queries - only for direct work queue requests
    if (this.matchesPattern(input, ['show work queue', 'workqueue', 'tasks', 'pending tasks'])) {
      console.log('🔍 [FALLBACK DEBUG] Matched work queue pattern');
      return this.handleWorkQueueQuery(systemData);
    }
    
    // Work queue by priority - only for direct priority requests
    if (this.matchesPattern(input, ['show work queue by priority', 'priority queue'])) {
      console.log('🔍 [FALLBACK DEBUG] Matched work queue by priority pattern');
      return this.handleWorkQueueByPriorityQuery(systemData);
    }
    
    // Work queue by amount - only for direct amount requests
    if (this.matchesPattern(input, ['show work queue by amount', 'amount queue'])) {
      console.log('🔍 [FALLBACK DEBUG] Matched work queue by amount pattern');
      return this.handleWorkQueueByAmountQuery(systemData);
    }
    
    // Work queue summary - only for direct summary requests
    if (this.matchesPattern(input, ['show work queue summary', 'work summary'])) {
      console.log('🔍 [FALLBACK DEBUG] Matched work queue summary pattern');
      return this.handleWorkQueueSummaryQuery(systemData);
    }
    
    // Status queries - only for direct status requests
    if (this.matchesPattern(input, ['show status', 'bill status', 'payment status', 'customer status', 'vendor status'])) {
      return this.handleStatusQuery(input, systemData);
    }
    
    // Help and capability queries
    if (this.matchesPattern(input, ['help', 'what can you do', 'capabilities', 'features'])) {
      return this.handleHelpQuery();
    }
    
    // Greeting queries
    if (this.matchesPattern(input, ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening'])) {
      return this.handleGreetingQuery();
    }
    
    return null; // No pattern matched
  }

  /**
   * Check if input matches any of the patterns
   */
  private matchesPattern(input: string, patterns: string[]): boolean {
    return patterns.some(pattern => input.includes(pattern));
  }

  /**
   * Handle count-related queries
   */
  private handleCountQuery(input: string, systemData: SystemData): FallbackResponse {
    let response = '';
    let suggestions: string[] = [];
    
    if (input.includes('bill')) {
      // Format as table for better display
      const billData = systemData.bills.slice(0, 5).map(bill => ({
        'Bill #': bill.billNumber || bill.id,
        'Amount': `$${(bill.totalAmount || 0).toFixed(2)}`,
        'Status': bill.status || 'Unknown'
      }));
      
      response = `📊 **Bill Count:** ${systemData.summary.totalBills} bills\n\n`;
      response += this.formatter.formatAsHtmlTable(billData, ['Bill #', 'Amount', 'Status'], 'Bill Summary');
      suggestions = ['Show pending bills', 'Total revenue', 'Recent payments'];
    }
    else if (input.includes('payment')) {
      // Format as table for better display
      const paymentData = systemData.payments.slice(0, 5).map(payment => ({
        'Payment #': payment.paymentNumber || payment.id,
        'Amount': `$${(payment.amount || 0).toFixed(2)}`,
        'Status': payment.status || 'Unknown'
      }));
      
      response = `💰 **Payment Count:** ${systemData.summary.totalPayments} payments\n\n`;
      response += this.formatter.formatAsHtmlTable(paymentData, ['Payment #', 'Amount', 'Status'], 'Payment Summary');
      suggestions = ['Total collected', 'Collection rate', 'Recent bills'];
    }
    else if (input.includes('customer')) {
      // Format as table for better display
      const customerData = systemData.customers.slice(0, 5).map(customer => ({
        'Name': `${customer.firstName || ''} ${customer.lastName || ''}`.trim() || 'Unknown',
        'Email': customer.email || 'No email',
        'Status': customer.isActive ? 'Active' : 'Inactive'
      }));
      
      response = `👥 **Customer Count:** ${systemData.summary.totalCustomers} customers\n\n`;
      response += this.formatter.formatAsHtmlTable(customerData, ['Name', 'Email', 'Status'], 'Customer Summary');
      suggestions = ['Active customers', 'Customer details', 'Recent activity'];
    }
    else if (input.includes('vendor')) {
      // Format as table for better display
      const vendorData = systemData.vendors.slice(0, 5).map(vendor => ({
        'Name': vendor.name || 'Unknown',
        'Status': vendor.status || 'Unknown',
        'Active': vendor.isActive ? 'Yes' : 'No'
      }));
      
      response = `🏢 **Vendor Count:** ${systemData.summary.totalVendors} vendors\n\n`;
      response += this.formatter.formatAsHtmlTable(vendorData, ['Name', 'Status', 'Active'], 'Vendor Summary');
      suggestions = ['Active vendors', 'Vendor performance', 'Vendor details'];
    }
    else if (input.includes('variance') || input.includes('exception')) {
      // Handle variance queries
      const variances = systemData.exceptions || [];
      const varianceCount = variances.length;
      
      // Check if asking about types of variances
      if (input.includes('types') || input.includes('different types')) {
        // Get unique variance types
        const varianceTypes = [...new Set(variances.map((e: any) => e.type))];
        const typeCounts = varianceTypes.map(type => ({
          type: type,
          count: variances.filter((e: any) => e.type === type).length
        }));
        
        response = `📊 **Variance Types in Your System:**\n\n`;
        response += `**Total Variances:** ${varianceCount}\n\n`;
        response += `**Variance Types Found:**\n`;
        
        typeCounts.forEach(typeInfo => {
          response += `• **${typeInfo.type}:** ${typeInfo.count} variances\n`;
        });
        
        response += `\n**Key Insights:**\n`;
        response += `• **Most Common:** ${typeCounts.sort((a, b) => b.count - a.count)[0]?.type || 'N/A'}\n`;
        response += `• **Total Types:** ${varianceTypes.length}\n`;
        
        suggestions = ['Variance analysis', 'Variance details', 'Type breakdown'];
      } else {
        response = `📊 **Variance Analysis:**\n`;
        response += `• **Total Variances:** ${varianceCount}\n`;
        response += `• **Critical Variances:** ${variances.filter((e: any) => e.severity === 'CRITICAL' || e.severity === 'HIGH').length}\n`;
        response += `• **Open Variances:** ${variances.filter((e: any) => e.status === 'OPEN').length}\n`;
        response += `• **Resolved Variances:** ${variances.filter((e: any) => e.status === 'RESOLVED').length}\n`;
        
        suggestions = ['Variance details', 'Variance summary', 'Critical issues'];
      }
    }
    else if (input.includes('why') && (input.includes('fallback') || input.includes('service'))) {
      // Handle system explanation queries
      response = `🔧 **System Architecture Explanation:**\n\n`;
      response += `**Why Fallback Service is Used:**\n`;
      response += `• **Pattern Matching:** Your query matched a predefined pattern\n`;
      response += `• **Fast Response:** Fallback provides instant answers for common queries\n`;
      response += `• **Reliability:** No API calls needed, always available\n`;
      response += `• **Cost Effective:** Reduces API usage for simple questions\n\n`;
      response += `**When Gemini AI is Used:**\n`;
      response += `• Complex analytical questions\n`;
      response += `• Questions requiring AI reasoning\n`;
      response += `• Queries not matching fallback patterns\n\n`;
      response += `**Your Query Analysis:**\n`;
      response += `• Query: "${input}"\n`;
      response += `• Pattern Matched: Count query with variance keywords\n`;
      response += `• Data Source: Variance data (${systemData.exceptions?.length || 0} exceptions)\n`;
      
      suggestions = ['How does the system work?', 'Show system status', 'Debug information'];
    }
    else if (input.includes('how') && input.includes('system') || input.includes('how') && input.includes('work')) {
      // Handle system explanation queries
      response = `🤖 **GenAI Assistant System Flow:**\n\n`;
      response += `**1. Query Processing:**\n`;
      response += `• User sends message\n`;
      response += `• System determines data source (standard/variance)\n`;
      response += `• Loads appropriate system data\n\n`;
      response += `**2. Response Generation:**\n`;
      response += `• **Fallback Service First:** Pattern matching for common queries\n`;
      response += `• **Gemini AI Second:** AI reasoning for complex questions\n`;
      response += `• **Source Indicator:** Shows which service responded\n\n`;
      response += `**3. Data Sources:**\n`;
      response += `• **Standard Data:** Bills, payments, customers, vendors\n`;
      response += `• **Variance Data:** Exceptions, anomalies, discrepancies\n\n`;
      response += `**4. Response Types:**\n`;
      response += `• 🔵 Fallback Service: Fast, pattern-based responses\n`;
      response += `• 🟢 Gemini AI: AI-powered analytical responses\n`;
      response += `• 🧪 Test Mode: Mock responses for testing\n`;
      
      suggestions = ['System performance', 'Debug mode', 'Test mode'];
    }
    else {
      response = `📈 **System Overview:**\n`;
      response += `• Bills: ${systemData.summary.totalBills}\n`;
      response += `• Payments: ${systemData.summary.totalPayments}\n`;
      response += `• Customers: ${systemData.summary.totalCustomers}\n`;
      response += `• Vendors: ${systemData.summary.totalVendors}\n`;
      suggestions = ['Revenue summary', 'Outstanding balance', 'Recent activity'];
    }
    
    return {
      text: `🔵 Fallback Service\n\n${response}`,
      suggestions,
      confidence: 0.9,
      dataSources: ['System Data'],
      isFallback: true
    };
  }

  /**
   * Handle revenue queries
   */
  private handleRevenueQuery(systemData: SystemData): FallbackResponse {
    const revenue = systemData.summary.totalRevenue;
    const collected = systemData.summary.totalCollected;
    const outstanding = systemData.summary.outstandingBalance;
    const collectionRate = revenue > 0 ? (collected / revenue) * 100 : 0;
    
    // Format as table for better display
    const revenueData = [
      { metric: 'Total Revenue', value: `$${revenue.toFixed(2)}`, rate: '100%' },
      { metric: 'Total Collected', value: `$${collected.toFixed(2)}`, rate: `${collectionRate.toFixed(1)}%` },
      { metric: 'Outstanding Balance', value: `$${outstanding.toFixed(2)}`, rate: `${(100 - collectionRate).toFixed(1)}%` }
    ];
    
    let response = `💰 **Revenue Summary:**\n\n`;
    response += this.formatter.formatAsHtmlTable(revenueData, ['Metric', 'Value', 'Rate'], 'Revenue Summary');
    response += `\n`;
    
    if (collectionRate < 70) {
      response += `⚠️ **Alert:** Collection rate is below 70%. Consider following up on outstanding payments.\n`;
    }
    
    return {
      text: `🔵 Fallback Service\n\n${response}`,
      suggestions: ['Outstanding balance', 'Collection rate', 'Recent payments'],
      confidence: 0.95,
      dataSources: ['System Data'],
      isFallback: true
    };
  }

  /**
   * Handle outstanding balance queries
   */
  private handleOutstandingQuery(systemData: SystemData): FallbackResponse {
    const outstanding = systemData.summary.outstandingBalance;
    const revenue = systemData.summary.totalRevenue;
    const percentage = revenue > 0 ? (outstanding / revenue) * 100 : 0;
    
    let response = `⚠️ **Outstanding Balance:** $${outstanding.toFixed(2)}\n\n`;
    response += `This represents ${percentage.toFixed(1)}% of total revenue.\n\n`;
    
    if (percentage > 30) {
      response += `🚨 **High Alert:** Outstanding balance is above 30% of revenue. Immediate attention needed.\n`;
    } else if (percentage > 20) {
      response += `⚠️ **Warning:** Outstanding balance is above 20% of revenue. Consider payment follow-up.\n`;
    } else {
      response += `✅ **Good:** Outstanding balance is within acceptable limits.\n`;
    }
    
    return {
      text: `🔵 Fallback Service\n\n${response}`,
      suggestions: ['Collection rate', 'Recent payments', 'Payment follow-up'],
      confidence: 0.9,
      dataSources: ['System Data'],
      isFallback: true
    };
  }

  /**
   * Handle collection rate queries
   */
  private handleCollectionRateQuery(systemData: SystemData): FallbackResponse {
    const revenue = systemData.summary.totalRevenue;
    const collected = systemData.summary.totalCollected;
    const rate = revenue > 0 ? (collected / revenue) * 100 : 0;
    
    let response = `📊 **Collection Rate:** ${rate.toFixed(1)}%\n\n`;
    
    if (rate >= 90) {
      response += `🎉 **Excellent:** Collection rate is outstanding!\n`;
    } else if (rate >= 80) {
      response += `✅ **Good:** Collection rate is above industry average.\n`;
    } else if (rate >= 70) {
      response += `⚠️ **Fair:** Collection rate needs improvement.\n`;
    } else {
      response += `🚨 **Poor:** Collection rate is below acceptable levels. Immediate action required.\n`;
    }
    
    response += `\n**Recommendations:**\n`;
    if (rate < 80) {
      response += `• Implement automated payment reminders\n`;
      response += `• Review payment terms with customers\n`;
      response += `• Follow up on overdue accounts\n`;
    }
    
    return {
      text: `🔵 Fallback Service\n\n${response}`,
      suggestions: ['Outstanding balance', 'Payment follow-up', 'Revenue summary'],
      confidence: 0.9,
      dataSources: ['System Data'],
      isFallback: true
    };
  }

  /**
   * Handle recent activity queries
   */
  private handleRecentActivityQuery(input: string, systemData: SystemData): FallbackResponse {
    let response = '';
    let suggestions: string[] = [];
    
    if (input.includes('bill')) {
      response = `📄 **Recent Bills:**\n\n`;
      systemData.bills.slice(0, 10).forEach(bill => {
        const date = new Date(bill.createdAt || bill.date).toLocaleDateString();
        response += `• #${bill.billNumber || bill.id}: $${(bill.totalAmount || 0).toFixed(2)} - ${date} (${bill.status || 'Unknown'})\n`;
      });
      suggestions = ['Pending bills', 'Bill status', 'Revenue trends'];
    }
    else if (input.includes('payment')) {
      response = `💰 **Recent Payments:**\n\n`;
      systemData.payments.slice(0, 10).forEach(payment => {
        const date = new Date(payment.paymentDate || payment.createdAt).toLocaleDateString();
        response += `• #${payment.paymentNumber || payment.id}: $${(payment.amount || 0).toFixed(2)} - ${date} (${payment.status || 'Unknown'})\n`;
      });
      suggestions = ['Collection rate', 'Payment trends', 'Outstanding balance'];
    }
    else {
      response = `📈 **Recent Activity Summary:**\n\n`;
      response += `• **Recent Bills:** ${systemData.bills.length} in system\n`;
      response += `• **Recent Payments:** ${systemData.payments.length} in system\n`;
      response += `• **Recent Customers:** ${systemData.customers.length} in system\n`;
      response += `• **Recent Vendors:** ${systemData.vendors.length} in system\n`;
      suggestions = ['System overview', 'Revenue summary', 'Status breakdown'];
    }
    
    return {
      text: `🔵 Fallback Service\n\n${response}`,
      suggestions,
      confidence: 0.85,
      dataSources: ['System Data'],
      isFallback: true
    };
  }

  /**
   * Handle status queries
   */
  private handleStatusQuery(input: string, systemData: SystemData): FallbackResponse {
    let response = '';
    let suggestions: string[] = [];
    
    if (input.includes('bill')) {
      const statusCounts: any = {};
      systemData.bills.forEach(bill => {
        const status = bill.status || 'UNKNOWN';
        statusCounts[status] = (statusCounts[status] || 0) + 1;
      });
      
      response = `📊 **Bill Status Breakdown:**\n\n`;
      Object.entries(statusCounts).forEach(([status, count]) => {
        response += `• ${status}: ${count} bills\n`;
      });
      suggestions = ['Pending bills', 'Overdue bills', 'Bill details'];
    }
    else if (input.includes('payment')) {
      const statusCounts: any = {};
      systemData.payments.forEach(payment => {
        const status = payment.status || 'UNKNOWN';
        statusCounts[status] = (statusCounts[status] || 0) + 1;
      });
      
      response = `💰 **Payment Status Breakdown:**\n\n`;
      Object.entries(statusCounts).forEach(([status, count]) => {
        response += `• ${status}: ${count} payments\n`;
      });
      suggestions = ['Collection rate', 'Payment trends', 'Outstanding balance'];
    }
    else if (input.includes('vendor')) {
      const activeVendors = systemData.vendors.filter(v => v.isActive || v.status === 'ACTIVE');
      const inactiveVendors = systemData.vendors.filter(v => !v.isActive || v.status === 'INACTIVE');
      
      response = `🏢 **Vendor Status:**\n\n`;
      response += `• **Active:** ${activeVendors.length} vendors\n`;
      response += `• **Inactive:** ${inactiveVendors.length} vendors\n\n`;
      
      if (activeVendors.length > 0) {
        response += `**Active Vendors:**\n`;
        activeVendors.slice(0, 5).forEach(vendor => {
          response += `• ${vendor.name || 'Unknown'}\n`;
        });
      }
      suggestions = ['Vendor performance', 'Vendor details', 'Active vendors'];
    }
    else {
      response = `📊 **System Status Overview:**\n\n`;
      response += `• **Bills:** ${systemData.summary.totalBills} total\n`;
      response += `• **Payments:** ${systemData.summary.totalPayments} total\n`;
      response += `• **Customers:** ${systemData.summary.totalCustomers} total\n`;
      response += `• **Vendors:** ${systemData.summary.totalVendors} total\n`;
      suggestions = ['Detailed breakdown', 'Recent activity', 'System health'];
    }
    
    return {
      text: `🔵 Fallback Service\n\n${response}`,
      suggestions,
      confidence: 0.9,
      dataSources: ['System Data'],
      isFallback: true
    };
  }

  /**
   * Handle help queries
   */
  private handleHelpQuery(): FallbackResponse {
    let response = `🤖 **GenAI Assistant Help:**\n\n`;
    response += `I can help you with:\n\n`;
    response += `📊 **Data Analysis:**\n`;
    response += `• Count bills, payments, customers, vendors\n`;
    response += `• Revenue and financial summaries\n`;
    response += `• Collection rates and outstanding balances\n\n`;
    response += `📈 **Reports & Insights:**\n`;
    response += `• Recent activity summaries\n`;
    response += `• Status breakdowns\n`;
    response += `• Trend analysis\n\n`;
    response += `💡 **Quick Actions:**\n`;
    response += `• "Show pending bills"\n`;
    response += `• "Total outstanding balance"\n`;
    response += `• "Recent payments this month"\n`;
    response += `• "Active vendors list"\n\n`;
    response += `Just ask me anything about your medical billing data!`;
    
    return {
      text: `🔵 Fallback Service\n\n${response}`,
      suggestions: ['Show system overview', 'Revenue summary', 'Recent activity'],
      confidence: 1.0,
      dataSources: ['GenAI Assistant'],
      isFallback: true
    };
  }

  /**
   * Handle pending bills query - show actual pending bills
   */
  private handlePendingBillsQuery(systemData: SystemData): FallbackResponse {
    console.log('🔍 [FALLBACK DEBUG] handlePendingBillsQuery called');
    console.log('🔍 [FALLBACK DEBUG] Total bills available:', systemData.bills?.length || 0);
    
    const pendingBills = systemData.bills.filter(bill => 
      bill.status === 'PENDING' || bill.status === 'pending'
    );
    
    console.log('🔍 [FALLBACK DEBUG] Found pending bills:', pendingBills.length);
    console.log('🔍 [FALLBACK DEBUG] Bill statuses:', systemData.bills.map(b => b.status).slice(0, 10));
    
    let response = '';
    let suggestions: string[] = [];
    
    if (pendingBills.length === 0) {
      response = `📋 **No Pending Bills Found**\n\nAll bills have been processed or are in other statuses.`;
      suggestions = ['Show all bills', 'Show overdue bills', 'Bill status summary'];
    } else {
      response = `📋 **Pending Bills (${pendingBills.length} bills):**\n\n`;
      
      // Show first 10 pending bills in enhanced table format
      const billData = pendingBills.slice(0, 10).map(bill => ({
        'Bill #': bill.billNumber || bill.id,
        'Customer': bill.customerName || 'Unknown',
        'Vendor': bill.vendorName || 'Unknown',
        'Amount': bill.totalAmount || 0,
        'Due Date': bill.dueDate || 'N/A'
      }));
      
      response += this.formatter.formatAsHtmlTable(billData, ['Bill #', 'Customer', 'Vendor', 'Amount', 'Due Date'], 'Pending Bills Details');
      
      if (pendingBills.length > 10) {
        response += `\n*Showing first 10 of ${pendingBills.length} pending bills*`;
      }
      
      // Calculate total pending amount
      const totalPendingAmount = pendingBills.reduce((sum, bill) => sum + (bill.totalAmount || 0), 0);
      response += `\n\n💰 **Total Pending Amount:** $${totalPendingAmount.toFixed(2)}`;
      
      suggestions = ['Show overdue bills', 'Bill details', 'Payment status'];
    }
    
    return {
      text: `🔵 Fallback Service\n\n${response}`,
      suggestions: suggestions,
      confidence: 0.95,
      dataSources: ['System Data'],
      isFallback: true
    };
  }

  /**
   * Handle work queue query - show work queue items from real system data
   */
  private handleWorkQueueQuery(systemData: SystemData): FallbackResponse {
    console.log('🔍 [FALLBACK DEBUG] handleWorkQueueQuery called');
    
    // Get real work queue items from system data (pending and overdue bills)
    // Match the main application's logic: show PENDING and OVERDUE bills
    const pendingBills = systemData.bills.filter(bill => bill.status === 'PENDING');
    const overdueBills = systemData.bills.filter(bill => bill.status === 'OVERDUE');
    
    // Also include bills that are overdue by date but still marked as PENDING
    const today = new Date();
    const overdueByDate = systemData.bills.filter(bill => {
      if (bill.status === 'PENDING') {
        const dueDate = new Date(bill.dueDate);
        return dueDate < today; // Bill is past due date
      }
      return false;
    });
    
    // Combine all work queue bills
    const allWorkQueueBills = [...pendingBills, ...overdueBills, ...overdueByDate];
    
    // Remove duplicates (in case a bill is both in pending and overdue by date)
    const uniqueBills = allWorkQueueBills.filter((bill, index, self) => 
      index === self.findIndex(b => b.id === bill.id)
    );
    
    console.log('🔍 [FALLBACK DEBUG] Found work queue bills:', {
      pending: pendingBills.length,
      overdue: overdueBills.length,
      overdueByDate: overdueByDate.length,
      total: uniqueBills.length
    });
    
    // Create work queue items from real bill data
    const workQueueItems = uniqueBills.map((bill, index) => {
      // Determine if bill is overdue by date
      const dueDate = new Date(bill.dueDate);
      const isOverdueByDate = dueDate < today;
      
      // Determine priority based on bill status, amount, and due date
      let priority = 'Medium';
      if (bill.status === 'OVERDUE' || isOverdueByDate) {
        priority = 'High';
      } else if (bill.totalAmount > 5000) {
        priority = 'High';
      } else if (bill.totalAmount < 1000) {
        priority = 'Low';
      }
      
      // Determine work type based on bill status and due date
      let workType = 'Bill Review';
      if (bill.status === 'OVERDUE' || isOverdueByDate) {
        workType = 'Payment Follow-up';
      } else if (bill.totalAmount > 5000) {
        workType = 'High Value Review';
      }
      
      // Calculate days until due or overdue
      const daysDiff = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      
      return {
        id: `WQ-${String(index + 1).padStart(3, '0')}`,
        type: workType,
        priority: priority,
        assignee: 'System Auto-Assign',
        status: (bill.status === 'OVERDUE' || isOverdueByDate) ? 'Overdue' : 'Pending',
        dueDate: dueDate.toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'short', 
          day: 'numeric' 
        }),
        billId: bill.billNumber,
        amount: bill.totalAmount,
        customer: bill.customerName,
        daysUntilDue: daysDiff
      };
    });
    
    let response = '';
    let suggestions: string[] = [];
    
    response = `📋 **Work Queue (${workQueueItems.length} items):**\n\n`;
    
    // Show work queue items in table format with real bill data (limit to first 20 for display)
    const displayItems = workQueueItems.slice(0, 20);
    const queueData = displayItems.map(item => ({
      'ID': item.id,
      'Bill #': item.billId,
      'Customer': item.customer,
      'Type': item.type,
      'Priority': item.priority,
      'Amount': `$${item.amount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`,
      'Status': item.status,
      'Due Date': item.dueDate,
      'Days': item.daysUntilDue > 0 ? `${item.daysUntilDue}d` : `${Math.abs(item.daysUntilDue)}d overdue`
    }));
    
    response += this.formatter.formatAsHtmlTable(queueData, ['ID', 'Bill #', 'Customer', 'Type', 'Priority', 'Amount', 'Status', 'Due Date', 'Days'], 'Work Queue Items');
    
    // Add note if there are more items
    if (workQueueItems.length > 20) {
      response += `\n*Showing first 20 of ${workQueueItems.length} work queue items*\n`;
    }
    
    // Add summary statistics based on real data
    // Count based on original bill statuses, not work queue statuses
    const pendingCount = uniqueBills.filter(bill => bill.status === 'PENDING').length;
    const overdueCount = uniqueBills.filter(bill => bill.status === 'OVERDUE').length;
    const overdueByDateCount = uniqueBills.filter(bill => {
      if (bill.status === 'PENDING') {
        const dueDate = new Date(bill.dueDate);
        return dueDate < new Date();
      }
      return false;
    }).length;
    const highPriorityCount = workQueueItems.filter(item => item.priority === 'High').length;
    const totalAmount = workQueueItems.reduce((sum, item) => sum + item.amount, 0);
    
    response += `\n📊 **Queue Summary:**\n`;
    response += `• **Pending Bills:** ${pendingCount}\n`;
    response += `• **Overdue Bills:** ${overdueCount}\n`;
    response += `• **Overdue by Date:** ${overdueByDateCount}\n`;
    response += `• **High Priority:** ${highPriorityCount}\n`;
    response += `• **Total Amount:** $${totalAmount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}\n`;
    
    suggestions = [
      'Show pending bills', 
      'Show overdue bills', 
      'Show high priority items', 
      'Show bills by customer',
      'Show work queue by priority',
      'Show work queue by amount',
      'Show work queue summary'
    ];
    
    return {
      text: `🔵 Fallback Service\n\n${response}`,
      suggestions: suggestions,
      confidence: 0.95,
      dataSources: ['System Data'],
      isFallback: true
    };
  }

  /**
   * Handle oldest pending bills query
   */
  private handleOldestPendingBillsQuery(systemData: SystemData): FallbackResponse {
    console.log('🔍 [FALLBACK DEBUG] handleOldestPendingBillsQuery called');
    
    const pendingBills = systemData.bills.filter(bill => 
      bill.status === 'PENDING' || bill.status === 'pending'
    );
    
    if (pendingBills.length === 0) {
      return {
        text: `🔵 Fallback Service\n\n📋 **No Pending Bills Found**\n\nAll bills have been processed or are in other statuses.`,
        suggestions: ['Show all bills', 'Show overdue bills', 'Bill status summary'],
        confidence: 0.95,
        dataSources: ['System Data'],
        isFallback: true
      };
    }
    
    // Sort by bill date (oldest first) and get top 5
    const oldestBills = pendingBills
      .sort((a, b) => new Date(a.billDate).getTime() - new Date(b.billDate).getTime())
      .slice(0, 5);
    
    const oldestBillsList = oldestBills.map(bill => {
      const billDate = new Date(bill.billDate);
      const today = new Date();
      const daysOld = Math.floor((today.getTime() - billDate.getTime()) / (1000 * 60 * 60 * 24));
      return `• ${bill.billNumber} - $${bill.totalAmount.toLocaleString('en-US', {minimumFractionDigits: 2})} (${daysOld} days old)`;
    }).join('\n');
    
    const response = `📅 **Oldest Pending Bills**\n\n${oldestBillsList}\n\n*Based on real system data (${pendingBills.length} pending bills)*`;
    
    return {
      text: `🔵 Fallback Service\n\n${response}`,
      suggestions: ['Show highest amount bills', 'Show bills by vendor', 'Show bills by customer'],
      confidence: 0.95,
      dataSources: ['System Data'],
      isFallback: true
    };
  }

  /**
   * Handle highest amount bills query
   */
  private handleHighestAmountBillsQuery(systemData: SystemData): FallbackResponse {
    console.log('🔍 [FALLBACK DEBUG] handleHighestAmountBillsQuery called');
    
    const pendingBills = systemData.bills.filter(bill => 
      bill.status === 'PENDING' || bill.status === 'pending'
    );
    
    if (pendingBills.length === 0) {
      return {
        text: `🔵 Fallback Service\n\n📋 **No Pending Bills Found**\n\nAll bills have been processed or are in other statuses.`,
        suggestions: ['Show all bills', 'Show overdue bills', 'Bill status summary'],
        confidence: 0.95,
        dataSources: ['System Data'],
        isFallback: true
      };
    }
    
    // Sort by total amount (highest first) and get top 5
    const highestBills = pendingBills
      .sort((a, b) => (b.totalAmount || 0) - (a.totalAmount || 0))
      .slice(0, 5);
    
    const highestBillsList = highestBills.map(bill => 
      `• ${bill.billNumber} - $${bill.totalAmount.toLocaleString('en-US', {minimumFractionDigits: 2})} - ${bill.customerName}`
    ).join('\n');
    
    const response = `💰 **Highest Amount Pending Bills**\n\n${highestBillsList}\n\n*Based on real system data (${pendingBills.length} pending bills)*`;
    
    return {
      text: `🔵 Fallback Service\n\n${response}`,
      suggestions: ['Show oldest pending bills', 'Show bills by vendor', 'Show bills by customer'],
      confidence: 0.95,
      dataSources: ['System Data'],
      isFallback: true
    };
  }

  /**
   * Handle bills by vendor query
   */
  private handleBillsByVendorQuery(systemData: SystemData): FallbackResponse {
    console.log('🔍 [FALLBACK DEBUG] handleBillsByVendorQuery called');
    
    const pendingBills = systemData.bills.filter(bill => 
      bill.status === 'PENDING' || bill.status === 'pending'
    );
    
    if (pendingBills.length === 0) {
      return {
        text: `🔵 Fallback Service\n\n📋 **No Pending Bills Found**\n\nAll bills have been processed or are in other statuses.`,
        suggestions: ['Show all bills', 'Show overdue bills', 'Bill status summary'],
        confidence: 0.95,
        dataSources: ['System Data'],
        isFallback: true
      };
    }
    
    // Group by vendor
    const vendorBreakdown = pendingBills.reduce((acc: any, bill: any) => {
      const vendor = bill.vendorName || 'Unknown Vendor';
      if (!acc[vendor]) {
        acc[vendor] = { count: 0, total: 0 };
      }
      acc[vendor].count++;
      acc[vendor].total += bill.totalAmount || 0;
      return acc;
    }, {});
    
    const vendorData = Object.entries(vendorBreakdown)
      .sort(([,a]: any, [,b]: any) => b.total - a.total)
      .slice(0, 5)
      .map(([vendor, data]: any) => ({
        'Vendor': vendor,
        'Bills': data.count,
        'Total Amount': data.total
      }));
    
    const response = this.formatter.formatAsHtmlTable(vendorData, ['Vendor', 'Bills', 'Total Amount'], 'Pending Bills by Vendor') + `\n\n*Based on real system data (${pendingBills.length} pending bills)*`;
    
    return {
      text: `🔵 Fallback Service\n\n${response}`,
      suggestions: ['Show bills by customer', 'Show oldest pending bills', 'Show highest amount bills'],
      confidence: 0.95,
      dataSources: ['System Data'],
      isFallback: true
    };
  }

  /**
   * Handle bills by customer query
   */
  private handleBillsByCustomerQuery(systemData: SystemData): FallbackResponse {
    console.log('🔍 [FALLBACK DEBUG] handleBillsByCustomerQuery called');
    
    const pendingBills = systemData.bills.filter(bill => 
      bill.status === 'PENDING' || bill.status === 'pending'
    );
    
    if (pendingBills.length === 0) {
      return {
        text: `🔵 Fallback Service\n\n📋 **No Pending Bills Found**\n\nAll bills have been processed or are in other statuses.`,
        suggestions: ['Show all bills', 'Show overdue bills', 'Bill status summary'],
        confidence: 0.95,
        dataSources: ['System Data'],
        isFallback: true
      };
    }
    
    // Group by customer
    const customerBreakdown = pendingBills.reduce((acc: any, bill: any) => {
      const customer = bill.customerName || 'Unknown Customer';
      if (!acc[customer]) {
        acc[customer] = { count: 0, total: 0 };
      }
      acc[customer].count++;
      acc[customer].total += bill.totalAmount || 0;
      return acc;
    }, {});
    
    const customerData = Object.entries(customerBreakdown)
      .sort(([,a]: any, [,b]: any) => b.total - a.total)
      .slice(0, 5)
      .map(([customer, data]: any) => ({
        'Customer': customer,
        'Bills': data.count,
        'Total Amount': data.total
      }));
    
    const response = this.formatter.formatAsHtmlTable(customerData, ['Customer', 'Bills', 'Total Amount'], 'Pending Bills by Customer') + `\n\n*Based on real system data (${pendingBills.length} pending bills)*`;
    
    return {
      text: `🔵 Fallback Service\n\n${response}`,
      suggestions: ['Show bills by vendor', 'Show oldest pending bills', 'Show highest amount bills'],
      confidence: 0.95,
      dataSources: ['System Data'],
      isFallback: true
    };
  }

  /**
   * Handle bills due this week query
   */
  private handleBillsDueThisWeekQuery(systemData: SystemData): FallbackResponse {
    console.log('🔍 [FALLBACK DEBUG] handleBillsDueThisWeekQuery called');
    
    const pendingBills = systemData.bills.filter(bill => 
      bill.status === 'PENDING' || bill.status === 'pending'
    );
    
    if (pendingBills.length === 0) {
      return {
        text: `🔵 Fallback Service\n\n📋 **No Pending Bills Found**\n\nAll bills have been processed or are in other statuses.`,
        suggestions: ['Show all bills', 'Show overdue bills', 'Bill status summary'],
        confidence: 0.95,
        dataSources: ['System Data'],
        isFallback: true
      };
    }
    
    // Get current week range
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    const endOfWeek = new Date(today);
    endOfWeek.setDate(today.getDate() + (6 - today.getDay()));
    
    // Filter bills due this week
    const billsDueThisWeek = pendingBills.filter(bill => {
      const dueDate = new Date(bill.dueDate);
      return dueDate >= startOfWeek && dueDate <= endOfWeek;
    });
    
    if (billsDueThisWeek.length === 0) {
      return {
        text: `🔵 Fallback Service\n\n📅 **No Bills Due This Week**\n\nNo pending bills are due this week.`,
        suggestions: ['Show all pending bills', 'Show overdue bills', 'Show oldest pending bills'],
        confidence: 0.95,
        dataSources: ['System Data'],
        isFallback: true
      };
    }
    
    const billsData = billsDueThisWeek
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
      .map(bill => {
        const dueDate = new Date(bill.dueDate);
        const daysUntilDue = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return {
          'Bill #': bill.billNumber,
          'Amount': bill.totalAmount,
          'Days Until Due': daysUntilDue,
          'Customer': bill.customerName
        };
      });
    
    const response = this.formatter.formatAsHtmlTable(billsData, ['Bill #', 'Amount', 'Days Until Due', 'Customer'], 'Bills Due This Week') + `\n\n*Based on real system data (${billsDueThisWeek.length} bills due this week)*`;
    
    return {
      text: `🔵 Fallback Service\n\n${response}`,
      suggestions: ['Show oldest pending bills', 'Show highest amount bills', 'Show bills by vendor'],
      confidence: 0.95,
      dataSources: ['System Data'],
      isFallback: true
    };
  }

  /**
   * Handle payment analytics queries with HTML table
   */
  private handlePaymentAnalyticsQuery(systemData: SystemData): FallbackResponse {
    const payments = systemData.payments || [];
    const totalPayments = payments.length;
    const totalAmount = payments.reduce((sum, payment) => sum + (payment.amount || 0), 0);
    const successfulPayments = payments.filter(p => p.status === 'SUCCESS').length;
    const pendingPayments = payments.filter(p => p.status === 'PENDING').length;
    const failedPayments = payments.filter(p => p.status === 'FAILED').length;
    const collectionRate = totalPayments > 0 ? (successfulPayments / totalPayments) * 100 : 0;
    const averagePayment = totalPayments > 0 ? totalAmount / totalPayments : 0;

    // Create data for HTML table
    const tableData = [
      {
        'Metric': 'Total Payments',
        'Value': totalPayments.toLocaleString(),
        'Amount': `$${totalAmount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`
      },
      {
        'Metric': 'Successful Payments',
        'Value': successfulPayments.toLocaleString(),
        'Amount': `$${(successfulPayments * averagePayment).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`
      },
      {
        'Metric': 'Pending Payments',
        'Value': pendingPayments.toLocaleString(),
        'Amount': `$${(pendingPayments * averagePayment).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`
      },
      {
        'Metric': 'Failed Payments',
        'Value': failedPayments.toLocaleString(),
        'Amount': `$${(failedPayments * averagePayment).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`
      },
      {
        'Metric': 'Collection Rate',
        'Value': `${collectionRate.toFixed(1)}%`,
        'Amount': 'N/A'
      },
      {
        'Metric': 'Average Payment',
        'Value': 'N/A',
        'Amount': `$${averagePayment.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`
      }
    ];

    const htmlTable = this.formatter.formatAsHtmlTable(tableData, ['Metric', 'Value', 'Amount'], 'Payment Analytics Summary');

    return {
      text: htmlTable,
      confidence: 0.95,
      dataSources: ['System Data'],
      isFallback: true
    };
  }

  /**
   * Handle work queue by priority query
   */
  private handleWorkQueueByPriorityQuery(systemData: SystemData): FallbackResponse {
    console.log('🔍 [FALLBACK DEBUG] handleWorkQueueByPriorityQuery called');
    
    // Get real work queue items from system data (match main app logic)
    const pendingBills = systemData.bills.filter(bill => bill.status === 'PENDING');
    const overdueBills = systemData.bills.filter(bill => bill.status === 'OVERDUE');
    
    // Also include bills that are overdue by date but still marked as PENDING
    const today = new Date();
    const overdueByDate = systemData.bills.filter(bill => {
      if (bill.status === 'PENDING') {
        const dueDate = new Date(bill.dueDate);
        return dueDate < today; // Bill is past due date
      }
      return false;
    });
    
    // Combine all work queue bills and remove duplicates
    const allWorkQueueBills = [...pendingBills, ...overdueBills, ...overdueByDate];
    const uniqueBills = allWorkQueueBills.filter((bill, index, self) => 
      index === self.findIndex(b => b.id === bill.id)
    );
    
    // Group by priority (consider overdue by date)
    const highPriority = uniqueBills.filter(bill => {
      const dueDate = new Date(bill.dueDate);
      const isOverdueByDate = dueDate < today;
      return bill.status === 'OVERDUE' || isOverdueByDate || bill.totalAmount > 5000;
    });
    const mediumPriority = uniqueBills.filter(bill => {
      const dueDate = new Date(bill.dueDate);
      const isOverdueByDate = dueDate < today;
      return bill.status === 'PENDING' && !isOverdueByDate && bill.totalAmount >= 1000 && bill.totalAmount <= 5000;
    });
    const lowPriority = uniqueBills.filter(bill => {
      const dueDate = new Date(bill.dueDate);
      const isOverdueByDate = dueDate < today;
      return bill.status === 'PENDING' && !isOverdueByDate && bill.totalAmount < 1000;
    });
    
    let response = '📋 **Work Queue by Priority:**\n\n';
    
    // High Priority
    if (highPriority.length > 0) {
      response += `🔴 **HIGH PRIORITY (${highPriority.length} items):**\n`;
      const highPriorityData = highPriority.slice(0, 5).map((bill, index) => ({
        'Bill #': bill.billNumber,
        'Customer': bill.customerName,
        'Amount': `$${bill.totalAmount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`,
        'Status': bill.status,
        'Due Date': new Date(bill.dueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
      }));
      response += this.formatter.formatAsHtmlTable(highPriorityData, ['Bill #', 'Customer', 'Amount', 'Status', 'Due Date'], 'High Priority Items');
      response += '\n';
    }
    
    // Medium Priority
    if (mediumPriority.length > 0) {
      response += `🟡 **MEDIUM PRIORITY (${mediumPriority.length} items):**\n`;
      const mediumPriorityData = mediumPriority.slice(0, 5).map((bill, index) => ({
        'Bill #': bill.billNumber,
        'Customer': bill.customerName,
        'Amount': `$${bill.totalAmount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`,
        'Status': bill.status,
        'Due Date': new Date(bill.dueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
      }));
      response += this.formatter.formatAsHtmlTable(mediumPriorityData, ['Bill #', 'Customer', 'Amount', 'Status', 'Due Date'], 'Medium Priority Items');
      response += '\n';
    }
    
    // Low Priority
    if (lowPriority.length > 0) {
      response += `🟢 **LOW PRIORITY (${lowPriority.length} items):**\n`;
      const lowPriorityData = lowPriority.slice(0, 5).map((bill, index) => ({
        'Bill #': bill.billNumber,
        'Customer': bill.customerName,
        'Amount': `$${bill.totalAmount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`,
        'Status': bill.status,
        'Due Date': new Date(bill.dueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
      }));
      response += this.formatter.formatAsHtmlTable(lowPriorityData, ['Bill #', 'Customer', 'Amount', 'Status', 'Due Date'], 'Low Priority Items');
    }
    
    return {
      text: `🔵 Fallback Service\n\n${response}`,
      suggestions: ['Show work queue', 'Show high priority items', 'Show overdue bills'],
      confidence: 0.95,
      dataSources: ['System Data'],
      isFallback: true
    };
  }

  /**
   * Handle work queue by amount query
   */
  private handleWorkQueueByAmountQuery(systemData: SystemData): FallbackResponse {
    console.log('🔍 [FALLBACK DEBUG] handleWorkQueueByAmountQuery called');
    
    // Get real work queue items from system data (match main app logic)
    const pendingBills = systemData.bills.filter(bill => bill.status === 'PENDING');
    const overdueBills = systemData.bills.filter(bill => bill.status === 'OVERDUE');
    
    // Also include bills that are overdue by date but still marked as PENDING
    const today = new Date();
    const overdueByDate = systemData.bills.filter(bill => {
      if (bill.status === 'PENDING') {
        const dueDate = new Date(bill.dueDate);
        return dueDate < today; // Bill is past due date
      }
      return false;
    });
    
    // Combine all work queue bills and remove duplicates
    const allWorkQueueBills = [...pendingBills, ...overdueBills, ...overdueByDate];
    const uniqueBills = allWorkQueueBills.filter((bill, index, self) => 
      index === self.findIndex(b => b.id === bill.id)
    );
    
    // Sort by amount (highest first)
    const sortedBills = uniqueBills.sort((a, b) => b.totalAmount - a.totalAmount);
    
    let response = `📋 **Work Queue by Amount (${sortedBills.length} items):**\n\n`;
    
    // Show top 10 highest amount bills
    const topBills = sortedBills.slice(0, 10);
    const billData = topBills.map(bill => ({
      'Bill #': bill.billNumber,
      'Customer': bill.customerName,
      'Amount': `$${bill.totalAmount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`,
      'Status': bill.status,
      'Due Date': new Date(bill.dueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
    }));
    
    response += this.formatter.formatAsHtmlTable(billData, ['Bill #', 'Customer', 'Amount', 'Status', 'Due Date'], 'Highest Amount Bills');
    
    // Add summary
    const totalAmount = sortedBills.reduce((sum, bill) => sum + bill.totalAmount, 0);
    const averageAmount = totalAmount / sortedBills.length;
    
    response += `\n📊 **Amount Summary:**\n`;
    response += `• **Total Amount:** $${totalAmount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}\n`;
    response += `• **Average Amount:** $${averageAmount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}\n`;
    response += `• **Highest Amount:** $${sortedBills[0]?.totalAmount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}) || '0.00'}\n`;
    
    return {
      text: `🔵 Fallback Service\n\n${response}`,
      suggestions: ['Show work queue', 'Show pending bills', 'Show overdue bills'],
      confidence: 0.95,
      dataSources: ['System Data'],
      isFallback: true
    };
  }

  /**
   * Handle work queue summary query
   */
  private handleWorkQueueSummaryQuery(systemData: SystemData): FallbackResponse {
    console.log('🔍 [FALLBACK DEBUG] handleWorkQueueSummaryQuery called');
    
    // Get real work queue items from system data (match main app logic)
    const pendingBills = systemData.bills.filter(bill => bill.status === 'PENDING');
    const overdueBills = systemData.bills.filter(bill => bill.status === 'OVERDUE');
    
    // Also include bills that are overdue by date but still marked as PENDING
    const today = new Date();
    const overdueByDate = systemData.bills.filter(bill => {
      if (bill.status === 'PENDING') {
        const dueDate = new Date(bill.dueDate);
        return dueDate < today; // Bill is past due date
      }
      return false;
    });
    
    // Combine all work queue bills and remove duplicates
    const allWorkQueueBills = [...pendingBills, ...overdueBills, ...overdueByDate];
    const uniqueBills = allWorkQueueBills.filter((bill, index, self) => 
      index === self.findIndex(b => b.id === bill.id)
    );
    
    // Calculate summary statistics
    const totalBills = uniqueBills.length;
    const totalAmount = uniqueBills.reduce((sum, bill) => sum + bill.totalAmount, 0);
    const averageAmount = totalBills > 0 ? totalAmount / totalBills : 0;
    
    // Priority breakdown (consider overdue by date)
    const highPriority = uniqueBills.filter(bill => {
      const dueDate = new Date(bill.dueDate);
      const isOverdueByDate = dueDate < today;
      return bill.status === 'OVERDUE' || isOverdueByDate || bill.totalAmount > 5000;
    }).length;
    const mediumPriority = uniqueBills.filter(bill => {
      const dueDate = new Date(bill.dueDate);
      const isOverdueByDate = dueDate < today;
      return bill.status === 'PENDING' && !isOverdueByDate && bill.totalAmount >= 1000 && bill.totalAmount <= 5000;
    }).length;
    const lowPriority = uniqueBills.filter(bill => {
      const dueDate = new Date(bill.dueDate);
      const isOverdueByDate = dueDate < today;
      return bill.status === 'PENDING' && !isOverdueByDate && bill.totalAmount < 1000;
    }).length;
    
    // Status breakdown (consider overdue by date)
    const pendingCount = uniqueBills.filter(bill => {
      const dueDate = new Date(bill.dueDate);
      const isOverdueByDate = dueDate < today;
      return bill.status === 'PENDING' && !isOverdueByDate;
    }).length;
    const overdueCount = uniqueBills.filter(bill => {
      const dueDate = new Date(bill.dueDate);
      const isOverdueByDate = dueDate < today;
      return bill.status === 'OVERDUE' || isOverdueByDate;
    }).length;
    
    // Customer breakdown
    const customerCount = new Set(uniqueBills.map(bill => bill.customerId)).size;
    
    let response = `📊 **Work Queue Summary:**\n\n`;
    
    // Create summary data for table
    const summaryData = [
      { 'Metric': 'Total Items', 'Value': totalBills.toLocaleString(), 'Details': 'Pending + Overdue bills' },
      { 'Metric': 'Total Amount', 'Value': `$${totalAmount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`, 'Details': 'Combined bill amounts' },
      { 'Metric': 'Average Amount', 'Value': `$${averageAmount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`, 'Details': 'Per bill average' },
      { 'Metric': 'Pending Bills', 'Value': pendingCount.toLocaleString(), 'Details': 'Bills awaiting payment' },
      { 'Metric': 'Overdue Bills', 'Value': overdueCount.toLocaleString(), 'Details': 'Past due bills' },
      { 'Metric': 'High Priority', 'Value': highPriority.toLocaleString(), 'Details': 'Overdue or high value' },
      { 'Metric': 'Medium Priority', 'Value': mediumPriority.toLocaleString(), 'Details': '$1K - $5K bills' },
      { 'Metric': 'Low Priority', 'Value': lowPriority.toLocaleString(), 'Details': 'Under $1K bills' },
      { 'Metric': 'Customers', 'Value': customerCount.toLocaleString(), 'Details': 'Unique customers' }
    ];
    
    response += this.formatter.formatAsHtmlTable(summaryData, ['Metric', 'Value', 'Details'], 'Work Queue Summary');
    
    return {
      text: `🔵 Fallback Service\n\n${response}`,
      suggestions: ['Show work queue', 'Show work queue by priority', 'Show work queue by amount'],
      confidence: 0.95,
      dataSources: ['System Data'],
      isFallback: true
    };
  }

  /**
   * Handle greeting queries
   */
  private handleGreetingQuery(): FallbackResponse {
    const greetings = [
      'Hello! I\'m your GenAI assistant. How can I help you with your medical billing data today?',
      'Hi there! I\'m here to help you analyze your billing information. What would you like to know?',
      'Good to see you! I can help you with bills, payments, customers, and vendors. What\'s on your mind?',
      'Welcome! I\'m your AI assistant for medical billing. How can I assist you today?'
    ];
    
    const randomGreeting = greetings[Math.floor(Math.random() * greetings.length)];
    
    return {
      text: randomGreeting,
      suggestions: ['Show system overview', 'Revenue summary', 'Recent activity'],
      confidence: 1.0,
      dataSources: ['GenAI Assistant'],
      isFallback: true
    };
  }
}
