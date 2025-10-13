import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { 
  ResolutionAction, 
  ResolutionPattern, 
  ResolutionRecommendation, 
  ResolutionContext,
  ResolutionFilter,
  LearningData
} from '../models/resolution.model';
import { ResolutionService } from './resolution.service';

@Injectable({
  providedIn: 'root'
})
export class ResolutionLearningService {
  private readonly PATTERNS_KEY = 'genai-resolution-patterns';
  private readonly LEARNING_KEY = 'genai-learning-data';
  private readonly MIN_PATTERN_FREQUENCY = 3;
  private readonly MIN_CONFIDENCE = 0.7;

  constructor(private resolutionService: ResolutionService) {}

  /**
   * Track user action for learning
   */
  trackUserAction(resolution: ResolutionAction, context: ResolutionContext): void {
    try {
      // Get existing learning data
      const learningData = this.getLearningData();
      
      // Add the new action
      learningData.actions.push(resolution);
      
      // Update patterns based on this action
      this.updatePatterns(resolution, context);
      
      // Save updated learning data
      this.saveLearningData(learningData);
      
      console.log('User action tracked for learning:', resolution);
    } catch (error) {
      console.error('Failed to track user action:', error);
    }
  }

  /**
   * Get recommendation for an exception
   */
  getRecommendation(exception: any): Observable<ResolutionRecommendation | null> {
    return new Observable(observer => {
      try {
        const patterns = this.getPatterns();
        const bestMatch = this.findBestPattern(exception, patterns);
        
        if (!bestMatch || bestMatch.confidence < this.MIN_CONFIDENCE) {
          observer.next(null);
          observer.complete();
          return;
        }

        const recommendation: ResolutionRecommendation = {
          exceptionId: exception.id,
          suggestedAction: bestMatch.actionTaken,
          confidence: bestMatch.confidence,
          reasoning: this.generateReasoning(bestMatch, exception),
          similarCases: bestMatch.frequency,
          patternId: bestMatch.id
        };

        observer.next(recommendation);
        observer.complete();
      } catch (error) {
        observer.error(error);
      }
    });
  }

  /**
   * Analyze patterns from historical data
   */
  analyzePatterns(): Observable<ResolutionPattern[]> {
    return new Observable(observer => {
      try {
        const learningData = this.getLearningData();
        const patterns = this.extractPatterns(learningData.actions);
        
        // Save updated patterns
        this.savePatterns(patterns);
        
        observer.next(patterns);
        observer.complete();
      } catch (error) {
        observer.error(error);
      }
    });
  }

  /**
   * Calculate confidence for a pattern match
   */
  calculateConfidence(pattern: ResolutionPattern, exception: any): number {
    let confidence = 0.5; // Base confidence

    // Vendor match
    if (pattern.vendorId && exception.vendorId === pattern.vendorId) {
      confidence += 0.2;
    }

    // Category match
    if (pattern.category === exception.category) {
      confidence += 0.2;
    }

    // Amount range match
    if (exception.amount && 
        exception.amount >= pattern.amountRange.min && 
        exception.amount <= pattern.amountRange.max) {
      confidence += 0.2;
    }

    // Frequency factor
    confidence += Math.min(pattern.frequency / 10, 0.1);

    // Success rate factor
    confidence += pattern.successRate * 0.1;

    return Math.min(confidence, 1.0);
  }

  /**
   * Get historical actions with filters
   */
  getHistoricalActions(filters?: ResolutionFilter): Observable<ResolutionAction[]> {
    return this.resolutionService.getResolutionHistory(filters);
  }

  /**
   * Train the model (recalculate patterns)
   */
  trainModel(): Observable<void> {
    return new Observable(observer => {
      try {
        this.analyzePatterns().subscribe({
          next: (patterns) => {
            const learningData = this.getLearningData();
            learningData.patterns = patterns;
            learningData.lastTraining = new Date();
            learningData.modelVersion = this.generateModelVersion();
            
            this.saveLearningData(learningData);
            observer.next();
            observer.complete();
          },
          error: (error) => {
            observer.error(error);
          }
        });
      } catch (error) {
        observer.error(error);
        observer.complete();
        observer.error(error);
      }
    });
  }

  /**
   * Get learning statistics
   */
  getLearningStatistics(): Observable<any> {
    return new Observable(observer => {
      try {
        const learningData = this.getLearningData();
        const patterns = learningData.patterns;
        
        const stats = {
          totalActions: learningData.actions.length,
          totalPatterns: patterns.length,
          averageConfidence: this.calculateAverageConfidence(patterns),
          topPatterns: this.getTopPatterns(patterns, 5),
          recentActivity: learningData.actions.slice(-10),
          lastTraining: learningData.lastTraining,
          modelVersion: learningData.modelVersion
        };

        observer.next(stats);
        observer.complete();
      } catch (error) {
        observer.error(error);
      }
    });
  }

  /**
   * Export learning data
   */
  exportLearningData(): Observable<LearningData> {
    return of(this.getLearningData());
  }

  /**
   * Clear learning data
   */
  clearLearningData(): Observable<void> {
    return new Observable(observer => {
      try {
        localStorage.removeItem(this.PATTERNS_KEY);
        localStorage.removeItem(this.LEARNING_KEY);
        observer.next();
        observer.complete();
      } catch (error) {
        observer.error(error);
      }
    });
  }

  /**
   * Private helper methods
   */
  private getLearningData(): LearningData {
    try {
      const stored = localStorage.getItem(this.LEARNING_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        return {
          ...data,
          lastTraining: new Date(data.lastTraining),
          patterns: data.patterns.map((p: any) => ({
            ...p,
            lastUsed: new Date(p.lastUsed),
            createdAt: new Date(p.createdAt)
          })),
          actions: data.actions.map((a: any) => ({
            ...a,
            timestamp: new Date(a.timestamp)
          }))
        };
      }
    } catch (error) {
      console.error('Failed to load learning data:', error);
    }

    // Return default learning data
    return {
      patterns: [],
      actions: [],
      statistics: {
        totalResolutions: 0,
        autoResolutions: 0,
        manualResolutions: 0,
        successRate: 0,
        averageConfidence: 0,
        topPatterns: [],
        recentActivity: [],
        vendorBreakdown: [],
        categoryBreakdown: []
      },
      lastTraining: new Date(),
      modelVersion: '1.0.0'
    };
  }

  private saveLearningData(data: LearningData): void {
    try {
      localStorage.setItem(this.LEARNING_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Failed to save learning data:', error);
    }
  }

  private getPatterns(): ResolutionPattern[] {
    try {
      const stored = localStorage.getItem(this.PATTERNS_KEY);
      if (stored) {
        const patterns = JSON.parse(stored);
        return patterns.map((p: any) => ({
          ...p,
          lastUsed: new Date(p.lastUsed),
          createdAt: new Date(p.createdAt)
        }));
      }
    } catch (error) {
      console.error('Failed to load patterns:', error);
    }
    return [];
  }

  private savePatterns(patterns: ResolutionPattern[]): void {
    try {
      localStorage.setItem(this.PATTERNS_KEY, JSON.stringify(patterns));
    } catch (error) {
      console.error('Failed to save patterns:', error);
    }
  }

  private updatePatterns(resolution: ResolutionAction, context: ResolutionContext): void {
    const patterns = this.getPatterns();
    const patternKey = this.generatePatternKey(resolution, context);
    
    let existingPattern = patterns.find(p => p.id === patternKey);
    
    if (existingPattern) {
      // Update existing pattern
      existingPattern.frequency++;
      existingPattern.lastUsed = new Date();
      existingPattern.confidence = this.calculatePatternConfidence(existingPattern);
    } else {
      // Create new pattern
      const newPattern: ResolutionPattern = {
        id: patternKey,
        vendorId: context.vendorId,
        category: context.category || 'UNKNOWN',
        amountRange: {
          min: context.amount || 0,
          max: context.amount || 0
        },
        actionTaken: resolution.action,
        frequency: 1,
        successRate: 1.0,
        confidence: 0.5,
        lastUsed: new Date(),
        createdAt: new Date()
      };
      
      patterns.push(newPattern);
    }
    
    this.savePatterns(patterns);
  }

  private extractPatterns(actions: ResolutionAction[]): ResolutionPattern[] {
    const patternMap = new Map<string, ResolutionPattern>();
    
    actions.forEach(action => {
      const key = this.generatePatternKey(action, {
        vendorId: action.vendorId,
        category: action.category,
        amount: action.amount
      });
      
      if (patternMap.has(key)) {
        const pattern = patternMap.get(key)!;
        pattern.frequency++;
        pattern.lastUsed = new Date();
      } else {
        const pattern: ResolutionPattern = {
          id: key,
          vendorId: action.vendorId,
          category: action.category || 'UNKNOWN',
          amountRange: {
            min: action.amount || 0,
            max: action.amount || 0
          },
          actionTaken: action.action,
          frequency: 1,
          successRate: 1.0,
          confidence: 0.5,
          lastUsed: new Date(),
          createdAt: new Date()
        };
        
        patternMap.set(key, pattern);
      }
    });
    
    return Array.from(patternMap.values())
      .filter(pattern => pattern.frequency >= this.MIN_PATTERN_FREQUENCY);
  }

  private findBestPattern(exception: any, patterns: ResolutionPattern[]): ResolutionPattern | null {
    let bestPattern: ResolutionPattern | null = null;
    let bestConfidence = 0;
    
    patterns.forEach(pattern => {
      const confidence = this.calculateConfidence(pattern, exception);
      if (confidence > bestConfidence && confidence >= this.MIN_CONFIDENCE) {
        bestConfidence = confidence;
        bestPattern = pattern;
      }
    });
    
    return bestPattern;
  }

  private generatePatternKey(action: ResolutionAction, context: ResolutionContext): string {
    return `${context.vendorId || 'unknown'}_${context.category || 'unknown'}_${action.action}`;
  }

  private generateReasoning(pattern: ResolutionPattern, exception: any): string {
    const reasons = [];
    
    if (pattern.vendorId && exception.vendorId === pattern.vendorId) {
      reasons.push('Same vendor as previous cases');
    }
    
    if (pattern.category === exception.category) {
      reasons.push('Same category as previous cases');
    }
    
    if (exception.amount && 
        exception.amount >= pattern.amountRange.min && 
        exception.amount <= pattern.amountRange.max) {
      reasons.push('Similar amount range');
    }
    
    reasons.push(`Based on ${pattern.frequency} similar cases`);
    
    return reasons.join(', ');
  }

  private calculateAverageConfidence(patterns: ResolutionPattern[]): number {
    if (patterns.length === 0) return 0;
    
    const totalConfidence = patterns.reduce((sum, pattern) => sum + pattern.confidence, 0);
    return totalConfidence / patterns.length;
  }

  private getTopPatterns(patterns: ResolutionPattern[], count: number): ResolutionPattern[] {
    return patterns
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, count);
  }

  private calculatePatternConfidence(pattern: ResolutionPattern): number {
    // Simple confidence calculation based on frequency and success rate
    return Math.min((pattern.frequency / 10) + (pattern.successRate * 0.5), 1.0);
  }

  private generateModelVersion(): string {
    const now = new Date();
    return `1.${now.getFullYear()}.${now.getMonth() + 1}.${now.getDate()}`;
  }
}
