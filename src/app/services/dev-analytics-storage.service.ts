import { Injectable } from '@angular/core';
import { IssueAnalyticsService, AnalyticsData } from './issue-analytics.service';

@Injectable({
  providedIn: 'root'
})
export class DevAnalyticsStorageService {
  private readonly ANALYTICS_FOLDER = 'Dev-Issue-Analytics';
  private readonly DAILY_REPORTS_FOLDER = 'daily-reports';
  private readonly SUMMARIES_FOLDER = 'summaries';
  private readonly BACKUPS_FOLDER = 'backups';

  constructor(private issueAnalyticsService: IssueAnalyticsService) {}

  /**
   * Save analytics data to Dev-Issue-Analytics folder
   */
  async saveAnalyticsToFolder(): Promise<string> {
    try {
      const analyticsData = this.issueAnalyticsService.getAnalyticsSummary();
      const timestamp = new Date();
      const dateStr = timestamp.toISOString().split('T')[0];
      const timeStr = timestamp.toISOString().split('T')[1].split('.')[0].replace(/:/g, '-');
      
      // Create daily report
      const dailyReport = {
        date: dateStr,
        timestamp: timestamp.toISOString(),
        analytics: analyticsData,
        summary: this.generateDailySummary(analyticsData)
      };
      
      // Save daily report
      const dailyReportPath = await this.saveToFile(
        `${this.ANALYTICS_FOLDER}/${this.DAILY_REPORTS_FOLDER}/daily-report-${dateStr}-${timeStr}.json`,
        dailyReport
      );
      
      // Save summary
      const summaryPath = await this.saveToFile(
        `${this.ANALYTICS_FOLDER}/${this.SUMMARIES_FOLDER}/summary-${dateStr}.json`,
        this.generateSummaryReport(analyticsData)
      );
      
      // Create backup if it's a new day
      await this.createBackupIfNeeded(analyticsData, dateStr);
      
      console.log('📊 Analytics saved to Dev-Issue-Analytics folder');
      console.log('📁 Daily Report:', dailyReportPath);
      console.log('📁 Summary:', summaryPath);
      
      return dailyReportPath;
    } catch (error) {
      console.error('Error saving analytics to folder:', error);
      throw error;
    }
  }

  /**
   * Save analytics data to a specific file
   */
  private async saveToFile(filePath: string, data: any): Promise<string> {
    try {
      const jsonData = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      // Create download link
      const link = document.createElement('a');
      link.href = url;
      link.download = filePath.split('/').pop() || 'analytics.json';
      link.style.display = 'none';
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      return filePath;
    } catch (error) {
      console.error('Error saving file:', error);
      throw error;
    }
  }

  /**
   * Generate daily summary
   */
  private generateDailySummary(analytics: AnalyticsData): any {
    const today = new Date().toISOString().split('T')[0];
    const todayIssues = analytics.recentIssues.filter(issue => 
      issue.timestamp.startsWith(today)
    );
    
    return {
      date: today,
      totalIssuesToday: todayIssues.length,
      issuesByTypeToday: this.categorizeIssuesByType(todayIssues),
      issuesBySourceToday: this.categorizeIssuesBySource(todayIssues),
      averageResponseTimeToday: this.calculateAverageResponseTime(todayIssues),
      topIssuesToday: this.getTopIssues(todayIssues, 5),
      performanceIssuesToday: todayIssues.filter(issue => 
        issue.context.responseTime > 5000
      ).length
    };
  }

  /**
   * Generate summary report
   */
  private generateSummaryReport(analytics: AnalyticsData): any {
    return {
      generatedAt: new Date().toISOString(),
      totalIssues: analytics.totalIssues,
      issuesByType: analytics.issuesByType,
      issuesBySource: analytics.issuesBySource,
      issuesByRating: analytics.issuesByRating,
      systemStats: analytics.systemStats,
      recentIssues: analytics.recentIssues.slice(0, 50), // Last 50 issues
      trends: this.calculateTrends(analytics),
      recommendations: this.generateRecommendations(analytics)
    };
  }

  /**
   * Create backup if it's a new day
   */
  private async createBackupIfNeeded(analytics: AnalyticsData, dateStr: string): Promise<void> {
    try {
      // Check if backup for today already exists
      const backupExists = localStorage.getItem(`backup_${dateStr}`);
      
      if (!backupExists) {
        const backupData = {
          date: dateStr,
          timestamp: new Date().toISOString(),
          analytics: analytics,
          backupType: 'daily'
        };
        
        await this.saveToFile(
          `${this.ANALYTICS_FOLDER}/${this.BACKUPS_FOLDER}/backup-${dateStr}.json`,
          backupData
        );
        
        localStorage.setItem(`backup_${dateStr}`, 'true');
        console.log('📦 Daily backup created');
      }
    } catch (error) {
      console.error('Error creating backup:', error);
    }
  }

  /**
   * Categorize issues by type
   */
  private categorizeIssuesByType(issues: any[]): { [key: string]: number } {
    const categories: { [key: string]: number } = {};
    
    issues.forEach(issue => {
      const category = this.categorizeIssue(issue.issueDescription);
      categories[category] = (categories[category] || 0) + 1;
    });
    
    return categories;
  }

  /**
   * Categorize issues by source
   */
  private categorizeIssuesBySource(issues: any[]): { [key: string]: number } {
    const sources: { [key: string]: number } = {};
    
    issues.forEach(issue => {
      const source = issue.context?.responseSource || 'unknown';
      sources[source] = (sources[source] || 0) + 1;
    });
    
    return sources;
  }

  /**
   * Calculate average response time
   */
  private calculateAverageResponseTime(issues: any[]): number {
    const responseTimes = issues
      .map(issue => issue.context?.responseTime || 0)
      .filter(time => time > 0);
    
    if (responseTimes.length === 0) return 0;
    
    return responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
  }

  /**
   * Get top issues
   */
  private getTopIssues(issues: any[], limit: number): any[] {
    return issues
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit)
      .map(issue => ({
        id: issue.id,
        description: issue.issueDescription,
        timestamp: issue.timestamp,
        source: issue.context?.responseSource,
        responseTime: issue.context?.responseTime
      }));
  }

  /**
   * Calculate trends
   */
  private calculateTrends(analytics: AnalyticsData): any {
    const last7Days = analytics.recentIssues
      .filter(issue => {
        const issueDate = new Date(issue.timestamp);
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return issueDate >= weekAgo;
      });
    
    const last30Days = analytics.recentIssues
      .filter(issue => {
        const issueDate = new Date(issue.timestamp);
        const monthAgo = new Date();
        monthAgo.setDate(monthAgo.getDate() - 30);
        return issueDate >= monthAgo;
      });
    
    return {
      issuesLast7Days: last7Days.length,
      issuesLast30Days: last30Days.length,
      averageIssuesPerDay: last30Days.length / 30,
      trendDirection: this.calculateTrendDirection(last7Days, last30Days)
    };
  }

  /**
   * Calculate trend direction
   */
  private calculateTrendDirection(last7Days: any[], last30Days: any[]): string {
    const recentAvg = last7Days.length / 7;
    const olderAvg = (last30Days.length - last7Days.length) / 23;
    
    if (recentAvg > olderAvg * 1.2) return 'increasing';
    if (recentAvg < olderAvg * 0.8) return 'decreasing';
    return 'stable';
  }

  /**
   * Generate recommendations
   */
  private generateRecommendations(analytics: AnalyticsData): string[] {
    const recommendations: string[] = [];
    
    // Check for high error rates
    const errorRate = (analytics.issuesByType['System Error'] || 0) / analytics.totalIssues;
    if (errorRate > 0.3) {
      recommendations.push('High system error rate detected. Review error handling and system stability.');
    }
    
    // Check for performance issues
    if (analytics.systemStats.performanceIssues > 5) {
      recommendations.push('Multiple performance issues detected. Consider optimizing response times.');
    }
    
    // Check for blank response issues
    if ((analytics.issuesByType['Blank Response'] || 0) > 3) {
      recommendations.push('Frequent blank responses. Review response formatting and error handling.');
    }
    
    // Check for low user ratings
    const lowRatings = (analytics.issuesByRating['1'] || 0) + (analytics.issuesByRating['2'] || 0);
    if (lowRatings > analytics.totalIssues * 0.4) {
      recommendations.push('High number of low user ratings. Review response quality and user experience.');
    }
    
    return recommendations;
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
   * Get folder structure info
   */
  getFolderStructure(): any {
    return {
      mainFolder: this.ANALYTICS_FOLDER,
      subFolders: {
        dailyReports: `${this.ANALYTICS_FOLDER}/${this.DAILY_REPORTS_FOLDER}`,
        summaries: `${this.ANALYTICS_FOLDER}/${this.SUMMARIES_FOLDER}`,
        backups: `${this.ANALYTICS_FOLDER}/${this.BACKUPS_FOLDER}`
      },
      fileTypes: {
        dailyReports: 'daily-report-YYYY-MM-DD-HH-MM-SS.json',
        summaries: 'summary-YYYY-MM-DD.json',
        backups: 'backup-YYYY-MM-DD.json'
      }
    };
  }
}
