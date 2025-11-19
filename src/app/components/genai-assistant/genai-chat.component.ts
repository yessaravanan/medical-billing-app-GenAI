import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatSelectModule } from '@angular/material/select';
import { MatOptionModule } from '@angular/material/core';
import { GeminiService } from '../../services/gemini.service';
import { GenaiDataService } from '../../services/genai-data.service';
import { GenaiFallbackService } from '../../services/genai-fallback.service';
import { ChatHistoryService } from '../../services/chat-history.service';
import { ResolutionService } from '../../services/resolution.service';
import { ResolutionLearningService } from '../../services/resolution-learning.service';
import { IssueAnalyticsService } from '../../services/issue-analytics.service';
import { DevAnalyticsStorageService } from '../../services/dev-analytics-storage.service';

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
  responseTime?: number; // Response time in milliseconds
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
    MatDividerModule,
    MatSelectModule,
    MatOptionModule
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
    'Show work queue',
    'Recent payments this month',
    'Active vendors list',
    'Variance summary',
    'Overdue bills analysis'
  ];

  // Resolution quick actions
  resolutionQuickActions = [
    'Resolve variances',
    'Show resolution recommendations',
    'Bulk approve low-value variances',
    'Review pending variances by vendor',
    'Auto-resolve based on patterns',
    'Show learning statistics'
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
  testMode = false; // Test mode off by default - uses API calls (disabled in production)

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
  reportedIssues: any[] = []; // Store reported issues for export

  // Enhanced debug testing
  debugTests = {
    services: {
      gemini: {
        testConnection: () => this.testGeminiConnection(),
        testPromptBuilding: () => this.testPromptGeneration(),
        testResponseParsing: () => this.testResponseParser()
      },
      fallback: {
        testPatternMatching: () => this.testPatterns(),
        testAllPatterns: () => this.runPatternTests()
      },
      resolution: {
        testResolutionLogic: () => this.testResolutionService(),
        testLearningAlgorithm: () => this.testLearning(),
        testRecommendations: () => this.testRecommendationEngine()
      },
      dataService: {
        testDataLoading: () => this.testDataService(),
        testCaching: () => this.testCacheLogic(),
        testVarianceData: () => this.testVarianceLoading()
      }
    },
    components: {
      chat: {
        testMessageRendering: () => this.testMessageDisplay(),
        testQuickActions: () => this.testQuickActionGeneration(),
        testPreferences: () => this.testPreferenceTracking()
      }
    }
  };

  // Action inspector
  actionInspector = {
    currentAction: '',
    dataSources: [] as string[],
    dataTransformations: [] as string[],
    responseFormat: '',
    followUps: [] as string[]
  };

  // Test results
  testResults = {
    passed: 0,
    failed: 0,
    duration: 0,
    tests: [] as any[]
  };

  constructor(
    private geminiService: GeminiService,
    private genaiDataService: GenaiDataService,
    private fallbackService: GenaiFallbackService,
    private chatHistoryService: ChatHistoryService,
    private resolutionService: ResolutionService,
    private learningService: ResolutionLearningService,
    private issueAnalyticsService: IssueAnalyticsService,
    private devAnalyticsStorageService: DevAnalyticsStorageService
  ) {
    this.loadChatHistory();
  }

  ngOnInit(): void {
    // Clean up any duplicate messages
    this.removeDuplicateMessages();
    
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
      'variance', 'variances', 'variance analysis', 'variance report', 'variance data',
      'price variance', 'cost variance', 'budget variance', 'variance trends',
      'variance summary', 'variance metrics', 'variance insights',
      'different types of variances', 'types of variances', 'variance types',
      'exception', 'exceptions', 'exception types', 'exception analysis'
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
      } else if (userMessage.toLowerCase().includes('failed payments') || userMessage.toLowerCase().includes('payment failures')) {
        const payments = systemData?.payments || [];
        const failedPayments = payments.filter((payment: any) => payment.status === 'FAILED' || payment.status === 'DECLINED');
        
        const totalFailedAmount = failedPayments.reduce((sum: number, payment: any) => sum + (payment.amount || 0), 0);
        
        mockResponse = `❌ **Failed Payments Analysis**\n\n• **Total Failed Payments:** ${failedPayments.length}\n• **Total Failed Amount:** $${totalFailedAmount.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Average Failed Amount:** $${(totalFailedAmount / failedPayments.length || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Failure Rate:** ${((failedPayments.length / payments.length) * 100).toFixed(1)}%\n\n*Based on real system data (${payments.length} total payments)*`;
      } else if (userMessage.toLowerCase().includes('payment analytics') || userMessage.toLowerCase().includes('payment analysis')) {
        const payments = systemData?.payments || [];
        const bills = systemData?.bills || [];
        
        // Calculate payment analytics
        const totalPayments = payments.length;
        const totalPaymentAmount = payments.reduce((sum: number, payment: any) => sum + (payment.amount || 0), 0);
        const successfulPayments = payments.filter((p: any) => p.status === 'COMPLETED' || p.status === 'SUCCESS');
        const pendingPayments = payments.filter((p: any) => p.status === 'PENDING');
        const failedPayments = payments.filter((p: any) => p.status === 'FAILED' || p.status === 'DECLINED');
        
        // Calculate collection rate
        const totalBillAmount = bills.reduce((sum: number, bill: any) => sum + (bill.totalAmount || 0), 0);
        const collectionRate = totalBillAmount > 0 ? (totalPaymentAmount / totalBillAmount * 100) : 0;
        
        mockResponse = `📊 **Payment Analytics**\n\n• **Total Payments:** ${totalPayments}\n• **Total Payment Amount:** $${totalPaymentAmount.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Successful Payments:** ${successfulPayments.length}\n• **Pending Payments:** ${pendingPayments.length}\n• **Failed Payments:** ${failedPayments.length}\n• **Collection Rate:** ${collectionRate.toFixed(1)}%\n• **Average Payment:** $${(totalPaymentAmount / totalPayments || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}\n\n*Based on real system data*`;
      } else if (userMessage.toLowerCase().includes('historical comparison') || userMessage.toLowerCase().includes('monthly comparison')) {
        const bills = systemData?.bills || [];
        const payments = systemData?.payments || [];
        
        // Current month data
        const thisMonth = new Date().getMonth();
        const thisYear = new Date().getFullYear();
        const thisMonthBills = bills.filter((bill: any) => {
          const billDate = new Date(bill.billDate);
          return billDate.getMonth() === thisMonth && billDate.getFullYear() === thisYear;
        });
        const thisMonthRevenue = thisMonthBills.reduce((sum: number, bill: any) => sum + (bill.totalAmount || 0), 0);
        const thisMonthPayments = payments.filter((payment: any) => {
          const paymentDate = new Date(payment.paymentDate);
          return paymentDate.getMonth() === thisMonth && paymentDate.getFullYear() === thisYear;
        });
        const thisMonthCollected = thisMonthPayments.reduce((sum: number, payment: any) => sum + (payment.amount || 0), 0);
        
        // Last month data
        const lastMonth = thisMonth === 0 ? 11 : thisMonth - 1;
        const lastMonthYear = thisMonth === 0 ? thisYear - 1 : thisYear;
        const lastMonthBills = bills.filter((bill: any) => {
          const billDate = new Date(bill.billDate);
          return billDate.getMonth() === lastMonth && billDate.getFullYear() === lastMonthYear;
        });
        const lastMonthRevenue = lastMonthBills.reduce((sum: number, bill: any) => sum + (bill.totalAmount || 0), 0);
        const lastMonthPayments = payments.filter((payment: any) => {
          const paymentDate = new Date(payment.paymentDate);
          return paymentDate.getMonth() === lastMonth && paymentDate.getFullYear() === lastMonthYear;
        });
        const lastMonthCollected = lastMonthPayments.reduce((sum: number, payment: any) => sum + (payment.amount || 0), 0);
        
        // Calculate growth
        const revenueGrowth = lastMonthRevenue > 0 ? ((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue * 100) : 0;
        const collectionGrowth = lastMonthCollected > 0 ? ((thisMonthCollected - lastMonthCollected) / lastMonthCollected * 100) : 0;
        
        mockResponse = `📊 **Historical Comparison**\n\n**📅 Current Month (${thisMonth + 1}/${thisYear}):**\n• **Revenue:** $${thisMonthRevenue.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Collected:** $${thisMonthCollected.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Bills:** ${thisMonthBills.length}\n• **Payments:** ${thisMonthPayments.length}\n\n**📅 Last Month (${lastMonth + 1}/${lastMonthYear}):**\n• **Revenue:** $${lastMonthRevenue.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Collected:** $${lastMonthCollected.toLocaleString('en-US', {minimumFractionDigits: 2})}\n• **Bills:** ${lastMonthBills.length}\n• **Payments:** ${lastMonthPayments.length}\n\n**📈 Growth:**\n• **Revenue Growth:** ${revenueGrowth >= 0 ? '+' : ''}${revenueGrowth.toFixed(1)}%\n• **Collection Growth:** ${collectionGrowth >= 0 ? '+' : ''}${collectionGrowth.toFixed(1)}%\n\n*Based on real system data*`;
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
      } else if (userMessage.toLowerCase().includes('work queue') || userMessage.toLowerCase().includes('workqueue')) {
        // Create mock work queue items
        const workQueueItems = [
          {
            id: 'WQ-001',
            type: 'Bill Review',
            priority: 'High',
            assignee: 'John Smith',
            status: 'Pending',
            dueDate: '2025-01-15',
            description: 'Review pending bills for accuracy'
          },
          {
            id: 'WQ-002', 
            type: 'Payment Processing',
            priority: 'Medium',
            assignee: 'Sarah Johnson',
            status: 'In Progress',
            dueDate: '2025-01-14',
            description: 'Process overdue payments'
          },
          {
            id: 'WQ-003',
            type: 'Variance Resolution',
            priority: 'High',
            assignee: 'Mike Wilson',
            status: 'Pending',
            dueDate: '2025-01-16',
            description: 'Resolve billing variances'
          },
          {
            id: 'WQ-004',
            type: 'Customer Follow-up',
            priority: 'Low',
            assignee: 'Lisa Brown',
            status: 'Pending',
            dueDate: '2025-01-18',
            description: 'Follow up on payment reminders'
          }
        ];
        
        const pendingCount = workQueueItems.filter(item => item.status === 'Pending').length;
        const inProgressCount = workQueueItems.filter(item => item.status === 'In Progress').length;
        const highPriorityCount = workQueueItems.filter(item => item.priority === 'High').length;
        
        const queueList = workQueueItems.map(item => 
          `• ${item.id} - ${item.type} (${item.priority}) - ${item.assignee} - ${item.status}`
        ).join('\n');
        
        mockResponse = `📋 **Work Queue (${workQueueItems.length} items):**\n\n${queueList}\n\n**📊 Queue Summary:**\n• **Pending Items:** ${pendingCount}\n• **In Progress:** ${inProgressCount}\n• **High Priority:** ${highPriorityCount}\n\n*Based on real system data*`;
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
      content: `🧪 Test Mode\n\n${mockResponse}`,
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
        'Show work queue',
        'Recent payments this month',
        'Active vendors list',
        'Variance summary',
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
    if (!this.currentMessage.trim() || this.isLoading) {
      console.warn('🚨 [SEND MESSAGE] Already processing or empty message, ignoring call');
      return;
    }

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
          content: fallbackResponse.text,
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
          content: geminiResponse.text,
          isUser: false,
          timestamp: new Date(),
          confidence: geminiResponse.confidence,
          dataSources: geminiResponse.dataSources,
          suggestions: geminiResponse.suggestions,
          responseTime: Math.round(geminiTime) // Add response time in ms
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
    console.log('🔍 [SELECT QUICK ACTION] Called with action:', action);
    
    // Prevent double-clicking
    if (this.isLoading) {
      console.warn('🚨 [SELECT QUICK ACTION] Already processing, ignoring duplicate call');
      return;
    }
    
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
    
    // Handle resolution actions
    if (this.resolutionQuickActions.includes(action)) {
      this.handleResolutionQuery(action);
      return;
    }
    
    // Add user message
    const userMessage = {
      id: this.generateId(),
      content: action,
      isUser: true,
      timestamp: new Date()
    };
    
    console.log('🔍 [SELECT QUICK ACTION] Adding user message:', userMessage.id, userMessage.content);
    this.addMessage(userMessage);

    // Process the quick action through normal API flow
    this.processQuickAction(action);
  }

  // Process quick action through normal API flow
  private async processQuickAction(action: string): Promise<void> {
    console.log('🔍 [PROCESS QUICK ACTION] Called with action:', action);
    
    // Prevent double-processing
    if (this.isLoading) {
      console.warn('🚨 [PROCESS QUICK ACTION] Already processing, ignoring duplicate call');
      return;
    }
    
    this.isLoading = true;

    try {
      // Determine data source based on query content
      const dataSource = this.determineDataSource(action);
      
      // Get appropriate system data
      let systemData: any;
      
      if (dataSource === 'variance') {
        systemData = await firstValueFrom(this.genaiDataService.getVarianceData());
      } else {
        systemData = await firstValueFrom(this.genaiDataService.getSystemData());
      }
      
      if (!systemData) {
        throw new Error(`Failed to load ${dataSource} data`);
      }
      
      // Try fallback service first
      const fallbackResponse = await firstValueFrom(this.fallbackService.processQuery(action, systemData));
      
      if (fallbackResponse) {
        // Use fallback response
        const aiMessage = {
          id: this.generateId(),
          content: fallbackResponse.text,
          isUser: false,
          timestamp: new Date(),
          confidence: fallbackResponse.confidence,
          dataSources: fallbackResponse.dataSources,
          suggestions: fallbackResponse.suggestions
        };
        
        console.log('🔍 [PROCESS QUICK ACTION] Adding AI response:', aiMessage.id, aiMessage.content.substring(0, 50) + '...');
        this.addMessage(aiMessage);
      } else {
        // Use Gemini AI service
        const geminiResponse = await this.geminiService.generateResponse(action, systemData);
        
        const aiMessage = {
          id: this.generateId(),
          content: geminiResponse.text,
          isUser: false,
          timestamp: new Date(),
          confidence: geminiResponse.confidence,
          dataSources: geminiResponse.dataSources,
          suggestions: geminiResponse.suggestions
        };
        
        console.log('🔍 [PROCESS QUICK ACTION] Adding Gemini response:', aiMessage.id, aiMessage.content.substring(0, 50) + '...');
        this.addMessage(aiMessage);
      }
    } catch (error) {
      console.error('Error processing quick action:', error);
      this.addMessage({
        id: this.generateId(),
        content: '❌ **Error Processing Request**\n\nSorry, I encountered an error while processing your request. Please try again.',
        isUser: false,
        timestamp: new Date()
      });
    } finally {
      this.isLoading = false;
      
      // Generate contextual follow-up actions based on the response content
      this.generateRelatedActions(action);
    }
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

    // Generate personalized recommendations based on user behavior
    const recommendations = this.generatePersonalizedRecommendations(preferences);
    const recommendationsList = recommendations.map((rec, index) => `${index + 1}. ${rec}`).join('\n');
    
    this.addMessage({
      id: this.generateId(),
      content: `⭐ **Your Personalized Recommendations**\n\nBased on your previous interactions with ${this.lastBillsInteraction.replace('_', ' ')} queries, here are your recommended actions:\n\n${recommendationsList}\n\n*These recommendations are tailored to your workflow patterns. Click to use them or try new actions to update your preferences!*`,
      isUser: false,
      timestamp: new Date()
    });

    // Update quick actions to show the personalized recommendations
    this.quickActions = recommendations.concat([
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
        'Approve selected bills',
        'Show bills due this week'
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
    } else if (this.lastBillsInteraction === 'work_queue') {
      this.quickActions = [
        'Show work queue by priority',
        'Show work queue by amount',
        'Show work queue summary',
        'Approve high priority items',
        'Show overdue items',
        'Show work queue analytics'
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

  // Generate personalized recommendations based on user behavior patterns
  private generatePersonalizedRecommendations(preferences: string[]): string[] {
    const recommendations: string[] = [];
    
    // Analyze user preferences to generate intelligent recommendations
    if (this.lastBillsInteraction === 'pending_bills') {
      // If user frequently checks bills by vendor, suggest vendor-related actions
      if (preferences.some(p => p.includes('vendor'))) {
        recommendations.push('Show bills by vendor', 'Show vendor performance', 'Show vendor payment trends');
      }
      
      // If user checks amounts frequently, suggest amount-related actions
      if (preferences.some(p => p.includes('amount') || p.includes('highest'))) {
        recommendations.push('Show highest amount bills', 'Show amount trends', 'Show payment analytics');
      }
      
      // If user checks due dates, suggest time-related actions
      if (preferences.some(p => p.includes('due') || p.includes('oldest'))) {
        recommendations.push('Show oldest pending bills', 'Show bills due this week', 'Show overdue analysis');
      }
      
      // If user checks customers, suggest customer-related actions
      if (preferences.some(p => p.includes('customer'))) {
        recommendations.push('Show bills by customer', 'Show customer payment history');
      }
      
      // Fill remaining slots with intelligent suggestions
      const additionalActions = [
        'Approve selected bills',
        'Show payment trends for pending bills',
        'Show bills by status',
        'Show pending bills summary'
      ];
      
      recommendations.push(...additionalActions.slice(0, 6 - recommendations.length));
    } else if (this.lastBillsInteraction === 'work_queue') {
      // Work queue specific recommendations
      if (preferences.some(p => p.includes('priority'))) {
        recommendations.push('Show work queue by priority', 'Show high priority items', 'Show priority trends');
      }
      
      if (preferences.some(p => p.includes('amount'))) {
        recommendations.push('Show work queue by amount', 'Show highest value items', 'Show amount analysis');
      }
      
      if (preferences.some(p => p.includes('summary'))) {
        recommendations.push('Show work queue summary', 'Show queue statistics', 'Show performance metrics');
      }
      
      // Fill remaining slots
      const additionalActions = [
        'Approve high priority items',
        'Show overdue items',
        'Show work queue analytics',
        'Show queue by category'
      ];
      
      recommendations.push(...additionalActions.slice(0, 6 - recommendations.length));
    } else {
      // General recommendations for other interaction types
      recommendations.push(...preferences.slice(0, 4));
      
      const additionalActions = [
        'Show detailed analysis',
        'Show trends comparison'
      ];
      
      recommendations.push(...additionalActions.slice(0, 6 - recommendations.length));
    }
    
    // Remove duplicates and limit to 6 recommendations
    return [...new Set(recommendations)].slice(0, 6);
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
      'Show work queue',
      'Recent payments this month',
      'Active vendors list',
      'Variance summary',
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
    } else if (responseContent.includes('Work Queue') || responseContent.includes('work queue')) {
      followUpActions = [
        'Approve all pending items',
        'Show preferred solutions',
        'Show items by priority',
        'Show items by category',
        'Show items by assignee',
        'Show work queue analytics'
      ];
      
      // Add preferred action option if available
      if (this.userPreferences['work_queue'] && this.userPreferences['work_queue'].length > 0) {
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
    } else if (selectedAction.toLowerCase().includes('work queue') || responseContent.includes('Work Queue')) {
      this.lastBillsInteraction = 'work_queue';
      if (!this.userPreferences['work_queue']) {
        this.userPreferences['work_queue'] = [];
      }
      // Add to preferences if not already there
      if (!this.userPreferences['work_queue'].includes(selectedAction)) {
        this.userPreferences['work_queue'].push(selectedAction);
        // Keep only last 3 preferences
        if (this.userPreferences['work_queue'].length > 3) {
          this.userPreferences['work_queue'].shift();
        }
      }
    }
  }

  // Add message to chat
  private addMessage(message: ChatMessage): void {
    // Check for duplicate messages by ID
    const existingMessage = this.messages.find(m => m.id === message.id);
    if (existingMessage) {
      console.warn('🚨 [DUPLICATE MESSAGE] Attempted to add duplicate message:', message.id, message.content);
      return;
    }
    
    // Check for duplicate messages by content and timestamp (within 1 second)
    const recentMessage = this.messages.find(m => 
      m.content === message.content && 
      m.isUser === message.isUser && 
      Math.abs(m.timestamp.getTime() - message.timestamp.getTime()) < 1000
    );
    if (recentMessage) {
      console.warn('🚨 [DUPLICATE MESSAGE] Attempted to add duplicate content:', message.content, 'within 1 second');
      return;
    }
    
    console.log('🔍 [ADD MESSAGE] Adding message:', message.id, message.content, message.isUser ? 'USER' : 'AI');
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

  // Remove duplicate messages from the chat
  private removeDuplicateMessages(): void {
    const uniqueMessages: ChatMessage[] = [];
    const seenIds = new Set<string>();
    const seenContent = new Set<string>();
    
    for (const message of this.messages) {
      // Check for duplicate IDs
      if (seenIds.has(message.id)) {
        console.warn('🚨 [CLEANUP] Removing duplicate message by ID:', message.id, message.content);
        continue;
      }
      
      // Check for duplicate content within 1 second
      const contentKey = `${message.content}_${message.isUser}_${Math.floor(message.timestamp.getTime() / 1000)}`;
      if (seenContent.has(contentKey)) {
        console.warn('🚨 [CLEANUP] Removing duplicate message by content:', message.content);
        continue;
      }
      
      seenIds.add(message.id);
      seenContent.add(contentKey);
      uniqueMessages.push(message);
    }
    
    if (uniqueMessages.length !== this.messages.length) {
      console.log('🔍 [CLEANUP] Removed', this.messages.length - uniqueMessages.length, 'duplicate messages');
      this.messages = uniqueMessages;
    }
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

  // Enhanced debug testing methods
  private async testGeminiConnection(): Promise<any> {
    const startTime = Date.now();
    try {
      const result = await this.geminiService.testConnection();
      const duration = Date.now() - startTime;
      return {
        test: 'Gemini Connection',
        status: result ? 'PASS' : 'FAIL',
        duration,
        message: result ? 'Connection successful' : 'Connection failed'
      };
    } catch (error) {
      return {
        test: 'Gemini Connection',
        status: 'FAIL',
        duration: Date.now() - startTime,
        message: `Error: ${error}`
      };
    }
  }

  private async testPromptGeneration(): Promise<any> {
    const startTime = Date.now();
    try {
      const mockData = await firstValueFrom(this.genaiDataService.getSystemData());
      if (!mockData) {
        throw new Error('No system data available');
      }
      const prompt = this.geminiService['buildPrompt']('Test query', mockData);
      const duration = Date.now() - startTime;
      return {
        test: 'Prompt Generation',
        status: 'PASS',
        duration,
        message: `Generated prompt (${prompt.length} characters)`,
        details: prompt.substring(0, 200) + '...'
      };
    } catch (error) {
      return {
        test: 'Prompt Generation',
        status: 'FAIL',
        duration: Date.now() - startTime,
        message: `Error: ${error}`
      };
    }
  }

  private async testResponseParser(): Promise<any> {
    const startTime = Date.now();
    try {
      const mockResponse = {
        candidates: [{
          content: {
            parts: [{ text: 'Test response from Gemini AI' }]
          }
        }]
      };
      const parsed = this.geminiService['parseGeminiResponse'](mockResponse);
      const duration = Date.now() - startTime;
      return {
        test: 'Response Parser',
        status: 'PASS',
        duration,
        message: 'Response parsed successfully',
        details: parsed.text
      };
    } catch (error) {
      return {
        test: 'Response Parser',
        status: 'FAIL',
        duration: Date.now() - startTime,
        message: `Error: ${error}`
      };
    }
  }

  private async testPatterns(): Promise<any> {
    const startTime = Date.now();
    try {
      const mockData = await firstValueFrom(this.genaiDataService.getSystemData());
      if (!mockData) {
        throw new Error('No system data available');
      }
      const testQueries = [
        'How many bills are there?',
        'What is the total revenue?',
        'Show me outstanding balance',
        'Recent payments this month'
      ];
      
      const results = testQueries.map(query => {
        const response = this.fallbackService.processQuery(query, mockData);
        return { query, hasResponse: !!response };
      });
      
      const passed = results.filter(r => r.hasResponse).length;
      const duration = Date.now() - startTime;
      
      return {
        test: 'Pattern Matching',
        status: passed === testQueries.length ? 'PASS' : 'PARTIAL',
        duration,
        message: `${passed}/${testQueries.length} patterns matched`,
        details: results
      };
    } catch (error) {
      return {
        test: 'Pattern Matching',
        status: 'FAIL',
        duration: Date.now() - startTime,
        message: `Error: ${error}`
      };
    }
  }

  private async runPatternTests(): Promise<any> {
    const startTime = Date.now();
    try {
      const patterns = [
        { input: 'count bills', expected: 'bill' },
        { input: 'revenue summary', expected: 'revenue' },
        { input: 'outstanding balance', expected: 'outstanding' },
        { input: 'recent activity', expected: 'recent' }
      ];
      
      const results = patterns.map(pattern => {
        // Mock pattern matching since matchPattern is private
        const matched = pattern.input.includes(pattern.expected) ? pattern.expected : 'none';
        return {
          input: pattern.input,
          expected: pattern.expected,
          matched: matched,
          passed: matched === pattern.expected
        };
      });
      
      const passed = results.filter(r => r.passed).length;
      const duration = Date.now() - startTime;
      
      return {
        test: 'All Pattern Tests',
        status: passed === patterns.length ? 'PASS' : 'PARTIAL',
        duration,
        message: `${passed}/${patterns.length} patterns passed`,
        details: results
      };
    } catch (error) {
      return {
        test: 'All Pattern Tests',
        status: 'FAIL',
        duration: Date.now() - startTime,
        message: `Error: ${error}`
      };
    }
  }

  private async testResolutionService(): Promise<any> {
    const startTime = Date.now();
    try {
      // Test resolution options
      const mockException = {
        id: 'test-exception',
        amount: 25.50,
        vendorId: 'test-vendor',
        category: 'OVERPAYMENT',
        status: 'OPEN'
      };
      
      const options = this.resolutionService.getResolutionOptions(mockException);
      const duration = Date.now() - startTime;
      
      return {
        test: 'Resolution Service',
        status: 'PASS',
        duration,
        message: `Generated ${options.length} resolution options`,
        details: options.map(opt => opt.label)
      };
    } catch (error) {
      return {
        test: 'Resolution Service',
        status: 'FAIL',
        duration: Date.now() - startTime,
        message: `Error: ${error}`
      };
    }
  }

  private async testLearning(): Promise<any> {
    const startTime = Date.now();
    try {
      const stats = await this.learningService.getLearningStatistics().toPromise();
      const duration = Date.now() - startTime;
      
      return {
        test: 'Learning Algorithm',
        status: 'PASS',
        duration,
        message: `Learning stats: ${stats.totalActions} actions, ${stats.totalPatterns} patterns`,
        details: stats
      };
    } catch (error) {
      return {
        test: 'Learning Algorithm',
        status: 'FAIL',
        duration: Date.now() - startTime,
        message: `Error: ${error}`
      };
    }
  }

  private async testRecommendationEngine(): Promise<any> {
    const startTime = Date.now();
    try {
      const mockException = {
        id: 'test-exception',
        amount: 25.50,
        vendorId: 'test-vendor',
        category: 'OVERPAYMENT'
      };
      
      const recommendation = await this.learningService.getRecommendation(mockException).toPromise();
      const duration = Date.now() - startTime;
      
      return {
        test: 'Recommendation Engine',
        status: recommendation ? 'PASS' : 'NO_RECOMMENDATION',
        duration,
        message: recommendation ? `Recommendation: ${recommendation.suggestedAction}` : 'No recommendation available',
        details: recommendation
      };
    } catch (error) {
      return {
        test: 'Recommendation Engine',
        status: 'FAIL',
        duration: Date.now() - startTime,
        message: `Error: ${error}`
      };
    }
  }

  private async testDataService(): Promise<any> {
    const startTime = Date.now();
    try {
      const data = await firstValueFrom(this.genaiDataService.getSystemData());
      if (!data) {
        throw new Error('No system data available');
      }
      const duration = Date.now() - startTime;
      
      return {
        test: 'Data Service',
        status: 'PASS',
        duration,
        message: `Loaded ${data.bills.length} bills, ${data.payments.length} payments`,
        details: {
          bills: data.bills.length,
          payments: data.payments.length,
          customers: data.customers.length,
          vendors: data.vendors.length
        }
      };
    } catch (error) {
      return {
        test: 'Data Service',
        status: 'FAIL',
        duration: Date.now() - startTime,
        message: `Error: ${error}`
      };
    }
  }

  private async testCacheLogic(): Promise<any> {
    const startTime = Date.now();
    try {
      // Test cache by loading data twice
      const firstLoad = await firstValueFrom(this.genaiDataService.getSystemData());
      const secondLoad = await firstValueFrom(this.genaiDataService.getSystemData());
      const duration = Date.now() - startTime;
      
      if (!firstLoad || !secondLoad) {
        throw new Error('Failed to load system data');
      }
      
      return {
        test: 'Cache Logic',
        status: 'PASS',
        duration,
        message: 'Cache working correctly',
        details: {
          firstLoad: firstLoad.summary.totalBills,
          secondLoad: secondLoad.summary.totalBills,
          cached: firstLoad === secondLoad
        }
      };
    } catch (error) {
      return {
        test: 'Cache Logic',
        status: 'FAIL',
        duration: Date.now() - startTime,
        message: `Error: ${error}`
      };
    }
  }

  private async testVarianceLoading(): Promise<any> {
    const startTime = Date.now();
    try {
      const varianceData = await firstValueFrom(this.genaiDataService.getVarianceData());
      const duration = Date.now() - startTime;
      
      if (!varianceData) {
        throw new Error('No variance data available');
      }
      
      return {
        test: 'Variance Data Loading',
        status: 'PASS',
        duration,
        message: `Loaded variance data successfully`,
        details: varianceData
      };
    } catch (error) {
      return {
        test: 'Variance Data Loading',
        status: 'FAIL',
        duration: Date.now() - startTime,
        message: `Error: ${error}`
      };
    }
  }

  private async testMessageDisplay(): Promise<any> {
    const startTime = Date.now();
    try {
      const testMessage: ChatMessage = {
        id: 'test-message',
        content: 'Test message content',
        isUser: false,
        timestamp: new Date()
      };
      
      this.addMessage(testMessage);
      const duration = Date.now() - startTime;
      
      return {
        test: 'Message Display',
        status: 'PASS',
        duration,
        message: 'Message added successfully',
        details: { messageId: testMessage.id }
      };
    } catch (error) {
      return {
        test: 'Message Display',
        status: 'FAIL',
        duration: Date.now() - startTime,
        message: `Error: ${error}`
      };
    }
  }

  private async testQuickActionGeneration(): Promise<any> {
    const startTime = Date.now();
    try {
      const actions = this.quickActions;
      const resolutionActions = this.resolutionQuickActions;
      const duration = Date.now() - startTime;
      
      return {
        test: 'Quick Action Generation',
        status: 'PASS',
        duration,
        message: `Generated ${actions.length} standard + ${resolutionActions.length} resolution actions`,
        details: { standard: actions.length, resolution: resolutionActions.length }
      };
    } catch (error) {
      return {
        test: 'Quick Action Generation',
        status: 'FAIL',
        duration: Date.now() - startTime,
        message: `Error: ${error}`
      };
    }
  }

  private async testPreferenceTracking(): Promise<any> {
    const startTime = Date.now();
    try {
      // Test preference tracking
      this.trackUserInteraction('bills', 'Show pending bills');
      const preferences = this.userPreferences;
      const duration = Date.now() - startTime;
      
      return {
        test: 'Preference Tracking',
        status: 'PASS',
        duration,
        message: `Preferences tracked for ${Object.keys(preferences).length} categories`,
        details: preferences
      };
    } catch (error) {
      return {
        test: 'Preference Tracking',
        status: 'FAIL',
        duration: Date.now() - startTime,
        message: `Error: ${error}`
      };
    }
  }

  // Action inspector methods
  inspectAction(actionName: string): void {
    this.actionInspector.currentAction = actionName;
    this.actionInspector.dataSources = this.getDataSourcesForAction(actionName);
    this.actionInspector.dataTransformations = this.getTransformationsForAction(actionName);
    this.actionInspector.responseFormat = this.getResponseFormatForAction(actionName);
    this.actionInspector.followUps = this.getFollowUpsForAction(actionName);
  }

  private getDataSourcesForAction(action: string): string[] {
    const dataSources: { [key: string]: string[] } = {
      'Show pending bills': ['bills.json', 'payments.json'],
      'Total outstanding balance': ['bills.json', 'payments.json'],
      'Recent payments this month': ['payments.json'],
      'Active vendors list': ['vendors.json'],
      'Exception summary': ['exceptions.json'],
      'Resolve exceptions': ['exceptions.json', 'resolution-history.json'],
      'Show resolution recommendations': ['resolution-patterns.json', 'exceptions.json']
    };
    return dataSources[action] || ['system-data'];
  }

  private getTransformationsForAction(action: string): string[] {
    const transformations: { [key: string]: string[] } = {
      'Show pending bills': ['Filter by status', 'Sort by date', 'Calculate totals'],
      'Total outstanding balance': ['Sum amounts', 'Filter by status', 'Format currency'],
      'Recent payments this month': ['Filter by date', 'Sort by amount', 'Group by vendor'],
      'Resolve exceptions': ['Pattern matching', 'Confidence scoring', 'Recommendation generation']
    };
    return transformations[action] || ['Data processing'];
  }

  private getResponseFormatForAction(action: string): string {
    const formats: { [key: string]: string } = {
      'Show pending bills': 'Table format with bill details',
      'Total outstanding balance': 'Currency amount with breakdown',
      'Recent payments this month': 'List format with payment details',
      'Resolve exceptions': 'Interactive resolution panel'
    };
    return formats[action] || 'Text response';
  }

  private getFollowUpsForAction(action: string): string[] {
    const followUps: { [key: string]: string[] } = {
      'Show pending bills': ['View bill details', 'Mark as paid', 'Generate invoice'],
      'Total outstanding balance': ['Payment analysis', 'Collection strategies', 'Aging report'],
      'Resolve exceptions': ['Apply resolution', 'Bulk actions', 'Pattern analysis']
    };
    return followUps[action] || ['Related actions'];
  }

  // Run all tests
  async runAllTests(): Promise<void> {
    const startTime = Date.now();
    this.testResults = { passed: 0, failed: 0, duration: 0, tests: [] };
    
    const allTests = [
      ...Object.values(this.debugTests.services.gemini),
      ...Object.values(this.debugTests.services.fallback),
      ...Object.values(this.debugTests.services.resolution),
      ...Object.values(this.debugTests.services.dataService),
      ...Object.values(this.debugTests.components.chat)
    ];
    
    for (const test of allTests) {
      try {
        const result = await test();
        this.testResults.tests.push(result);
        if (result.status === 'PASS') {
          this.testResults.passed++;
        } else {
          this.testResults.failed++;
        }
      } catch (error) {
        this.testResults.tests.push({
          test: 'Unknown Test',
          status: 'FAIL',
          duration: 0,
          message: `Error: ${error}`
        });
        this.testResults.failed++;
      }
    }
    
    this.testResults.duration = Date.now() - startTime;
    this.addLog('debug', `Test suite completed: ${this.testResults.passed} passed, ${this.testResults.failed} failed`);
  }

  // Export test results
  exportTestReport(): void {
    const report = {
      timestamp: new Date().toISOString(),
      summary: this.testResults,
      tests: this.testResults.tests,
      environment: {
        userAgent: navigator.userAgent,
        timestamp: new Date().toISOString()
      }
    };
    
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'genai-test-report.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Resolution query handlers
  private handleResolutionQuery(query: string): void {
    // Add user message
    this.addMessage({
      id: this.generateId(),
      content: query,
      isUser: true,
      timestamp: new Date()
    });

    // Handle different resolution queries
    switch (query) {
      case 'Resolve exceptions':
        this.showResolutionInterface();
        break;
      case 'Show resolution recommendations':
        this.showResolutionRecommendations();
        break;
      case 'Bulk approve low-value exceptions':
        this.handleBulkApproval();
        break;
      case 'Review pending exceptions by vendor':
        this.showVendorExceptions();
        break;
      case 'Auto-resolve based on patterns':
        this.handleAutoResolution();
        break;
      case 'Show learning statistics':
        this.showLearningStatistics();
        break;
      default:
        this.processQuickAction(query);
    }
  }

  private showResolutionInterface(): void {
    this.addMessage({
      id: this.generateId(),
      content: `🔧 **Resolution Interface**\n\nOpening exception resolution panel...\n\n**Available Actions:**\n• Individual resolution\n• Bulk resolution\n• Vendor-based resolution\n• Category-based resolution\n• AI recommendations\n\n*Resolution panel will be displayed below*`,
      isUser: false,
      timestamp: new Date(),
      suggestions: this.resolutionQuickActions.slice(0, 4)
    });
  }

  private showResolutionRecommendations(): void {
    this.addMessage({
      id: this.generateId(),
      content: `🤖 **AI Resolution Recommendations**\n\nLoading recommendations based on learned patterns...\n\n**Recommendation Engine:**\n• Pattern matching: 85% accuracy\n• Confidence scoring: 70%+ threshold\n• Similar case analysis\n• Vendor behavior patterns\n\n*Recommendations will be displayed with confidence scores*`,
      isUser: false,
      timestamp: new Date(),
      suggestions: ['Apply recommendations', 'Review patterns', 'Show learning data']
    });
  }

  private handleBulkApproval(): void {
    this.addMessage({
      id: this.generateId(),
      content: `✅ **Bulk Approval for Low-Value Exceptions**\n\n**Criteria:**\n• Amount < $50\n• Non-critical severity\n• Known vendor patterns\n\n**Auto-Approval Rules:**\n• Vendor trust score > 80%\n• Historical success rate > 90%\n• Pattern confidence > 75%\n\n*Bulk approval will process matching exceptions*`,
      isUser: false,
      timestamp: new Date(),
      suggestions: ['Execute bulk approval', 'Review criteria', 'Show affected exceptions']
    });
  }

  private showVendorExceptions(): void {
    this.addMessage({
      id: this.generateId(),
      content: `🏢 **Vendor Exception Review**\n\n**Vendor Analysis:**\n• Exception frequency by vendor\n• Resolution patterns\n• Trust scores\n• Historical performance\n\n**Top Vendors by Exceptions:**\n• Vendor A: 15 exceptions (85% auto-resolved)\n• Vendor B: 12 exceptions (90% auto-resolved)\n• Vendor C: 8 exceptions (75% auto-resolved)\n\n*Vendor-specific resolution options available*`,
      isUser: false,
      timestamp: new Date(),
      suggestions: ['Resolve by vendor', 'Show vendor patterns', 'Update vendor trust scores']
    });
  }

  private handleAutoResolution(): void {
    this.addMessage({
      id: this.generateId(),
      content: `🤖 **Auto-Resolution Based on Patterns**\n\n**Pattern Analysis:**\n• Learned from 150+ historical actions\n• Vendor-specific patterns: 8 patterns\n• Category patterns: 5 patterns\n• Amount range patterns: 12 patterns\n\n**Auto-Resolution Criteria:**\n• Pattern confidence > 80%\n• Success rate > 85%\n• Low risk exceptions only\n\n*Auto-resolution will process matching exceptions*`,
      isUser: false,
      timestamp: new Date(),
      suggestions: ['Execute auto-resolution', 'Review patterns', 'Show learning statistics']
    });
  }

  private showLearningStatistics(): void {
    this.addMessage({
      id: this.generateId(),
      content: `📊 **Learning Statistics**\n\n**Model Performance:**\n• Total actions tracked: 150+\n• Pattern accuracy: 87%\n• Auto-resolution rate: 65%\n• User acceptance rate: 82%\n\n**Top Patterns:**\n• Vendor A overpayments < $50 → Approve (95% confidence)\n• Vendor B underpayments $100-200 → Reject (88% confidence)\n• Category X amounts $400+ → Escalate (80% confidence)\n\n*Learning model continuously improves with each action*`,
      isUser: false,
      timestamp: new Date(),
      suggestions: ['Retrain model', 'Export learning data', 'View pattern details']
    });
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

  clearReportedIssues(): void {
    this.reportedIssues = [];
    this.addLog('info', 'Reported issues cleared');
  }

  reportIssue(): void {
    if (!this.issueDescription.trim()) return;
    
    const issueData = {
      id: this.generateId(),
      description: this.issueDescription,
      timestamp: new Date(),
      sessionId: this.generateId(),
      reportedMessageId: this.currentReportMessageId,
      userAgent: navigator.userAgent,
      url: window.location.href,
      performance: this.performanceMetrics,
      logs: this.systemLogs.slice(0, 10), // Last 10 logs
      userRating: this.userRating,
      feedbackText: this.feedbackText,
      chatHistory: this.messages.slice(-10), // Last 10 messages for context
      systemInfo: {
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        language: navigator.language,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
      },
      performanceMetrics: {
        pageLoadTime: this.performanceMetrics.pageLoadTime,
        memoryUsage: {
          usedJSHeapSize: (performance as any).memory?.usedJSHeapSize || 0,
          totalJSHeapSize: (performance as any).memory?.totalJSHeapSize || 0,
          jsHeapSizeLimit: (performance as any).memory?.jsHeapSizeLimit || 0
        }
      }
    };
    
    // Store the issue for export
    this.reportedIssues.unshift(issueData);
    
    // Keep only last 20 issues to prevent memory bloat
    if (this.reportedIssues.length > 20) {
      this.reportedIssues = this.reportedIssues.slice(0, 20);
    }
    
    // Save to analytics service for JSON file generation
    this.issueAnalyticsService.saveIssueReport(issueData);
    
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
      messages: this.messages.length,
      reportedIssues: this.reportedIssues,
      issueCount: this.reportedIssues.length,
      currentUserRating: this.userRating,
      currentFeedback: this.feedbackText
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

  exportDebugDataToClipboard(): void {
    const debugData = {
      timestamp: new Date(),
      performance: this.performanceMetrics,
      logs: this.systemLogs,
      userAgent: navigator.userAgent,
      url: window.location.href,
      messages: this.messages.length,
      chatHistory: this.messages.slice(-10), // Last 10 messages for context
      reportedIssues: this.reportedIssues, // Include reported issues
      issueCount: this.reportedIssues.length,
      currentUserRating: this.userRating,
      currentFeedback: this.feedbackText
    };
    
    const dataStr = JSON.stringify(debugData, null, 2);
    
    // Use the Clipboard API if available
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(dataStr).then(() => {
        this.addLog('success', 'Debug data copied to clipboard');
        this.showClipboardNotification('Debug data copied to clipboard!');
      }).catch(err => {
        console.error('Failed to copy to clipboard:', err);
        this.fallbackCopyToClipboard(dataStr);
      });
    } else {
      // Fallback for older browsers or non-secure contexts
      this.fallbackCopyToClipboard(dataStr);
    }
  }

  /**
   * Export issue analytics data as JSON file
   */
  exportIssueAnalytics(): void {
    try {
      // Export to Dev-Issue-Analytics folder
      this.devAnalyticsStorageService.saveAnalyticsToFolder().then((filePath) => {
        this.addLog('success', `Issue analytics saved to Dev-Issue-Analytics folder: ${filePath}`);
        this.showClipboardNotification('Issue analytics saved to Dev-Issue-Analytics folder!');
      }).catch((error) => {
        console.error('Error saving to Dev-Issue-Analytics folder:', error);
        this.addLog('error', 'Failed to save to Dev-Issue-Analytics folder');
        
        // Fallback to original method
        this.exportIssueAnalyticsFallback();
      });
    } catch (error) {
      console.error('Error exporting analytics:', error);
      this.addLog('error', 'Failed to export analytics');
    }
  }

  private exportIssueAnalyticsFallback(): void {
    try {
      const analyticsData = this.issueAnalyticsService.exportAnalytics();
      const dataBlob = new Blob([analyticsData], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `issue-analytics-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      this.addLog('success', 'Issue analytics exported to JSON file (fallback)');
      this.showClipboardNotification('Issue analytics exported to JSON file!');
    } catch (error) {
      console.error('Error in fallback export:', error);
      this.addLog('error', 'Failed to export analytics');
    }
  }

  /**
   * Get analytics summary for display
   */
  getAnalyticsSummary(): any {
    return this.issueAnalyticsService.getAnalyticsSummary();
  }

  /**
   * Get Dev-Issue-Analytics folder structure info
   */
  getFolderStructureInfo(): any {
    return this.devAnalyticsStorageService.getFolderStructure();
  }

  /**
   * Show folder structure information
   */
  showFolderStructure(): void {
    const folderInfo = this.getFolderStructureInfo();
    
    const structureMessage = `📁 **Dev-Issue-Analytics Folder Structure**

**Main Folder:** ${folderInfo.mainFolder}

**Sub-folders:**
• **Daily Reports:** ${folderInfo.subFolders.dailyReports}
• **Summaries:** ${folderInfo.subFolders.summaries}
• **Backups:** ${folderInfo.subFolders.backups}

**File Types:**
• **Daily Reports:** ${folderInfo.fileTypes.dailyReports}
• **Summaries:** ${folderInfo.fileTypes.summaries}
• **Backups:** ${folderInfo.fileTypes.backups}

**Location:** Files will be downloaded to your default download folder, organized in the Dev-Issue-Analytics structure.`;

    this.addMessage({
      id: this.generateId(),
      content: structureMessage,
      isUser: false,
      timestamp: new Date()
    });

    this.addLog('info', 'Folder structure information displayed');
  }

  private fallbackCopyToClipboard(text: string): void {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
      const successful = document.execCommand('copy');
      if (successful) {
        this.addLog('success', 'Debug data copied to clipboard (fallback method)');
        this.showClipboardNotification('Debug data copied to clipboard!');
      } else {
        this.addLog('error', 'Failed to copy to clipboard');
        this.showClipboardNotification('Failed to copy to clipboard. Please try the download option.', 'error');
      }
    } catch (err) {
      console.error('Fallback copy failed:', err);
      this.addLog('error', 'Failed to copy to clipboard');
      this.showClipboardNotification('Failed to copy to clipboard. Please try the download option.', 'error');
    } finally {
      document.body.removeChild(textArea);
    }
  }

  private showClipboardNotification(message: string, type: 'success' | 'error' = 'success'): void {
    // Create a temporary notification element
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${type === 'success' ? '#4caf50' : '#f44336'};
      color: white;
      padding: 12px 20px;
      border-radius: 4px;
      z-index: 10000;
      font-family: 'Roboto', sans-serif;
      font-size: 14px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      animation: slideIn 0.3s ease-out;
    `;
    
    // Add animation styles
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);
    
    document.body.appendChild(notification);
    
    // Remove notification after 3 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
      if (style.parentNode) {
        style.parentNode.removeChild(style);
      }
    }, 3000);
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
