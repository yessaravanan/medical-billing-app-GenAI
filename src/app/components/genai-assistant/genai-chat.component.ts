import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { GeminiService } from '../../services/gemini.service';
import { GenaiDataService } from '../../services/genai-data.service';
import { GenaiFallbackService } from '../../services/genai-fallback.service';
import { ChatHistoryService } from '../../services/chat-history.service';

export interface ChatMessage {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
  isLoading?: boolean;
  suggestions?: string[];
  confidence?: number;
  dataSources?: string[];
  feedback?: 'thumbs_up' | 'thumbs_down' | null;
  showReportIssue?: boolean;
}

@Component({
  selector: 'app-genai-chat',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    MatButtonModule,
    MatInputModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatChipsModule,
    MatMenuModule,
    MatDividerModule
  ],
  templateUrl: './genai-chat.component.html',
  styleUrls: ['./genai-chat.component.scss']
})
export class GenaiChatComponent implements OnInit, OnDestroy, AfterViewChecked {
  @ViewChild('messageContainer') messageContainer!: ElementRef;
  @ViewChild('messageInput') messageInput!: ElementRef;

  // Component state
  isOpen = false;
  isMinimized = false;
  currentMessage = '';
  messages: ChatMessage[] = [];
  isLoading = false;
  suggestions: string[] = [];

  // Quick action suggestions (top 6 only)
  quickActions = [
    'Show pending bills',
    'Total outstanding balance', 
    'Recent payments this month',
    'Active vendors list',
    'Exception summary',
    'Overdue bills analysis'
  ];

  // UI state
  showSuggestions = true;
  isRefreshing = false;
  showDebugPanel = false;
  showIssueDialog = false;
  
  // User preferences tracking
  userPreferences: { [key: string]: string[] } = {};
  lastBillsInteraction: string = '';
  issueDescription = '';
  currentReportMessageId = '';
  debugMode = false;
  testMode = false; // Test mode off by default - uses API calls

  // Debug panel data
  performanceMetrics = {
    pageLoadTime: 0,
    apiResponseTime: 0,
    memoryUsage: 0,
    activeConnections: 0
  };

  systemLogs: any[] = [];
  feedbackText = '';
  userRating = 0;

  constructor(
    private geminiService: GeminiService,
    private genaiDataService: GenaiDataService,
    private fallbackService: GenaiFallbackService,
    private chatHistoryService: ChatHistoryService
  ) {
    this.loadChatHistory();
  }

  ngOnInit(): void {
    // Add welcome message
    if (this.messages.length === 0) {
      this.addMessage({
        id: this.generateId(),
        content: 'Hello! I\'m your GenAI assistant. I can help you analyze your medical billing data, answer questions about bills, payments, customers, and vendors. What would you like to know?',
        isUser: false,
        timestamp: new Date()
      });
    }
    
    // Ensure refresh state is properly initialized
    this.isRefreshing = false;
    this.isLoading = false;
    
    // Prevent scroll propagation to background
    this.preventBackgroundScroll();
    
    // Initialize debug panel
    this.initializeDebugPanel();

    // Auto-scroll disabled - manual scrolling only
  }

  ngAfterViewChecked(): void {
    // Disabled auto-scroll to prevent interference with manual scrolling
    // this.scrollToBottom();
  }

  ngOnDestroy(): void {
    this.saveChatHistory();
    
    // Clean up scroll event listeners
    document.removeEventListener('wheel', this.boundHandleScroll);
    document.removeEventListener('touchmove', this.boundHandleTouchMove);
    document.removeEventListener('scroll', this.boundHandleScroll);
    document.removeEventListener('gesturestart', this.boundHandleScroll);
    document.removeEventListener('gesturechange', this.boundHandleScroll);
    document.removeEventListener('gestureend', this.boundHandleScroll);
  }

  // Toggle chat panel
  toggleChat(): void {
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      // Lock body scroll when chat is open
      document.body.style.overflow = 'hidden';
      setTimeout(() => {
        this.messageInput?.nativeElement?.focus();
      }, 100);
    } else {
      // Restore body scroll when chat is closed
      document.body.style.overflow = '';
    }
  }

  // Minimize chat panel
  minimizeChat(): void {
    this.isMinimized = !this.isMinimized;
  }

  // Close chat panel and restore body scroll
  closeChat(): void {
    this.isOpen = false;
    this.isMinimized = false;
    document.body.style.overflow = '';
  }

  // Manual reset for stuck states
  resetRefreshState(): void {
    console.log('Manually resetting refresh state');
    this.isRefreshing = false;
    this.isLoading = false;
  }

  // Toggle test mode
  toggleTestMode(): void {
    this.testMode = !this.testMode;
    console.log('Test mode:', this.testMode ? 'ON' : 'OFF');
    
    if (this.testMode) {
      // Run tests on all quick actions when test mode is enabled
      this.runTestModeTests();
    }
  }

  // Run tests on all quick actions in test mode
  private async runTestModeTests(): Promise<void> {
    console.log('Running test mode tests on all quick actions...');
    
    // Add a test mode header message
    this.addMessage({
      id: this.generateId(),
      content: '🧪 **Test Mode Activated - Running Tests on All Quick Actions**\n\nTesting all 6 quick actions with mock data responses...',
      isUser: false,
      timestamp: new Date()
    });

    // Test each quick action with a delay between them
    for (let i = 0; i < this.quickActions.length; i++) {
      const action = this.quickActions[i];
      
      // Add user message for the test
      this.addMessage({
        id: this.generateId(),
        content: action,
        isUser: true,
        timestamp: new Date()
      });

      // Add mock response for the test
      await this.handleTestModeResponse(action);
      
      // Add delay between tests (except for the last one)
      if (i < this.quickActions.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1500));
      }
    }

    // Add test completion message
    this.addMessage({
      id: this.generateId(),
      content: '✅ **Test Mode Tests Completed**\n\nAll 6 quick actions have been tested with mock data responses. Test mode is now ready for manual testing.',
      isUser: false,
      timestamp: new Date()
    });
  }

  // Determine data source based on query content
  private determineDataSource(query: string): 'standard' | 'variance' {
    const varianceKeywords = [
      'variance', 'variance analysis', 'variance report', 'variance data',
      'price variance', 'cost variance', 'budget variance', 'variance trends',
      'variance summary', 'variance metrics', 'variance insights'
    ];
    
    const queryLower = query.toLowerCase();
    
    if (this.debugMode) {
      console.log('🔍 [DEBUG] determineDataSource called with:', query);
      console.log('🔍 [DEBUG] Checking for variance keywords...');
    }
    
    // Check if query contains variance-related keywords
    for (const keyword of varianceKeywords) {
      if (queryLower.includes(keyword)) {
        if (this.debugMode) {
          console.log('🔍 [DEBUG] Found variance keyword:', keyword, '→ returning variance data source');
        }
        return 'variance';
      }
    }
    
    if (this.debugMode) {
      console.log('🔍 [DEBUG] No variance keywords found → returning standard data source');
    }
    
    // Default to standard data for customer, vendor, billing, payments
    return 'standard';
  }

  // Handle test mode responses with real system data
  private async handleTestModeResponse(userMessage: string): Promise<void> {
    if (this.debugMode) {
      console.log('🔍 [DEBUG] handleTestModeResponse called with:', userMessage);
    }
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    let mockResponse = '';
    
    try {
      if (this.debugMode) {
        console.log('🔍 [DEBUG] Loading system data for test mode...');
      }
      const dataLoadStart = performance.now();
      
      // Get real system data for accurate responses
      const systemData = await new Promise<any>((resolve, reject) => {
        this.genaiDataService.getSystemData().subscribe({
          next: (data) => resolve(data),
          error: (err) => reject(err)
        });
      });
      
      const dataLoadTime = performance.now() - dataLoadStart;
      if (this.debugMode) {
        console.log('🔍 [DEBUG] System data loaded in:', dataLoadTime.toFixed(2), 'ms');
        console.log('🔍 [DEBUG] System data summary:', {
          bills: systemData?.bills?.length || 0,
          payments: systemData?.payments?.length || 0,
          customers: systemData?.customers?.length || 0,
          vendors: systemData?.vendors?.length || 0,
          exceptions: systemData?.exceptions?.length || 0
        });
      }
      
      if (userMessage.toLowerCase().includes('oldest pending bills')) {
        const bills = systemData?.bills || [];
        const pendingBills = bills.filter((bill: any) => bill.status === 'PENDING');
        
        // Sort by bill date (oldest first) and get top 5
        const oldestBills = pendingBills
          .sort((a: any, b: any) => new Date(a.billDate).getTime() - new Date(b.billDate).getTime())
          .slice(0, 5);
        
        const oldestBillsList = oldestBills.map((bill: any) => {
          const billDate = new Date(bill.billDate);
          const today = new Date();
          const daysOld = Math.floor((today.getTime() - billDate.getTime()) / (1000 * 60 * 60 * 24));
          return `• ${bill.billNumber} - $${bill.totalAmount.toLocaleString('en-US', {minimumFractionDigits: 2})} (${daysOld} days old)`;
        }).join('\n');
        
        mockResponse = `📅 **Oldest Pending Bills**\n\n${oldestBillsList}\n\n*Based on real system data (${pendingBills.length} pending bills)*`;
      } else if (userMessage.toLowerCase().includes('pending bills') || userMessage.toLowerCase().includes('outstanding')) {
        const bills = systemData?.bills || [];
        const pendingBills = bills.filter((bill: any) => bill.status === 'PENDING');
        
        // Use totalAmount for pending bills (full bill amount)
        const totalOutstanding = pendingBills.reduce((sum: number, bill: any) => {
          const amount = bill.totalAmount || 0; // Use totalAmount for pending bills
          return sum + amount;
        }, 0);
        
        const oldestBill = pendingBills.length > 0 ? Math.max(...pendingBills.map((bill: any) => {
          const billDate = new Date(bill.billDate);
          const today = new Date();
          return Math.floor((today.getTime() - billDate.getTime()) / (1000 * 60 * 60 * 24));
        })) : 0;
        
        // Debug logging
        console.log('🔍 Pending Bills Debug:', {
          totalBills: bills.length,
          pendingBillsCount: pendingBills.length,
          totalOutstanding: totalOutstanding,
          sampleBills: pendingBills.slice(0, 3).map((bill: any) => ({
            id: bill.id,
            status: bill.status,
            totalAmount: bill.totalAmount,
            balanceAmount: bill.balanceAmount,
            paidAmount: bill.paidAmount
          }))
        });
        
        mockResponse = `📊 **Pending Bills Summary**\n\n• **Total Outstanding:** $${totalOutstanding.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Number of Bills:** ${pendingBills.length}\n• **Average Amount:** $${(totalOutstanding / pendingBills.length || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Oldest Bill:** ${oldestBill} days\n\n*Based on real system data (${bills.length} total bills)*`;
      } else if (userMessage.toLowerCase().includes('revenue') || userMessage.toLowerCase().includes('income')) {
        const bills = systemData?.bills || [];
        const thisMonth = new Date().getMonth();
        const thisYear = new Date().getFullYear();
        const thisMonthBills = bills.filter((bill: any) => {
          const billDate = new Date(bill.billDate);
          return billDate.getMonth() === thisMonth && billDate.getFullYear() === thisYear;
        });
        const thisMonthRevenue = thisMonthBills.reduce((sum: number, bill: any) => sum + (bill.totalAmount || 0), 0);
        const lastMonth = thisMonth === 0 ? 11 : thisMonth - 1;
        const lastMonthBills = bills.filter((bill: any) => {
          const billDate = new Date(bill.billDate);
          return billDate.getMonth() === lastMonth && billDate.getFullYear() === (thisMonth === 0 ? thisYear - 1 : thisYear);
        });
        const lastMonthRevenue = lastMonthBills.reduce((sum: number, bill: any) => sum + (bill.totalAmount || 0), 0);
        const growth = lastMonthRevenue > 0 ? ((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue * 100) : 0;
        
        mockResponse = `💰 **Revenue Analysis**\n\n• **This Month:** $${thisMonthRevenue.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Last Month:** $${lastMonthRevenue.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Growth:** ${growth >= 0 ? '+' : ''}${growth.toFixed(1)}%\n• **Bills This Month:** ${thisMonthBills.length}\n\n*Based on real system data (${bills.length} total bills)*`;
      } else if (userMessage.toLowerCase().includes('customer') || userMessage.toLowerCase().includes('client')) {
        const customers = systemData?.customers || [];
        const activeCustomers = customers.filter((c: any) => c.isActive);
        
        mockResponse = `👥 **Customer Overview**\n\n• **Total Customers:** ${customers.length}\n• **Active Customers:** ${activeCustomers.length}\n• **Inactive Customers:** ${customers.length - activeCustomers.length}\n• **Active Rate:** ${((activeCustomers.length / customers.length) * 100).toFixed(1)}%\n\n*Based on real system data*`;
      } else if (userMessage.toLowerCase().includes('vendor') || userMessage.toLowerCase().includes('supplier')) {
        const vendors = systemData?.vendors || [];
        const activeVendors = vendors.filter((v: any) => v.isActive);
        
        mockResponse = `🏢 **Vendor Summary**\n\n• **Total Vendors:** ${vendors.length}\n• **Active Vendors:** ${activeVendors.length}\n• **Vendor Names:** ${activeVendors.slice(0, 5).map((v: any) => v.name).join(', ')}${activeVendors.length > 5 ? '...' : ''}\n• **Active Rate:** ${((activeVendors.length / vendors.length) * 100).toFixed(1)}%\n\n*Based on real system data*`;
      } else if (userMessage.toLowerCase().includes('exception') || userMessage.toLowerCase().includes('error')) {
        const exceptions = systemData?.exceptions || [];
        const criticalExceptions = exceptions.filter((e: any) => e.severity === 'CRITICAL' || e.severity === 'HIGH');
        
        mockResponse = `⚠️ **Exception Summary**\n\n• **Total Exceptions:** ${exceptions.length}\n• **Critical/High:** ${criticalExceptions.length}\n• **Exception Rate:** ${((exceptions.length / (systemData?.bills?.length || 1)) * 100).toFixed(1)}%\n• **Recent Exceptions:** ${exceptions.slice(0, 3).map((e: any) => e.description).join(', ')}${exceptions.length > 3 ? '...' : ''}\n\n*Based on real system data*`;
      } else if (userMessage.toLowerCase().includes('overdue') || userMessage.toLowerCase().includes('overdue bills')) {
        const bills = systemData?.bills || [];
        const overdueBills = bills.filter((bill: any) => bill.status === 'OVERDUE');
        
        // Use balanceAmount for overdue bills (outstanding amount)
        const totalOverdue = overdueBills.reduce((sum: number, bill: any) => {
          const amount = bill.balanceAmount || 0; // Use balanceAmount for overdue bills
          return sum + amount;
        }, 0);
        
        const oldestOverdue = overdueBills.length > 0 ? Math.max(...overdueBills.map((bill: any) => {
          const dueDate = new Date(bill.dueDate);
          const today = new Date();
          const daysPastDue = Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
          // Only count bills that are actually past due (positive days)
          return daysPastDue > 0 ? daysPastDue : 0;
        })) : 0;
        
        // Debug logging
        console.log('🔍 Overdue Bills Debug:', {
          totalBills: bills.length,
          overdueBillsCount: overdueBills.length,
          totalOverdue: totalOverdue,
          sampleOverdueBills: overdueBills.slice(0, 5).map((bill: any) => ({
            id: bill.id,
            status: bill.status,
            totalAmount: bill.totalAmount,
            balanceAmount: bill.balanceAmount,
            paidAmount: bill.paidAmount,
            dueDate: bill.dueDate
          }))
        });
        
        mockResponse = `🚨 **Overdue Bills Analysis**\n\n• **Total Overdue:** $${totalOverdue.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Number of Overdue Bills:** ${overdueBills.length}\n• **Average Overdue Amount:** $${(totalOverdue / overdueBills.length || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Oldest Overdue:** ${oldestOverdue} days past due\n\n*Based on real system data (${bills.length} total bills)*`;
      } else if (userMessage.toLowerCase().includes('highest amount bills')) {
        const bills = systemData?.bills || [];
        const pendingBills = bills.filter((bill: any) => bill.status === 'PENDING');
        
        // Sort by total amount (highest first) and get top 5
        const highestBills = pendingBills
          .sort((a: any, b: any) => (b.totalAmount || 0) - (a.totalAmount || 0))
          .slice(0, 5);
        
        const highestBillsList = highestBills.map((bill: any) => {
          return `• ${bill.billNumber} - $${bill.totalAmount.toLocaleString('en-US', {minimumFractionDigits: 2})} (${bill.customerName})`;
        }).join('\n');
        
        mockResponse = `💰 **Highest Amount Pending Bills**\n\n${highestBillsList}\n\n*Based on real system data (${pendingBills.length} pending bills)*`;
      } else if (userMessage.toLowerCase().includes('bills by vendor')) {
        const bills = systemData?.bills || [];
        const pendingBills = bills.filter((bill: any) => bill.status === 'PENDING');
        
        // Group by vendor and calculate totals
        const vendorGroups = pendingBills.reduce((acc: any, bill: any) => {
          const vendor = bill.vendorName || 'Unknown Vendor';
          if (!acc[vendor]) {
            acc[vendor] = { count: 0, total: 0 };
          }
          acc[vendor].count++;
          acc[vendor].total += bill.totalAmount || 0;
          return acc;
        }, {});
        
        const vendorList = Object.entries(vendorGroups)
          .sort(([,a]: any, [,b]: any) => b.total - a.total)
          .slice(0, 5)
          .map(([vendor, data]: any) => `• ${vendor}: ${data.count} bills, $${data.total.toLocaleString('en-US', {minimumFractionDigits: 2})}`)
          .join('\n');
        
        mockResponse = `🏢 **Pending Bills by Vendor**\n\n${vendorList}\n\n*Based on real system data (${pendingBills.length} pending bills)*`;
      } else if (userMessage.toLowerCase().includes('bills by customer')) {
        const bills = systemData?.bills || [];
        const pendingBills = bills.filter((bill: any) => bill.status === 'PENDING');
        
        // Group by customer and calculate totals
        const customerGroups = pendingBills.reduce((acc: any, bill: any) => {
          const customer = bill.customerName || 'Unknown Customer';
          if (!acc[customer]) {
            acc[customer] = { count: 0, total: 0 };
          }
          acc[customer].count++;
          acc[customer].total += bill.totalAmount || 0;
          return acc;
        }, {});
        
        const customerList = Object.entries(customerGroups)
          .sort(([,a]: any, [,b]: any) => b.total - a.total)
          .slice(0, 5)
          .map(([customer, data]: any) => `• ${customer}: ${data.count} bills, $${data.total.toLocaleString('en-US', {minimumFractionDigits: 2})}`)
          .join('\n');
        
        mockResponse = `👥 **Pending Bills by Customer**\n\n${customerList}\n\n*Based on real system data (${pendingBills.length} pending bills)*`;
      } else if (userMessage.toLowerCase().includes('bills due this week')) {
        const bills = systemData?.bills || [];
        const pendingBills = bills.filter((bill: any) => bill.status === 'PENDING');
        
        // Get current week range
        const today = new Date();
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay()); // Start of week (Sunday)
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6); // End of week (Saturday)
        
        // Filter bills due this week
        const billsDueThisWeek = pendingBills.filter((bill: any) => {
          const dueDate = new Date(bill.dueDate);
          return dueDate >= startOfWeek && dueDate <= endOfWeek;
        });
        
        const billsList = billsDueThisWeek
          .sort((a: any, b: any) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
          .slice(0, 10)
          .map((bill: any) => {
            const dueDate = new Date(bill.dueDate);
            const daysUntilDue = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            return `• ${bill.billNumber} - $${bill.totalAmount.toLocaleString('en-US', {minimumFractionDigits: 2})} (Due in ${daysUntilDue} days)`;
          }).join('\n');
        
        mockResponse = `📅 **Bills Due This Week**\n\n${billsList}\n\n*Based on real system data (${billsDueThisWeek.length} bills due this week)*`;
      } else if (userMessage.toLowerCase().includes('payment trends for pending bills')) {
        const bills = systemData?.bills || [];
        const payments = systemData?.payments || [];
        const pendingBills = bills.filter((bill: any) => bill.status === 'PENDING');
        
        // Get payment trends for pending bills
        const billIds = pendingBills.map((bill: any) => bill.id);
        const relatedPayments = payments.filter((payment: any) => billIds.includes(payment.billId));
        
        // Group by month
        const monthlyPayments = relatedPayments.reduce((acc: any, payment: any) => {
          const paymentDate = new Date(payment.paymentDate);
          const monthKey = `${paymentDate.getFullYear()}-${String(paymentDate.getMonth() + 1).padStart(2, '0')}`;
          if (!acc[monthKey]) {
            acc[monthKey] = { count: 0, total: 0 };
          }
          acc[monthKey].count++;
          acc[monthKey].total += payment.amount || 0;
          return acc;
        }, {});
        
        const trendsList = Object.entries(monthlyPayments)
          .sort(([a], [b]) => b.localeCompare(a))
          .slice(0, 6)
          .map(([month, data]: any) => `• ${month}: ${data.count} payments, $${data.total.toLocaleString('en-US', {minimumFractionDigits: 2})}`)
          .join('\n');
        
        mockResponse = `📈 **Payment Trends for Pending Bills**\n\n${trendsList}\n\n*Based on real system data (${relatedPayments.length} related payments)*`;
      } else if (userMessage.toLowerCase().includes('analytics dashboard')) {
        const bills = systemData?.bills || [];
        const payments = systemData?.payments || [];
        const customers = systemData?.customers || [];
        const vendors = systemData?.vendors || [];
        const exceptions = systemData?.exceptions || [];
        
        // Calculate key metrics
        const totalBills = bills.length;
        const totalPayments = payments.length;
        const totalCustomers = customers.length;
        const totalVendors = vendors.length;
        const totalExceptions = exceptions.length;
        
        const pendingBills = bills.filter((bill: any) => bill.status === 'PENDING');
        const overdueBills = bills.filter((bill: any) => bill.status === 'OVERDUE');
        const paidBills = bills.filter((bill: any) => bill.status === 'PAID');
        
        const totalRevenue = bills.reduce((sum: number, bill: any) => sum + (bill.totalAmount || 0), 0);
        const totalCollected = payments.reduce((sum: number, payment: any) => sum + (payment.amount || 0), 0);
        const outstandingBalance = totalRevenue - totalCollected;
        
        mockResponse = `📊 **Analytics Dashboard**\n\n**📈 Key Metrics:**\n• **Total Bills:** ${totalBills}\n• **Total Payments:** ${totalPayments}\n• **Total Customers:** ${totalCustomers}\n• **Total Vendors:** ${totalVendors}\n• **Total Exceptions:** ${totalExceptions}\n\n**💰 Financial Overview:**\n• **Total Revenue:** $${totalRevenue.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Total Collected:** $${totalCollected.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Outstanding Balance:** $${outstandingBalance.toLocaleString('en-US', {minimumFractionDigits: 2})}\n\n**📋 Bill Status:**\n• **Pending:** ${pendingBills.length} bills\n• **Overdue:** ${overdueBills.length} bills\n• **Paid:** ${paidBills.length} bills\n\n*Based on real system data*`;
      } else if (userMessage.toLowerCase().includes('historical comparison')) {
        const bills = systemData?.bills || [];
        const payments = systemData?.payments || [];
        
        // Get current month and last month data
        const today = new Date();
        const currentMonth = today.getMonth();
        const currentYear = today.getFullYear();
        const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
        const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;
        
        // Current month bills and payments
        const currentMonthBills = bills.filter((bill: any) => {
          const billDate = new Date(bill.billDate);
          return billDate.getMonth() === currentMonth && billDate.getFullYear() === currentYear;
        });
        const currentMonthPayments = payments.filter((payment: any) => {
          const paymentDate = new Date(payment.paymentDate);
          return paymentDate.getMonth() === currentMonth && paymentDate.getFullYear() === currentYear;
        });
        
        // Last month bills and payments
        const lastMonthBills = bills.filter((bill: any) => {
          const billDate = new Date(bill.billDate);
          return billDate.getMonth() === lastMonth && billDate.getFullYear() === lastMonthYear;
        });
        const lastMonthPayments = payments.filter((payment: any) => {
          const paymentDate = new Date(payment.paymentDate);
          return paymentDate.getMonth() === lastMonth && paymentDate.getFullYear() === lastMonthYear;
        });
        
        // Calculate totals
        const currentMonthRevenue = currentMonthBills.reduce((sum: number, bill: any) => sum + (bill.totalAmount || 0), 0);
        const currentMonthCollected = currentMonthPayments.reduce((sum: number, payment: any) => sum + (payment.amount || 0), 0);
        const lastMonthRevenue = lastMonthBills.reduce((sum: number, bill: any) => sum + (bill.totalAmount || 0), 0);
        const lastMonthCollected = lastMonthPayments.reduce((sum: number, payment: any) => sum + (payment.amount || 0), 0);
        
        // Calculate growth
        const revenueGrowth = lastMonthRevenue > 0 ? ((currentMonthRevenue - lastMonthRevenue) / lastMonthRevenue * 100) : 0;
        const collectionGrowth = lastMonthCollected > 0 ? ((currentMonthCollected - lastMonthCollected) / lastMonthCollected * 100) : 0;
        
        mockResponse = `📊 **Historical Comparison**\n\n**📅 Current Month (${currentMonth + 1}/${currentYear}):**\n• **Revenue:** $${currentMonthRevenue.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Collected:** $${currentMonthCollected.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Bills:** ${currentMonthBills.length}\n• **Payments:** ${currentMonthPayments.length}\n\n**📅 Last Month (${lastMonth + 1}/${lastMonthYear}):**\n• **Revenue:** $${lastMonthRevenue.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Collected:** $${lastMonthCollected.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Bills:** ${lastMonthBills.length}\n• **Payments:** ${lastMonthPayments.length}\n\n**📈 Growth:**\n• **Revenue Growth:** ${revenueGrowth >= 0 ? '+' : ''}${revenueGrowth.toFixed(1)}%\n• **Collection Growth:** ${collectionGrowth >= 0 ? '+' : ''}${collectionGrowth.toFixed(1)}%\n\n*Based on real system data*`;
      } else if (userMessage.toLowerCase().includes('more details')) {
        const bills = systemData?.bills || [];
        const pendingBills = bills.filter((bill: any) => bill.status === 'PENDING');
        
        // Get detailed breakdown
        const vendorBreakdown = pendingBills.reduce((acc: any, bill: any) => {
          const vendor = bill.vendorName || 'Unknown Vendor';
          if (!acc[vendor]) {
            acc[vendor] = { count: 0, total: 0 };
          }
          acc[vendor].count++;
          acc[vendor].total += bill.totalAmount || 0;
          return acc;
        }, {});
        
        const topVendors = Object.entries(vendorBreakdown)
          .sort(([,a]: any, [,b]: any) => b.total - a.total)
          .slice(0, 3)
          .map(([vendor, data]: any) => `• ${vendor}: ${data.count} bills, $${data.total.toLocaleString('en-US', {minimumFractionDigits: 2})}`)
          .join('\n');
        
        mockResponse = `📋 **Detailed Breakdown**\n\n**🏢 Top Vendors by Pending Bills:**\n${topVendors}\n\n**📊 Summary:**\n• **Total Pending Bills:** ${pendingBills.length}\n• **Total Outstanding:** $${pendingBills.reduce((sum: number, bill: any) => sum + (bill.totalAmount || 0), 0).toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Average Bill Amount:** $${(pendingBills.reduce((sum: number, bill: any) => sum + (bill.totalAmount || 0), 0) / pendingBills.length || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}\n\n*Based on real system data*`;
      } else if (userMessage.toLowerCase().includes('trends analysis')) {
        const bills = systemData?.bills || [];
        const payments = systemData?.payments || [];
        
        // Get last 6 months data
        const monthlyData = [];
        for (let i = 5; i >= 0; i--) {
          const date = new Date();
          date.setMonth(date.getMonth() - i);
          const month = date.getMonth();
          const year = date.getFullYear();
          
          const monthBills = bills.filter((bill: any) => {
            const billDate = new Date(bill.billDate);
            return billDate.getMonth() === month && billDate.getFullYear() === year;
          });
          
          const monthPayments = payments.filter((payment: any) => {
            const paymentDate = new Date(payment.paymentDate);
            return paymentDate.getMonth() === month && paymentDate.getFullYear() === year;
          });
          
          const revenue = monthBills.reduce((sum: number, bill: any) => sum + (bill.totalAmount || 0), 0);
          const collected = monthPayments.reduce((sum: number, payment: any) => sum + (payment.amount || 0), 0);
          
          monthlyData.push({
            month: `${year}-${String(month + 1).padStart(2, '0')}`,
            bills: monthBills.length,
            payments: monthPayments.length,
            revenue: revenue,
            collected: collected
          });
        }
        
        const trendsList = monthlyData.map(data => 
          `• ${data.month}: ${data.bills} bills, ${data.payments} payments, $${data.revenue.toLocaleString('en-US', {minimumFractionDigits: 2})} revenue`
        ).join('\n');
        
        mockResponse = `📈 **Trends Analysis (Last 6 Months)**\n\n${trendsList}\n\n*Based on real system data*`;
      } else if (userMessage.toLowerCase().includes('breakdown by category')) {
        const bills = systemData?.bills || [];
        const pendingBills = bills.filter((bill: any) => bill.status === 'PENDING');
        const overdueBills = bills.filter((bill: any) => bill.status === 'OVERDUE');
        const paidBills = bills.filter((bill: any) => bill.status === 'PAID');
        
        const pendingTotal = pendingBills.reduce((sum: number, bill: any) => sum + (bill.totalAmount || 0), 0);
        const overdueTotal = overdueBills.reduce((sum: number, bill: any) => sum + (bill.balanceAmount || 0), 0);
        const paidTotal = paidBills.reduce((sum: number, bill: any) => sum + (bill.totalAmount || 0), 0);
        
        mockResponse = `📊 **Breakdown by Category**\n\n**📋 Bill Status Breakdown:**\n• **Pending:** ${pendingBills.length} bills - $${pendingTotal.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Overdue:** ${overdueBills.length} bills - $${overdueTotal.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Paid:** ${paidBills.length} bills - $${paidTotal.toLocaleString('en-US', {minimumFractionDigits: 2})}\n\n**📈 Summary:**\n• **Total Bills:** ${bills.length}\n• **Total Value:** $${(pendingTotal + overdueTotal + paidTotal).toLocaleString('en-US', {minimumFractionDigits: 2})}\n\n*Based on real system data*`;
      } else if (userMessage.toLowerCase().includes('related data')) {
        const bills = systemData?.bills || [];
        const payments = systemData?.payments || [];
        const customers = systemData?.customers || [];
        const vendors = systemData?.vendors || [];
        
        const activeCustomers = customers.filter((c: any) => c.isActive);
        const activeVendors = vendors.filter((v: any) => v.isActive);
        
        const recentBills = bills.slice(-5);
        const recentPayments = payments.slice(-5);
        
        const recentBillsList = recentBills.map((bill: any) => 
          `• ${bill.billNumber} - $${bill.totalAmount.toLocaleString('en-US', {minimumFractionDigits: 2})} (${bill.status})`
        ).join('\n');
        
        const recentPaymentsList = recentPayments.map((payment: any) => 
          `• ${payment.paymentNumber} - $${payment.amount.toLocaleString('en-US', {minimumFractionDigits: 2})}`
        ).join('\n');
        
        mockResponse = `🔗 **Related Data**\n\n**👥 Active Entities:**\n• **Active Customers:** ${activeCustomers.length}/${customers.length}\n• **Active Vendors:** ${activeVendors.length}/${vendors.length}\n\n**📋 Recent Bills:**\n${recentBillsList}\n\n**💰 Recent Payments:**\n${recentPaymentsList}\n\n*Based on real system data*`;
      } else if (userMessage.toLowerCase().includes('exception details')) {
        const exceptions = systemData?.exceptions || [];
        const criticalExceptions = exceptions.filter((e: any) => e.severity === 'CRITICAL' || e.severity === 'HIGH');
        const mediumExceptions = exceptions.filter((e: any) => e.severity === 'MEDIUM');
        const lowExceptions = exceptions.filter((e: any) => e.severity === 'LOW');
        
        const criticalList = criticalExceptions.slice(0, 5).map((e: any) => 
          `• ${e.exceptionNumber} - ${e.description} (${e.severity})`
        ).join('\n');
        
        mockResponse = `⚠️ **Exception Details**\n\n**🚨 Critical/High Exceptions (${criticalExceptions.length}):**\n${criticalList}\n\n**📊 Severity Breakdown:**\n• **Critical/High:** ${criticalExceptions.length}\n• **Medium:** ${mediumExceptions.length}\n• **Low:** ${lowExceptions.length}\n\n*Based on real system data (${exceptions.length} total exceptions)*`;
      } else if (userMessage.toLowerCase().includes('exception trends')) {
        const exceptions = systemData?.exceptions || [];
        
        // Group by month for trends
        const monthlyExceptions = exceptions.reduce((acc: any, exception: any) => {
          const exceptionDate = new Date(exception.createdAt || exception.timestamp);
          const monthKey = `${exceptionDate.getFullYear()}-${String(exceptionDate.getMonth() + 1).padStart(2, '0')}`;
          if (!acc[monthKey]) {
            acc[monthKey] = { count: 0, critical: 0 };
          }
          acc[monthKey].count++;
          if (exception.severity === 'CRITICAL' || exception.severity === 'HIGH') {
            acc[monthKey].critical++;
          }
          return acc;
        }, {});
        
        const trendsList = Object.entries(monthlyExceptions)
          .sort(([a], [b]) => b.localeCompare(a))
          .slice(0, 6)
          .map(([month, data]: any) => `• ${month}: ${data.count} exceptions (${data.critical} critical)`)
          .join('\n');
        
        mockResponse = `📈 **Exception Trends**\n\n${trendsList}\n\n*Based on real system data (${exceptions.length} total exceptions)*`;
      } else if (userMessage.toLowerCase().includes('exceptions by vendor')) {
        const exceptions = systemData?.exceptions || [];
        
        // Group by vendor
        const vendorExceptions = exceptions.reduce((acc: any, exception: any) => {
          const vendor = exception.vendorName || 'Unknown Vendor';
          if (!acc[vendor]) {
            acc[vendor] = { count: 0, critical: 0 };
          }
          acc[vendor].count++;
          if (exception.severity === 'CRITICAL' || exception.severity === 'HIGH') {
            acc[vendor].critical++;
          }
          return acc;
        }, {});
        
        const vendorList = Object.entries(vendorExceptions)
          .sort(([,a]: any, [,b]: any) => b.count - a.count)
          .slice(0, 5)
          .map(([vendor, data]: any) => `• ${vendor}: ${data.count} exceptions (${data.critical} critical)`)
          .join('\n');
        
        mockResponse = `🏢 **Exceptions by Vendor**\n\n${vendorList}\n\n*Based on real system data (${exceptions.length} total exceptions)*`;
      } else if (userMessage.toLowerCase().includes('exceptions by customer')) {
        const exceptions = systemData?.exceptions || [];
        
        // Group by customer
        const customerExceptions = exceptions.reduce((acc: any, exception: any) => {
          const customer = exception.customerName || 'Unknown Customer';
          if (!acc[customer]) {
            acc[customer] = { count: 0, critical: 0 };
          }
          acc[customer].count++;
          if (exception.severity === 'CRITICAL' || exception.severity === 'HIGH') {
            acc[customer].critical++;
          }
          return acc;
        }, {});
        
        const customerList = Object.entries(customerExceptions)
          .sort(([,a]: any, [,b]: any) => b.count - a.count)
          .slice(0, 5)
          .map(([customer, data]: any) => `• ${customer}: ${data.count} exceptions (${data.critical} critical)`)
          .join('\n');
        
        mockResponse = `👥 **Exceptions by Customer**\n\n${customerList}\n\n*Based on real system data (${exceptions.length} total exceptions)*`;
      } else if (userMessage.toLowerCase().includes('exception resolution rate')) {
        const exceptions = systemData?.exceptions || [];
        const resolvedExceptions = exceptions.filter((e: any) => e.status === 'RESOLVED' || e.status === 'CLOSED');
        const resolutionRate = exceptions.length > 0 ? (resolvedExceptions.length / exceptions.length * 100) : 0;
        
        const recentResolved = resolvedExceptions.slice(-5).map((e: any) => 
          `• ${e.exceptionNumber} - ${e.description}`
        ).join('\n');
        
        mockResponse = `✅ **Exception Resolution Rate**\n\n**📊 Resolution Statistics:**\n• **Total Exceptions:** ${exceptions.length}\n• **Resolved:** ${resolvedExceptions.length}\n• **Resolution Rate:** ${resolutionRate.toFixed(1)}%\n\n**🔧 Recently Resolved:**\n${recentResolved}\n\n*Based on real system data*`;
      } else if (userMessage.toLowerCase().includes('exception analytics')) {
        const exceptions = systemData?.exceptions || [];
        const criticalExceptions = exceptions.filter((e: any) => e.severity === 'CRITICAL' || e.severity === 'HIGH');
        const overpaymentExceptions = exceptions.filter((e: any) => e.category === 'OVERPAYMENT');
        const underpaymentExceptions = exceptions.filter((e: any) => e.category === 'UNDERPAYMENT');
        
        const totalOverpaymentAmount = overpaymentExceptions.reduce((sum: number, e: any) => sum + (e.amount || 0), 0);
        const totalUnderpaymentAmount = underpaymentExceptions.reduce((sum: number, e: any) => sum + (e.amount || 0), 0);
        
        mockResponse = `📊 **Exception Analytics**\n\n**📈 Key Metrics:**\n• **Total Exceptions:** ${exceptions.length}\n• **Critical/High:** ${criticalExceptions.length}\n• **Overpayment Exceptions:** ${overpaymentExceptions.length}\n• **Underpayment Exceptions:** ${underpaymentExceptions.length}\n\n**💰 Financial Impact:**\n• **Overpayment Amount:** $${totalOverpaymentAmount.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Underpayment Amount:** $${totalUnderpaymentAmount.toLocaleString('en-US', {minimumFractionDigits: 2})}\n\n*Based on real system data*`;
      } else if (userMessage.toLowerCase().includes('variance') || userMessage.toLowerCase().includes('variances')) {
        const exceptions = systemData?.exceptions || [];
        const varianceCategories = exceptions.reduce((acc: any, exception: any) => {
          const category = exception.category || 'UNKNOWN';
          if (!acc[category]) {
            acc[category] = 0;
          }
          acc[category]++;
          return acc;
        }, {});
        
        const varianceList = Object.entries(varianceCategories)
          .sort(([,a]: any, [,b]: any) => b - a)
          .map(([category, count]: any) => `• **${category}:** ${count} exceptions`)
          .join('\n');
        
        mockResponse = `📊 **Variance Types Analysis**\n\n**📈 Variance Categories:**\n${varianceList}\n\n**📋 Summary:**\n• **Total Variance Types:** ${Object.keys(varianceCategories).length}\n• **Total Exceptions:** ${exceptions.length}\n\n*Based on real system data*`;
      } else {
        mockResponse = `🤖 **Test Mode Response**\n\nI'm currently in test mode, so I'm using real system data instead of making API calls. Your query was: "${userMessage}"\n\n*Based on real system data*`;
      }
    } catch (error) {
      console.error('Error loading system data in test mode:', error);
      // Fallback to simple mock data if real data fails
      mockResponse = `🤖 **Test Mode Response**\n\nI'm currently in test mode, so I'm using mock data instead of making API calls. Your query was: "${userMessage}"\n\n*This is test data - no API calls made*`;
    }
    
    if (this.debugMode) {
      console.log('🔍 [DEBUG] Test mode response generated:', {
        responseLength: mockResponse.length,
        hasContent: !!mockResponse,
        responsePreview: mockResponse.substring(0, 100) + '...'
      });
    }
    
    this.addMessage({
      id: this.generateId(),
      content: mockResponse + '\n\n---\n*Response from: **Test Mode (Real Data)***',
      isUser: false,
      timestamp: new Date(),
      confidence: 0.95,
      dataSources: ['Test Mode']
    });
    
    // Generate contextual follow-up actions based on the response content
    this.generateRelatedActions(userMessage);
  }

  // Handle backdrop click
  onBackdropClick(event: Event): void {
    if (event.target === event.currentTarget) {
      this.closeChat();
    }
  }

  // Refresh/restart GenAI assistant
  async refreshAssistant(): Promise<void> {
    console.log('Refresh assistant clicked, current state:', { isLoading: this.isLoading, isRefreshing: this.isRefreshing });
    
    if (this.isLoading || this.isRefreshing) {
      console.log('Refresh already in progress, skipping...');
      return;
    }

    console.log('Starting assistant refresh...');
    this.isRefreshing = true;
    
    // Add timeout to prevent stuck state
    const refreshTimeout = setTimeout(() => {
      console.log('Refresh timeout reached, resetting state');
      this.isRefreshing = false;
    }, 5000); // 5 second timeout
    
    try {
      // Simulate refresh delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Clear chat history
      this.messages = [];
      
      // Reset states
      this.isLoading = false;
      this.showSuggestions = true;
      
      // Reset quick actions to original set
      this.quickActions = [
        'Show pending bills',
        'Total outstanding balance', 
        'Recent payments this month',
        'Active vendors list',
        'Exception summary',
        'Overdue bills analysis'
      ];
      
      // Clear any cached data
      this.genaiDataService.clearCache();
      
      // Add welcome message
      this.addMessage({
        id: this.generateId(),
        content: '🔄 **GenAI Assistant Refreshed!**\n\nHello! I\'m your refreshed GenAI assistant. I can help you analyze your medical billing data, answer questions about bills, payments, customers, and vendors. What would you like to know?',
        isUser: false,
        timestamp: new Date()
      });
      
    } catch (error) {
      console.error('Error refreshing assistant:', error);
      this.addMessage({
        id: this.generateId(),
        content: '⚠️ **Assistant Refresh Failed**\n\nUnable to refresh the assistant. Please try again or contact support if the issue persists.',
        isUser: false,
        timestamp: new Date()
      });
    } finally {
      console.log('Assistant refresh completed, setting isRefreshing to false');
      clearTimeout(refreshTimeout);
      this.isRefreshing = false;
      console.log('isRefreshing set to:', this.isRefreshing);
    }
  }

  // Send message
  async sendMessage(): Promise<void> {
    if (!this.currentMessage.trim() || this.isLoading) return;

    const userMessage: ChatMessage = {
      id: this.generateId(),
      content: this.currentMessage.trim(),
      isUser: true,
      timestamp: new Date()
    };

    this.addMessage(userMessage);
    this.currentMessage = '';
    this.isLoading = true;

    // Debug logging
    if (this.debugMode) {
      console.log('🔍 [DEBUG] Starting message processing...');
      console.log('🔍 [DEBUG] User message:', userMessage.content);
      console.log('🔍 [DEBUG] Test mode:', this.testMode);
      console.log('🔍 [DEBUG] Debug mode:', this.debugMode);
    }

    try {
      if (this.testMode) {
        // Test mode: Use mock data instead of API calls
        if (this.debugMode) {
          console.log('🔍 [DEBUG] Test mode: Using mock data instead of API calls');
          console.log('🔍 [DEBUG] Calling handleTestModeResponse...');
        }
        await this.handleTestModeResponse(userMessage.content);
        return;
      }

      // Determine data source based on query content
      const dataSource = this.determineDataSource(userMessage.content);
      if (this.debugMode) {
        console.log('🔍 [DEBUG] Data source determined:', dataSource, 'for query:', userMessage.content);
        console.log('🔍 [DEBUG] Starting data loading...');
      }
      
      // Get appropriate system data
      let systemData: any;
      const dataLoadStart = performance.now();
      
      if (dataSource === 'variance') {
        if (this.debugMode) {
          console.log('🔍 [DEBUG] Loading variance data...');
        }
        // Use dedicated variance data for variance queries
        if (this.debugMode) {
          console.log('🔍 [DEBUG] Loading dedicated variance data...');
        }
        if (this.debugMode) {
          console.log('🔍 [DEBUG] About to call getVarianceData()...');
        }
        systemData = await firstValueFrom(this.genaiDataService.getVarianceData());
        if (this.debugMode) {
          console.log('🔍 [DEBUG] getVarianceData() completed successfully');
          console.log('🔍 [DEBUG] systemData received:', systemData ? 'valid' : 'null');
        }
        
        if (this.debugMode) {
          console.log('🔍 [DEBUG] Variance data loaded for variance query');
        }
      } else {
        if (this.debugMode) {
          console.log('🔍 [DEBUG] Loading standard system data...');
        }
        try {
          systemData = await firstValueFrom(this.genaiDataService.getSystemData());
          if (this.debugMode) {
            console.log('🔍 [DEBUG] Standard data loaded successfully');
          }
        } catch (error) {
          if (this.debugMode) {
            console.error('🔍 [DEBUG] Error loading standard data:', error);
          }
          throw error;
        }
      }
      
      const dataLoadTime = performance.now() - dataLoadStart;
      if (this.debugMode) {
        console.log('🔍 [DEBUG] Data loaded in:', dataLoadTime.toFixed(2), 'ms');
        console.log('🔍 [DEBUG] System data keys:', systemData ? Object.keys(systemData) : 'null');
        console.log('🔍 [DEBUG] Data summary:', {
          bills: (systemData as any)?.bills?.length || 0,
          payments: (systemData as any)?.payments?.length || 0,
          customers: (systemData as any)?.customers?.length || 0,
          vendors: (systemData as any)?.vendors?.length || 0,
          exceptions: (systemData as any)?.exceptions?.length || 0
        });
      }
      
      if (!systemData) {
        throw new Error(`Failed to load ${dataSource} data`);
      }
      
      // Try fallback service first
      if (this.debugMode) {
        console.log('🔍 [DEBUG] Trying fallback service first...');
      }
      const fallbackStart = performance.now();
      const fallbackResponse = await this.fallbackService.processQuery(userMessage.content, systemData).toPromise();
      const fallbackTime = performance.now() - fallbackStart;
      
      if (this.debugMode) {
        console.log('🔍 [DEBUG] Fallback service response time:', fallbackTime.toFixed(2), 'ms');
        console.log('🔍 [DEBUG] Fallback response:', fallbackResponse ? 'SUCCESS' : 'NULL');
        if (fallbackResponse) {
          console.log('🔍 [DEBUG] Fallback response details:', {
            hasText: !!fallbackResponse.text,
            textLength: fallbackResponse.text?.length || 0,
            confidence: fallbackResponse.confidence,
            dataSources: fallbackResponse.dataSources,
            suggestions: fallbackResponse.suggestions?.length || 0
          });
        }
      }
      
      if (fallbackResponse) {
        // Use fallback response
        if (this.debugMode) {
          console.log('🔍 [DEBUG] Using fallback service response');
        }
        this.addMessage({
          id: this.generateId(),
          content: fallbackResponse.text + `\n\n---\n*Response from: **Fallback Service** (${dataSource} data)*`,
          isUser: false,
          timestamp: new Date(),
          confidence: fallbackResponse.confidence,
          dataSources: fallbackResponse.dataSources,
          suggestions: fallbackResponse.suggestions
        });
      } else {
        // Use Gemini AI service
        if (this.debugMode) {
          console.log('🔍 [DEBUG] Fallback service returned null, trying Gemini AI...');
        }
        const geminiStart = performance.now();
        const geminiResponse = await this.geminiService.generateResponse(userMessage.content, systemData);
        const geminiTime = performance.now() - geminiStart;
        
        if (this.debugMode) {
          console.log('🔍 [DEBUG] Gemini AI response time:', geminiTime.toFixed(2), 'ms');
          console.log('🔍 [DEBUG] Gemini response details:', {
            hasText: !!geminiResponse.text,
            textLength: geminiResponse.text?.length || 0,
            confidence: geminiResponse.confidence,
            dataSources: geminiResponse.dataSources,
            suggestions: geminiResponse.suggestions?.length || 0
          });
        }
        
        this.addMessage({
          id: this.generateId(),
          content: geminiResponse.text + `\n\n---\n*Response from: **Gemini AI** (${dataSource} data)*`,
          isUser: false,
          timestamp: new Date(),
          confidence: geminiResponse.confidence,
          dataSources: geminiResponse.dataSources,
          suggestions: geminiResponse.suggestions
        });
      }
    } catch (error) {
      if (this.debugMode) {
        console.error('🔍 [DEBUG] Error processing message:', error);
        console.error('🔍 [DEBUG] Error stack:', error instanceof Error ? error.stack : 'No stack trace available');
      }
      console.error('Error processing message:', error);
      this.addMessage({
        id: this.generateId(),
        content: 'Sorry, I encountered an error processing your request. Please try again.',
        isUser: false,
        timestamp: new Date()
      });
    } finally {
      this.isLoading = false;
      if (this.debugMode) {
        console.log('🔍 [DEBUG] Message processing completed');
      }
    }
  }

  // Select quick action
  selectQuickAction(action: string): void {
    this.currentMessage = action;
    
    // Handle preferred actions request
    if (action === '⭐ Show my preferred actions from last time') {
      this.showPreferredActions();
      return;
    }
    
    // Handle preference management
    if (action === 'Show new actions') {
      this.showNewActions();
      return;
    }
    
    if (action === 'Clear my preferences') {
      this.clearUserPreferences();
      return;
    }
    
    // Add user message
    this.addMessage({
      id: this.generateId(),
      content: action,
      isUser: true,
      timestamp: new Date()
    });

    // Use mock response for all quick actions (no API calls)
    this.handleTestModeResponse(action);
  }

  // Show user's preferred actions from last time
  private showPreferredActions(): void {
    const preferences = this.userPreferences[this.lastBillsInteraction];
    
    if (!preferences || preferences.length === 0) {
      this.addMessage({
        id: this.generateId(),
        content: '📝 **No Previous Preferences Found**\n\nYou haven\'t used any specific actions for this type of query before. Try some actions now, and I\'ll remember your preferences for next time!',
        isUser: false,
        timestamp: new Date()
      });
      return;
    }

    const preferencesList = preferences.map((pref, index) => `${index + 1}. ${pref}`).join('\n');
    
    this.addMessage({
      id: this.generateId(),
      content: `⭐ **Your Preferred Actions from Last Time**\n\nBased on your previous interactions with ${this.lastBillsInteraction.replace('_', ' ')} queries, here are your preferred actions:\n\n${preferencesList}\n\n*Click on any of these actions to use them again, or try new ones to update your preferences!*`,
      isUser: false,
      timestamp: new Date()
    });

    // Update quick actions to show the preferred actions
    this.quickActions = preferences.concat([
      'Show new actions',
      'Clear my preferences'
    ]);
  }

  // Show new actions (reset to default contextual actions)
  private showNewActions(): void {
    this.addMessage({
      id: this.generateId(),
      content: '🆕 **Showing New Actions**\n\nHere are the fresh contextual actions for your current query. Try these new options to discover different insights!',
      isUser: false,
      timestamp: new Date()
    });

    // Reset to default contextual actions based on last interaction
    if (this.lastBillsInteraction === 'pending_bills') {
      this.quickActions = [
        'Show bills by vendor',
        'Show bills by customer', 
        'Show oldest pending bills',
        'Show highest amount bills',
        'Show bills due this week',
        'Show payment trends for pending bills'
      ];
    } else if (this.lastBillsInteraction === 'overdue_bills') {
      this.quickActions = [
        'Show overdue by vendor',
        'Show overdue by customer',
        'Show overdue trends',
        'Show collection strategies',
        'Show payment follow-up actions',
        'Show overdue analytics'
      ];
    } else {
      this.quickActions = [
        'Show more details',
        'Show trends analysis',
        'Show breakdown by category',
        'Show historical comparison',
        'Show related data',
        'Show analytics dashboard'
      ];
    }
  }

  // Clear user preferences
  private clearUserPreferences(): void {
    this.userPreferences = {};
    this.lastBillsInteraction = '';
    
    this.addMessage({
      id: this.generateId(),
      content: '🗑️ **Preferences Cleared**\n\nYour preferences have been cleared. I\'ll start fresh and learn your new preferences as you use the system.',
      isUser: false,
      timestamp: new Date()
    });

    // Reset to default quick actions
    this.quickActions = [
      'Show pending bills',
      'Total outstanding balance', 
      'Recent payments this month',
      'Active vendors list',
      'Exception summary',
      'Overdue bills analysis'
    ];
  }

  // Generate related quick actions based on selected action and response content
  private generateRelatedActions(selectedAction: string): void {
    // Get the last AI response to generate contextual follow-ups
    const lastMessage = this.messages[this.messages.length - 1];
    const responseContent = lastMessage?.content || '';
    
    // Track user interaction for preferences
    this.trackUserInteraction(selectedAction, responseContent);
    
    // Generate contextual follow-up questions based on response content
    let followUpActions: string[] = [];
    
    if (responseContent.includes('Pending Bills') || responseContent.includes('pending bills')) {
      followUpActions = [
        'Show bills by vendor',
        'Show bills by customer', 
        'Show oldest pending bills',
        'Show highest amount bills',
        'Show bills due this week',
        'Show payment trends for pending bills'
      ];
      
      // Add preferred action option if available
      if (this.userPreferences['pending_bills'] && this.userPreferences['pending_bills'].length > 0) {
        followUpActions.unshift('⭐ Show my preferred actions from last time');
      }
    } else if (responseContent.includes('Outstanding') || responseContent.includes('outstanding')) {
      followUpActions = [
        'Show breakdown by vendor',
        'Show breakdown by customer',
        'Show aging analysis',
        'Show collection forecast',
        'Show payment history',
        'Show cash flow projection'
      ];
    } else if (responseContent.includes('Payments') || responseContent.includes('payments')) {
      followUpActions = [
        'Show payment methods breakdown',
        'Show payment trends by month',
        'Show top paying customers',
        'Show payment processing time',
        'Show failed payments',
        'Show payment analytics'
      ];
    } else if (responseContent.includes('Vendors') || responseContent.includes('vendors')) {
      followUpActions = [
        'Show vendor performance metrics',
        'Show vendor payment history',
        'Show top vendors by revenue',
        'Show vendor payment terms',
        'Show vendor contact information',
        'Show vendor analytics'
      ];
    } else if (responseContent.includes('Exception') || responseContent.includes('exception')) {
      followUpActions = [
        'Show exception details',
        'Show exception trends',
        'Show exceptions by vendor',
        'Show exceptions by customer',
        'Show exception resolution rate',
        'Show exception analytics'
      ];
    } else if (responseContent.includes('Overdue') || responseContent.includes('overdue')) {
      followUpActions = [
        'Show overdue by vendor',
        'Show overdue by customer',
        'Show overdue trends',
        'Show collection strategies',
        'Show payment follow-up actions',
        'Show overdue analytics'
      ];
      
      // Add preferred action option if available
      if (this.userPreferences['overdue_bills'] && this.userPreferences['overdue_bills'].length > 0) {
        followUpActions.unshift('⭐ Show my preferred actions from last time');
      }
    } else {
      // Default follow-up questions for any response
      followUpActions = [
        'Show more details',
        'Show trends analysis',
        'Show breakdown by category',
        'Show historical comparison',
        'Show related data',
        'Show analytics dashboard'
      ];
    }

    // Update quick actions with contextual follow-up questions
    this.quickActions = followUpActions;
  }

  // Track user interactions for preferences
  private trackUserInteraction(selectedAction: string, responseContent: string): void {
    // Store user preferences based on interaction type
    if (selectedAction.toLowerCase().includes('pending') || responseContent.includes('Pending Bills')) {
      this.lastBillsInteraction = 'pending_bills';
      if (!this.userPreferences['pending_bills']) {
        this.userPreferences['pending_bills'] = [];
      }
      // Add to preferences if not already there
      if (!this.userPreferences['pending_bills'].includes(selectedAction)) {
        this.userPreferences['pending_bills'].push(selectedAction);
        // Keep only last 3 preferences
        if (this.userPreferences['pending_bills'].length > 3) {
          this.userPreferences['pending_bills'].shift();
        }
      }
    } else if (selectedAction.toLowerCase().includes('overdue') || responseContent.includes('Overdue')) {
      this.lastBillsInteraction = 'overdue_bills';
      if (!this.userPreferences['overdue_bills']) {
        this.userPreferences['overdue_bills'] = [];
      }
      // Add to preferences if not already there
      if (!this.userPreferences['overdue_bills'].includes(selectedAction)) {
        this.userPreferences['overdue_bills'].push(selectedAction);
        // Keep only last 3 preferences
        if (this.userPreferences['overdue_bills'].length > 3) {
          this.userPreferences['overdue_bills'].shift();
        }
      }
    }
  }

  // Add message to chat
  private addMessage(message: ChatMessage): void {
    this.messages.push(message);
    this.chatHistoryService.addMessage(message);
  }

  // Handle feedback for messages
  giveFeedback(messageId: string, feedback: 'thumbs_up' | 'thumbs_down'): void {
    const message = this.messages.find(m => m.id === messageId);
    if (message && !message.isUser) {
      message.feedback = feedback;
      
      if (feedback === 'thumbs_down') {
        message.showReportIssue = true;
        // Automatically open the issue report dialog
        this.toggleReportIssue(messageId);
        console.log('Negative feedback received for message:', messageId);
      } else {
        message.showReportIssue = false;
        console.log('Positive feedback received for message:', messageId);
      }
    }
  }

  // Toggle report issue visibility
  toggleReportIssue(messageId: string): void {
    const message = this.messages.find(m => m.id === messageId);
    if (message) {
      message.showReportIssue = !message.showReportIssue;
      
      // If showing report issue, show the issue description dialog
      if (message.showReportIssue) {
        this.currentReportMessageId = messageId;
        this.showIssueDialog = true;
        this.issueDescription = '';
      }
    }
  }

  // Submit issue report
  submitIssueReport(): void {
    if (this.issueDescription.trim()) {
      this.captureChatLogsToClipboard(this.issueDescription);
      this.showIssueDialog = false;
      this.issueDescription = '';
      this.currentReportMessageId = '';
    }
  }

  // Cancel issue report
  cancelIssueReport(): void {
    this.showIssueDialog = false;
    this.issueDescription = '';
    this.currentReportMessageId = '';
  }

  // Capture all chat logs and save to clipboard
  private captureChatLogsToClipboard(issueDescription?: string): void {
    try {
      const chatLogs = {
        timestamp: new Date().toISOString(),
        sessionId: this.generateId(),
        totalMessages: this.messages.length,
        issueReport: {
          description: issueDescription || '',
          reportedMessageId: this.currentReportMessageId,
          reportedAt: new Date().toISOString()
        },
        chatHistory: this.messages.map(message => ({
          id: message.id,
          content: message.content,
          isUser: message.isUser,
          timestamp: message.timestamp,
          feedback: message.feedback,
          dataSources: message.dataSources,
          confidence: message.confidence,
          // Add issue description to all messages in the chat
          issueDescription: issueDescription || null
        })),
        systemInfo: {
          userAgent: navigator.userAgent,
          platform: navigator.platform,
          language: navigator.language,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        },
        performanceMetrics: {
          pageLoadTime: performance.now(),
          memoryUsage: (performance as any).memory ? {
            usedJSHeapSize: (performance as any).memory.usedJSHeapSize,
            totalJSHeapSize: (performance as any).memory.totalJSHeapSize,
            jsHeapSizeLimit: (performance as any).memory.jsHeapSizeLimit
          } : null
        }
      };

      const jsonString = JSON.stringify(chatLogs, null, 2);
      
      // Copy to clipboard
      navigator.clipboard.writeText(jsonString).then(() => {
        console.log('📋 Chat logs copied to clipboard');
        this.showNotification('Chat logs copied to clipboard with issue description for all messages');
      }).catch(err => {
        console.error('Failed to copy to clipboard:', err);
        // Fallback: show the JSON in console
        console.log('📋 Chat logs (copy manually):', jsonString);
        this.showNotification('Chat logs ready - check console for manual copy');
      });
    } catch (error) {
      console.error('Error capturing chat logs:', error);
      this.showNotification('Error capturing chat logs');
    }
  }

  // Show notification to user
  private showNotification(message: string): void {
    // Simple notification - you can enhance this with a proper toast service
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #4caf50;
      color: white;
      padding: 12px 20px;
      border-radius: 4px;
      z-index: 10000;
      font-size: 14px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
      document.body.removeChild(notification);
    }, 3000);
  }

  // Generate unique ID
  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // Scroll to bottom of messages
  private scrollToBottom(): void {
    if (this.messageContainer) {
      this.messageContainer.nativeElement.scrollTop = this.messageContainer.nativeElement.scrollHeight;
    }
  }


  // Load chat history from service
  private loadChatHistory(): void {
    this.messages = this.chatHistoryService.getCurrentMessages();
  }

  // Save chat history to service
  private saveChatHistory(): void {
    // Messages are automatically saved when added via addMessage
  }

  // Clear chat history
  clearHistory(): void {
    this.chatHistoryService.clearCurrentSession();
    this.messages = [];
    
    // Add welcome message
    this.addMessage({
      id: this.generateId(),
      content: 'Chat history cleared. How can I help you today?',
      isUser: false,
      timestamp: new Date(),
      suggestions: this.quickActions.slice(0, 4)
    });
  }

  // Export chat history
  exportChat(): void {
    this.chatHistoryService.exportChat('json');
  }

  // Handle Enter key
  onKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  // Track by function for ngFor
  trackByMessageId(index: number, message: ChatMessage): string {
    return message.id;
  }

  // Format message content (basic markdown-like formatting)
  formatMessage(content: string): string {
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br>');
  }

  // Debug Panel Methods
  toggleDebugPanel(): void {
    this.debugMode = !this.debugMode;
    this.showDebugPanel = this.debugMode;
    
    if (this.debugMode) {
      this.updatePerformanceMetrics();
      this.addLog('info', 'Debug mode enabled - Full-screen interface activated');
    } else {
      this.addLog('info', 'Debug mode disabled - Normal interface restored');
    }
  }

  initializeDebugPanel(): void {
    // Initialize performance monitoring
    this.performanceMetrics.pageLoadTime = performance.now();
    
    // Add initial log entry
    this.addLog('info', 'Debug panel initialized');
    
    // Start performance monitoring
    this.startPerformanceMonitoring();
  }

  updatePerformanceMetrics(): void {
    // Update page load time
    this.performanceMetrics.pageLoadTime = Math.round(performance.now());
    
    // Simulate memory usage (in a real app, you'd use performance.memory)
    this.performanceMetrics.memoryUsage = Math.round(Math.random() * 100 + 50);
    
    // Simulate active connections
    this.performanceMetrics.activeConnections = Math.floor(Math.random() * 10) + 1;
    
    // Update API response time (simulate)
    this.performanceMetrics.apiResponseTime = Math.round(Math.random() * 500 + 100);
  }

  startPerformanceMonitoring(): void {
    setInterval(() => {
      if (this.showDebugPanel) {
        this.updatePerformanceMetrics();
        this.addLog('debug', `Performance updated - Memory: ${this.performanceMetrics.memoryUsage}MB`);
      }
    }, 5000);
  }

  addLog(level: string, message: string): void {
    this.systemLogs.unshift({
      timestamp: new Date(),
      level: level,
      message: message
    });
    
    // Keep only last 50 logs
    if (this.systemLogs.length > 50) {
      this.systemLogs = this.systemLogs.slice(0, 50);
    }
  }

  clearLogs(): void {
    this.systemLogs = [];
    this.addLog('info', 'Logs cleared');
  }

  reportIssue(): void {
    if (!this.issueDescription.trim()) return;
    
    const issueData = {
      description: this.issueDescription,
      timestamp: new Date(),
      userAgent: navigator.userAgent,
      url: window.location.href,
      performance: this.performanceMetrics,
      logs: this.systemLogs.slice(0, 10) // Last 10 logs
    };
    
    // In a real app, you'd send this to your backend
    console.log('Issue reported:', issueData);
    
    this.addLog('info', `Issue reported: ${this.issueDescription.substring(0, 50)}...`);
    this.issueDescription = '';
    
    // Show success message
    this.addMessage({
      id: this.generateId(),
      content: '✅ **Issue Reported Successfully!**\n\nYour issue has been logged and will be reviewed by our development team. Thank you for helping us improve the system!',
      isUser: false,
      timestamp: new Date()
    });
  }

  captureScreenshot(): void {
    // In a real app, you'd use html2canvas or similar
    this.addLog('info', 'Screenshot capture initiated');
    
    // Simulate screenshot capture
    setTimeout(() => {
      this.addLog('success', 'Screenshot captured and attached to issue');
    }, 1000);
  }

  setRating(rating: number): void {
    this.userRating = rating;
    this.addLog('info', `User rating set to ${rating} stars`);
  }

  submitFeedback(): void {
    if (!this.feedbackText.trim()) return;
    
    const feedbackData = {
      text: this.feedbackText,
      rating: this.userRating,
      timestamp: new Date(),
      userAgent: navigator.userAgent,
      url: window.location.href
    };
    
    // In a real app, you'd send this to your backend
    console.log('Feedback submitted:', feedbackData);
    
    this.addLog('info', `Feedback submitted: Rating ${this.userRating}/5`);
    this.feedbackText = '';
    this.userRating = 0;
    
    // Show success message
    this.addMessage({
      id: this.generateId(),
      content: '💬 **Feedback Submitted!**\n\nThank you for your feedback! Your input helps us improve the GenAI assistant experience.',
      isUser: false,
      timestamp: new Date()
    });
  }

  exportDebugData(): void {
    const debugData = {
      timestamp: new Date(),
      performance: this.performanceMetrics,
      logs: this.systemLogs,
      userAgent: navigator.userAgent,
      url: window.location.href,
      messages: this.messages.length
    };
    
    const dataStr = JSON.stringify(debugData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `genai-debug-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    
    this.addLog('info', 'Debug data exported successfully');
  }

  exportLogs(): void {
    const logsData = this.systemLogs.map(log => ({
      timestamp: log.timestamp.toISOString(),
      level: log.level,
      message: log.message
    }));
    
    const dataStr = JSON.stringify(logsData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `genai-logs-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    
    this.addLog('info', 'Logs exported successfully');
  }

  exportPerformance(): void {
    const performanceData = {
      timestamp: new Date(),
      metrics: this.performanceMetrics,
      userAgent: navigator.userAgent,
      url: window.location.href
    };
    
    const dataStr = JSON.stringify(performanceData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `genai-performance-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    
    this.addLog('info', 'Performance data exported successfully');
  }

  // Store bound functions for proper cleanup
  private boundHandleScroll = this.handleScroll.bind(this);
  private boundHandleTouchMove = this.handleTouchMove.bind(this);

  // Prevent scroll propagation to background page
  private preventBackgroundScroll(): void {
    // Simplified approach - only use body scroll lock
    // Let the browser handle all scrolling naturally within the chat
    console.log('🔓 Scroll prevention simplified - allowing natural scrolling');
  }

  private handleScroll(event: WheelEvent | Event): void {
    // Only prevent scroll if the chat is open
    if (this.isOpen) {
      const target = event.target as HTMLElement;
      const chatContainer = target.closest('.genai-chat-container');
      const messagesContainer = target.closest('.messages-container');
      const backdrop = target.closest('.genai-chat-backdrop');
      
      // Only prevent scroll if it's completely outside the chat area
      // Allow all scrolling within chat container and messages container
      if (!chatContainer && !backdrop) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
  }

  private handleTouchMove(event: TouchEvent): void {
    // Only prevent touch scroll if the chat is open
    if (this.isOpen) {
      const target = event.target as HTMLElement;
      const chatContainer = target.closest('.genai-chat-container');
      const backdrop = target.closest('.genai-chat-backdrop');
      
      // Only prevent touch scroll if it's completely outside the chat area
      // Allow all touch scrolling within chat container
      if (!chatContainer && !backdrop) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
  }
}
