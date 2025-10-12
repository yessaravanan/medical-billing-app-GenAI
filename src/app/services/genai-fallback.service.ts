import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { SystemData } from './gemini.service';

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

  constructor() {}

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
    
    // Count queries
    if (this.matchesPattern(input, ['how many', 'count', 'total number', 'number of'])) {
      return this.handleCountQuery(input, systemData);
    }
    
    // Revenue and financial queries
    if (this.matchesPattern(input, ['revenue', 'total revenue', 'income', 'earnings'])) {
      return this.handleRevenueQuery(systemData);
    }
    
    // Outstanding balance queries
    if (this.matchesPattern(input, ['outstanding', 'balance', 'unpaid', 'pending payment'])) {
      return this.handleOutstandingQuery(systemData);
    }
    
    // Collection rate queries
    if (this.matchesPattern(input, ['collection rate', 'collection', 'payment rate', 'collected'])) {
      return this.handleCollectionRateQuery(systemData);
    }
    
    // Recent activity queries
    if (this.matchesPattern(input, ['recent', 'latest', 'new', 'last'])) {
      return this.handleRecentActivityQuery(input, systemData);
    }
    
    // Status queries
    if (this.matchesPattern(input, ['status', 'active', 'inactive', 'pending', 'overdue'])) {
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
      response = `📊 **Bill Count:** ${systemData.summary.totalBills} bills\n\n`;
      response += `**Recent Bills:**\n`;
      systemData.bills.slice(0, 5).forEach(bill => {
        response += `• Bill #${bill.billNumber || bill.id}: $${(bill.totalAmount || 0).toFixed(2)} (${bill.status || 'Unknown'})\n`;
      });
      suggestions = ['Show pending bills', 'Total revenue', 'Recent payments'];
    }
    else if (input.includes('payment')) {
      response = `💰 **Payment Count:** ${systemData.summary.totalPayments} payments\n\n`;
      response += `**Recent Payments:**\n`;
      systemData.payments.slice(0, 5).forEach(payment => {
        response += `• Payment #${payment.paymentNumber || payment.id}: $${(payment.amount || 0).toFixed(2)} (${payment.status || 'Unknown'})\n`;
      });
      suggestions = ['Total collected', 'Collection rate', 'Recent bills'];
    }
    else if (input.includes('customer')) {
      response = `👥 **Customer Count:** ${systemData.summary.totalCustomers} customers\n\n`;
      response += `**Recent Customers:**\n`;
      systemData.customers.slice(0, 5).forEach(customer => {
        response += `• ${customer.firstName || ''} ${customer.lastName || ''} (${customer.email || 'No email'})\n`;
      });
      suggestions = ['Active customers', 'Customer details', 'Recent activity'];
    }
    else if (input.includes('vendor')) {
      response = `🏢 **Vendor Count:** ${systemData.summary.totalVendors} vendors\n\n`;
      response += `**Recent Vendors:**\n`;
      systemData.vendors.slice(0, 5).forEach(vendor => {
        response += `• ${vendor.name || 'Unknown'} (${vendor.status || 'Unknown'})\n`;
      });
      suggestions = ['Active vendors', 'Vendor performance', 'Vendor details'];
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
      text: response,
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
    
    let response = `💰 **Revenue Summary:**\n\n`;
    response += `• **Total Revenue:** $${revenue.toFixed(2)}\n`;
    response += `• **Total Collected:** $${collected.toFixed(2)}\n`;
    response += `• **Outstanding Balance:** $${outstanding.toFixed(2)}\n`;
    response += `• **Collection Rate:** ${collectionRate.toFixed(1)}%\n\n`;
    
    if (collectionRate < 70) {
      response += `⚠️ **Alert:** Collection rate is below 70%. Consider following up on outstanding payments.\n`;
    }
    
    return {
      text: response,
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
      text: response,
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
      text: response,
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
      text: response,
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
      text: response,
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
      text: response,
      suggestions: ['Show system overview', 'Revenue summary', 'Recent activity'],
      confidence: 1.0,
      dataSources: ['GenAI Assistant'],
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
