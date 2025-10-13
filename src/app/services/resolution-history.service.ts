import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { 
  ResolutionAction, 
  ResolutionStatistics, 
  ResolutionFilter,
  VendorResolutionStats,
  CategoryResolutionStats,
  ResolutionHistory
} from '../models/resolution.model';

@Injectable({
  providedIn: 'root'
})
export class ResolutionHistoryService {
  private readonly HISTORY_KEY = 'genai-resolution-history';
  private readonly MAX_HISTORY_ENTRIES = 1000;

  constructor() {}

  /**
   * Save resolution action to history
   */
  saveResolutionAction(action: ResolutionAction): Observable<void> {
    return new Observable(observer => {
      try {
        const history = this.getHistory();
        
        const historyEntry: ResolutionHistory = {
          id: this.generateId(),
          exceptionId: action.exceptionId,
          action,
          context: {
            vendorId: action.vendorId,
            category: action.category,
            amount: action.amount
          },
          timestamp: new Date(),
          success: true
        };
        
        history.push(historyEntry);
        
        // Keep only recent entries
        if (history.length > this.MAX_HISTORY_ENTRIES) {
          history.splice(0, history.length - this.MAX_HISTORY_ENTRIES);
        }
        
        this.saveHistory(history);
        observer.next();
        observer.complete();
      } catch (error) {
        observer.error(error);
      }
    });
  }

  /**
   * Get resolution history with filters
   */
  getResolutionHistory(filters?: ResolutionFilter): Observable<ResolutionAction[]> {
    return new Observable(observer => {
      try {
        const history = this.getHistory();
        const actions = history.map(entry => entry.action);
        
        // Apply filters
        let filteredActions = actions;
        if (filters) {
          filteredActions = actions.filter(action => {
            if (filters.actionType && action.action !== filters.actionType) return false;
            if (filters.userId && action.userId !== filters.userId) return false;
            if (filters.vendorId && action.vendorId !== filters.vendorId) return false;
            if (filters.category && action.category !== filters.category) return false;
            if (filters.dateRange) {
              const actionDate = new Date(action.timestamp);
              if (actionDate < filters.dateRange.start || actionDate > filters.dateRange.end) return false;
            }
            return true;
          });
        }
        
        observer.next(filteredActions);
        observer.complete();
      } catch (error) {
        observer.error(error);
      }
    });
  }

  /**
   * Export learning data in JSON format
   */
  exportLearningData(format: 'json' | 'csv' = 'json'): void {
    try {
      const history = this.getHistory();
      const statistics = this.calculateStatistics(history);
      
      if (format === 'json') {
        this.downloadJSON({
          exportDate: new Date().toISOString(),
          version: '1.0',
          totalEntries: history.length,
          statistics,
          history: history.map(entry => ({
            ...entry,
            timestamp: entry.timestamp.toISOString()
          }))
        }, 'resolution-history-export.json');
      } else {
        this.downloadCSV(history, 'resolution-history-export.csv');
      }
    } catch (error) {
      console.error('Failed to export learning data:', error);
    }
  }

  /**
   * Clear resolution history
   */
  clearHistory(): Observable<void> {
    return new Observable(observer => {
      try {
        localStorage.removeItem(this.HISTORY_KEY);
        observer.next();
        observer.complete();
      } catch (error) {
        observer.error(error);
      }
    });
  }

  /**
   * Get resolution statistics
   */
  getStatistics(): Observable<ResolutionStatistics> {
    return new Observable(observer => {
      try {
        const history = this.getHistory();
        const statistics = this.calculateStatistics(history);
        observer.next(statistics);
        observer.complete();
      } catch (error) {
        observer.error(error);
      }
    });
  }

  /**
   * Get recent resolution activity
   */
  getRecentActivity(limit: number = 10): Observable<ResolutionAction[]> {
    return new Observable(observer => {
      try {
        const history = this.getHistory();
        const recentActions = history
          .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
          .slice(0, limit)
          .map(entry => entry.action);
        
        observer.next(recentActions);
        observer.complete();
      } catch (error) {
        observer.error(error);
      }
    });
  }

  /**
   * Get vendor breakdown statistics
   */
  getVendorBreakdown(): Observable<VendorResolutionStats[]> {
    return new Observable(observer => {
      try {
        const history = this.getHistory();
        const vendorMap = new Map<string, VendorResolutionStats>();
        
        history.forEach(entry => {
          const vendorId = entry.action.vendorId || 'unknown';
          const vendorName = this.getVendorName(vendorId);
          
          if (!vendorMap.has(vendorId)) {
            vendorMap.set(vendorId, {
              vendorId,
              vendorName,
              totalResolutions: 0,
              autoResolutions: 0,
              successRate: 0,
              averageConfidence: 0
            });
          }
          
          const stats = vendorMap.get(vendorId)!;
          stats.totalResolutions++;
          
          if (entry.action.isAutoApplied) {
            stats.autoResolutions++;
          }
          
          if (entry.action.confidence) {
            stats.averageConfidence = (stats.averageConfidence + entry.action.confidence) / 2;
          }
        });
        
        // Calculate success rates
        vendorMap.forEach(stats => {
          stats.successRate = stats.autoResolutions / stats.totalResolutions;
        });
        
        observer.next(Array.from(vendorMap.values()));
        observer.complete();
      } catch (error) {
        observer.error(error);
      }
    });
  }

  /**
   * Get category breakdown statistics
   */
  getCategoryBreakdown(): Observable<CategoryResolutionStats[]> {
    return new Observable(observer => {
      try {
        const history = this.getHistory();
        const categoryMap = new Map<string, CategoryResolutionStats>();
        
        history.forEach(entry => {
          const category = entry.action.category || 'unknown';
          
          if (!categoryMap.has(category)) {
            categoryMap.set(category, {
              category,
              totalResolutions: 0,
              autoResolutions: 0,
              successRate: 0,
              averageConfidence: 0
            });
          }
          
          const stats = categoryMap.get(category)!;
          stats.totalResolutions++;
          
          if (entry.action.isAutoApplied) {
            stats.autoResolutions++;
          }
          
          if (entry.action.confidence) {
            stats.averageConfidence = (stats.averageConfidence + entry.action.confidence) / 2;
          }
        });
        
        // Calculate success rates
        categoryMap.forEach(stats => {
          stats.successRate = stats.autoResolutions / stats.totalResolutions;
        });
        
        observer.next(Array.from(categoryMap.values()));
        observer.complete();
      } catch (error) {
        observer.error(error);
      }
    });
  }

  /**
   * Private helper methods
   */
  private getHistory(): ResolutionHistory[] {
    try {
      const stored = localStorage.getItem(this.HISTORY_KEY);
      if (stored) {
        const history = JSON.parse(stored);
        return history.map((entry: any) => ({
          ...entry,
          timestamp: new Date(entry.timestamp)
        }));
      }
    } catch (error) {
      console.error('Failed to load resolution history:', error);
    }
    return [];
  }

  private saveHistory(history: ResolutionHistory[]): void {
    try {
      localStorage.setItem(this.HISTORY_KEY, JSON.stringify(history));
    } catch (error) {
      console.error('Failed to save resolution history:', error);
    }
  }

  private calculateStatistics(history: ResolutionHistory[]): ResolutionStatistics {
    const totalResolutions = history.length;
    const autoResolutions = history.filter(entry => entry.action.isAutoApplied).length;
    const manualResolutions = totalResolutions - autoResolutions;
    
    const successfulResolutions = history.filter(entry => entry.success).length;
    const successRate = totalResolutions > 0 ? successfulResolutions / totalResolutions : 0;
    
    const confidences = history
      .filter(entry => entry.action.confidence !== undefined)
      .map(entry => entry.action.confidence!);
    const averageConfidence = confidences.length > 0 
      ? confidences.reduce((sum, conf) => sum + conf, 0) / confidences.length 
      : 0;
    
    // Get top patterns (simplified)
    const topPatterns = this.getTopPatterns(history);
    
    // Get recent activity
    const recentActivity = history
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, 10)
      .map(entry => entry.action);
    
    return {
      totalResolutions,
      autoResolutions,
      manualResolutions,
      successRate,
      averageConfidence,
      topPatterns,
      recentActivity,
      vendorBreakdown: [],
      categoryBreakdown: []
    };
  }

  private getTopPatterns(history: ResolutionHistory[]): any[] {
    const patternMap = new Map<string, number>();
    
    history.forEach(entry => {
      const key = `${entry.action.vendorId || 'unknown'}_${entry.action.category || 'unknown'}_${entry.action.action}`;
      patternMap.set(key, (patternMap.get(key) || 0) + 1);
    });
    
    return Array.from(patternMap.entries())
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([pattern, count]) => ({ pattern, count }));
  }

  private getVendorName(vendorId: string): string {
    // In a real app, this would look up vendor name from vendor service
    return `Vendor ${vendorId}`;
  }

  private downloadJSON(data: any, filename: string): void {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    this.downloadFile(blob, filename);
  }

  private downloadCSV(history: ResolutionHistory[], filename: string): void {
    const headers = ['ID', 'Exception ID', 'Action', 'User ID', 'Timestamp', 'Success', 'Confidence'];
    const rows = history.map(entry => [
      entry.id,
      entry.exceptionId,
      entry.action.action,
      entry.action.userId,
      entry.timestamp.toISOString(),
      entry.success.toString(),
      entry.action.confidence?.toString() || ''
    ]);
    
    const csvContent = [headers, ...rows]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    this.downloadFile(blob, filename);
  }

  private downloadFile(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
}
