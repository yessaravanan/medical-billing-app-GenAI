import { Injectable } from '@angular/core';

export interface IssueReport {
  id: string;
  timestamp: string;
  sessionId: string;
  messageId: string;
  issueDescription: string;
  userRating?: number;
  feedback?: 'thumbs_up' | 'thumbs_down';
  reportedAt: string;
  chatHistory: any[];
  systemInfo: {
    userAgent: string;
    platform: string;
    language: string;
    timezone: string;
  };
  performanceMetrics: {
    pageLoadTime: number;
    memoryUsage: {
      usedJSHeapSize: number;
      totalJSHeapSize: number;
      jsHeapSizeLimit: number;
    };
  };
  context: {
    currentQuery: string;
    responseSource: 'fallback' | 'gemini' | 'test';
    responseTime: number;
    dataSource: string[];
    confidence: number;
  };
}

export interface AnalyticsData {
  totalIssues: number;
  issuesByType: { [key: string]: number };
  issuesBySource: { [key: string]: number };
  issuesByRating: { [key: string]: number };
  recentIssues: IssueReport[];
  systemStats: {
    averageResponseTime: number;
    mostCommonIssues: string[];
    performanceIssues: number;
  };
  lastUpdated: string;
}

@Injectable({
  providedIn: 'root'
})
export class IssueAnalyticsService {
  private readonly STORAGE_KEY = 'issue_analytics';
  private readonly MAX_ISSUES = 1000; // Keep last 1000 issues for performance

  constructor() {}

  /**
   * Save issue report to analytics
   */
  saveIssueReport(issueData: any): void {
    try {
      const issueReport: IssueReport = this.formatIssueReport(issueData);
      const analytics = this.loadAnalytics();
      
      // Add new issue
      analytics.recentIssues.unshift(issueReport);
      
      // Keep only the most recent issues
      if (analytics.recentIssues.length > this.MAX_ISSUES) {
        analytics.recentIssues = analytics.recentIssues.slice(0, this.MAX_ISSUES);
      }
      
      // Update analytics
      this.updateAnalytics(analytics, issueReport);
      
      // Save to localStorage
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(analytics));
      
      // Also save to JSON file (for development analytics)
      this.saveToJsonFile(analytics);
      
      console.log('📊 Issue analytics updated:', issueReport.id);
    } catch (error) {
      console.error('Error saving issue analytics:', error);
    }
  }

  /**
   * Load analytics data
   */
  loadAnalytics(): AnalyticsData {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
    
    // Return empty analytics if no data
    return {
      totalIssues: 0,
      issuesByType: {},
      issuesBySource: {},
      issuesByRating: {},
      recentIssues: [],
      systemStats: {
        averageResponseTime: 0,
        mostCommonIssues: [],
        performanceIssues: 0
      },
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * Get analytics summary
   */
  getAnalyticsSummary(): AnalyticsData {
    return this.loadAnalytics();
  }

  /**
   * Export analytics data for developer use
   */
  exportAnalytics(): string {
    const analytics = this.loadAnalytics();
    return JSON.stringify(analytics, null, 2);
  }

  /**
   * Clear analytics data
   */
  clearAnalytics(): void {
    localStorage.removeItem(this.STORAGE_KEY);
    console.log('📊 Analytics data cleared');
  }

  /**
   * Format issue report from chat data
   */
  private formatIssueReport(issueData: any): IssueReport {
    return {
      id: this.generateId(),
      timestamp: issueData.timestamp || new Date().toISOString(),
      sessionId: issueData.sessionId || 'unknown',
      messageId: issueData.reportedMessageId || 'unknown',
      issueDescription: issueData.description || 'No description provided',
      userRating: issueData.userRating || 0,
      feedback: issueData.feedback || null,
      reportedAt: issueData.reportedAt || new Date().toISOString(),
      chatHistory: issueData.chatHistory || [],
      systemInfo: issueData.systemInfo || {
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        language: navigator.language,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
      },
      performanceMetrics: issueData.performanceMetrics || {
        pageLoadTime: 0,
        memoryUsage: {
          usedJSHeapSize: 0,
          totalJSHeapSize: 0,
          jsHeapSizeLimit: 0
        }
      },
      context: {
        currentQuery: this.extractCurrentQuery(issueData.chatHistory),
        responseSource: this.determineResponseSource(issueData.chatHistory),
        responseTime: this.calculateResponseTime(issueData.chatHistory),
        dataSource: this.extractDataSources(issueData.chatHistory),
        confidence: this.extractConfidence(issueData.chatHistory)
      }
    };
  }

  /**
   * Update analytics with new issue
   */
  private updateAnalytics(analytics: AnalyticsData, issue: IssueReport): void {
    analytics.totalIssues++;
    analytics.lastUpdated = new Date().toISOString();
    
    // Update issue type categorization
    const issueType = this.categorizeIssue(issue.issueDescription);
    analytics.issuesByType[issueType] = (analytics.issuesByType[issueType] || 0) + 1;
    
    // Update source categorization
    const source = issue.context.responseSource;
    analytics.issuesBySource[source] = (analytics.issuesBySource[source] || 0) + 1;
    
    // Update rating categorization
    if (issue.userRating) {
      const rating = issue.userRating.toString();
      analytics.issuesByRating[rating] = (analytics.issuesByRating[rating] || 0) + 1;
    }
    
    // Update system stats
    this.updateSystemStats(analytics, issue);
  }

  /**
   * Categorize issue by description
   */
  private categorizeIssue(description: string): string {
    const desc = description.toLowerCase();
    
    if (desc.includes('blank') || desc.includes('empty') || desc.includes('no response')) {
      return 'Blank Response';
    }
    if (desc.includes('error') || desc.includes('failed') || desc.includes('exception')) {
      return 'System Error';
    }
    if (desc.includes('slow') || desc.includes('timeout') || desc.includes('loading')) {
      return 'Performance Issue';
    }
    if (desc.includes('wrong') || desc.includes('incorrect') || desc.includes('inaccurate')) {
      return 'Data Accuracy';
    }
    if (desc.includes('format') || desc.includes('table') || desc.includes('display')) {
      return 'Display Format';
    }
    if (desc.includes('generic') || desc.includes('unhelpful')) {
      return 'Response Quality';
    }
    
    return 'Other';
  }

  /**
   * Update system statistics
   */
  private updateSystemStats(analytics: AnalyticsData, issue: IssueReport): void {
    // Calculate average response time
    const responseTimes = analytics.recentIssues
      .map(i => i.context.responseTime)
      .filter(t => t > 0);
    
    if (responseTimes.length > 0) {
      analytics.systemStats.averageResponseTime = 
        responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
    }
    
    // Count performance issues
    analytics.systemStats.performanceIssues = analytics.recentIssues
      .filter(i => i.context.responseTime > 5000 || 
                  i.performanceMetrics.memoryUsage.usedJSHeapSize > 100000000)
      .length;
    
    // Get most common issues
    const issueTypes = analytics.recentIssues
      .map(i => this.categorizeIssue(i.issueDescription));
    
    const issueCounts = issueTypes.reduce((acc, type) => {
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });
    
    analytics.systemStats.mostCommonIssues = Object.entries(issueCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([type]) => type);
  }

  /**
   * Extract current query from chat history
   */
  private extractCurrentQuery(chatHistory: any[]): string {
    const lastUserMessage = chatHistory
      .filter(msg => msg.isUser)
      .pop();
    return lastUserMessage?.content || 'Unknown';
  }

  /**
   * Determine response source from chat history
   */
  private determineResponseSource(chatHistory: any[]): 'fallback' | 'gemini' | 'test' {
    const lastResponse = chatHistory
      .filter(msg => !msg.isUser)
      .pop();
    
    if (!lastResponse) return 'fallback';
    
    if (lastResponse.content.includes('🧪 Test Mode')) return 'test';
    if (lastResponse.content.includes('🟢 Gemini AI')) return 'gemini';
    if (lastResponse.content.includes('🔵 Fallback Service')) return 'fallback';
    
    return 'fallback';
  }

  /**
   * Calculate response time from chat history
   */
  private calculateResponseTime(chatHistory: any[]): number {
    if (chatHistory.length < 2) return 0;
    
    const lastUserMessage = chatHistory
      .filter(msg => msg.isUser)
      .pop();
    const lastResponse = chatHistory
      .filter(msg => !msg.isUser)
      .pop();
    
    if (!lastUserMessage || !lastResponse) return 0;
    
    const userTime = new Date(lastUserMessage.timestamp).getTime();
    const responseTime = new Date(lastResponse.timestamp).getTime();
    
    return responseTime - userTime;
  }

  /**
   * Extract data sources from chat history
   */
  private extractDataSources(chatHistory: any[]): string[] {
    const lastResponse = chatHistory
      .filter(msg => !msg.isUser)
      .pop();
    
    return lastResponse?.dataSources || [];
  }

  /**
   * Extract confidence from chat history
   */
  private extractConfidence(chatHistory: any[]): number {
    const lastResponse = chatHistory
      .filter(msg => !msg.isUser)
      .pop();
    
    return lastResponse?.confidence || 0;
  }

  /**
   * Save analytics to JSON file (for development)
   */
  private saveToJsonFile(analytics: AnalyticsData): void {
    try {
      // Create a downloadable JSON file
      const dataStr = JSON.stringify(analytics, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      
      // Create download link
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `issue-analytics-${new Date().toISOString().split('T')[0]}.json`;
      
      // Trigger download (this will be called when user clicks export)
      // For now, we'll store the URL for later use
      (window as any).issueAnalyticsDownloadUrl = url;
      
      console.log('📊 Analytics data prepared for download');
    } catch (error) {
      console.error('Error saving analytics to file:', error);
    }
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return 'issue_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }
}
