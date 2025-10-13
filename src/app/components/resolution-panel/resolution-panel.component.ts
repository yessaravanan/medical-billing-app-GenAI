import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MatExpansionModule } from '@angular/material/expansion';
import { Subscription } from 'rxjs';
import { 
  ResolutionAction, 
  ResolutionActionType, 
  ResolutionOption, 
  ResolutionRecommendation,
  ResolutionFilter,
  BulkResolutionRequest
} from '../../models/resolution.model';
import { ResolutionService } from '../../services/resolution.service';
import { ResolutionLearningService } from '../../services/resolution-learning.service';
import { ExceptionService } from '../../services/exception.service';

@Component({
  selector: 'app-resolution-panel',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatSelectModule,
    MatInputModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDividerModule,
    MatExpansionModule
  ],
  templateUrl: './resolution-panel.component.html',
  styleUrls: ['./resolution-panel.component.scss']
})
export class ResolutionPanelComponent implements OnInit, OnDestroy {
  // Component state
  variances: any[] = [];
  selectedExceptions: Set<string> = new Set();
  recommendations: ResolutionRecommendation[] = [];
  filters: ResolutionFilter = {};
  isLoading = false;
  isResolving = false;
  
  // Resolution options
  resolutionOptions: ResolutionOption[] = [];
  selectedAction: ResolutionActionType | null = null;
  resolutionReason = '';
  
  // Filter options
  vendorOptions: string[] = [];
  categoryOptions: string[] = [];
  severityOptions: string[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
  
  // Statistics
  totalExceptions = 0;
  selectedCount = 0;
  recommendationsCount = 0;
  
  // Subscriptions
  private subscriptions: Subscription[] = [];

  constructor(
    private resolutionService: ResolutionService,
    private learningService: ResolutionLearningService,
    private exceptionService: ExceptionService
  ) {}

  ngOnInit(): void {
    this.loadVariances();
    this.loadFilterOptions();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  /**
   * Load exceptions with current filters
   */
  loadVariances(): void {
    this.isLoading = true;
    
    const sub = this.exceptionService.getAllExceptions().subscribe({
      next: (exceptions) => {
        this.variances = this.filterVariances(exceptions);
        this.totalExceptions = this.variances.length;
        this.loadRecommendations();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Failed to load exceptions:', error);
        this.isLoading = false;
      }
    });
    
    this.subscriptions.push(sub);
  }

  /**
   * Load filter options
   */
  loadFilterOptions(): void {
    const sub = this.exceptionService.getAllExceptions().subscribe({
      next: (exceptions) => {
        this.vendorOptions = [...new Set(exceptions.map(ex => ex.vendorName || ex.vendorId).filter(Boolean))];
        this.categoryOptions = [...new Set(exceptions.map(ex => ex.category).filter(Boolean))];
      },
      error: (error) => {
        console.error('Failed to load filter options:', error);
      }
    });
    
    this.subscriptions.push(sub);
  }

  /**
   * Load recommendations for current exceptions
   */
  loadRecommendations(): void {
    this.recommendations = [];
    this.recommendationsCount = 0;
    
    this.variances.forEach(variance => {
      const sub = this.learningService.getRecommendation(variance).subscribe({
        next: (recommendation) => {
          if (recommendation) {
            this.recommendations.push(recommendation);
            this.recommendationsCount++;
          }
        }
      });
      
      this.subscriptions.push(sub);
    });
  }

  /**
   * Apply filters to exceptions
   */
  private filterVariances(variances: any[]): any[] {
    let filtered = [...variances];
    
    if (this.filters.vendorId) {
      filtered = filtered.filter(ex => ex.vendorId === this.filters.vendorId || ex.vendorName === this.filters.vendorId);
    }
    
    if (this.filters.category) {
      filtered = filtered.filter(ex => ex.category === this.filters.category);
    }
    
    if (this.filters.severity) {
      filtered = filtered.filter(ex => ex.severity === this.filters.severity);
    }
    
    if (this.filters.dateRange) {
      filtered = filtered.filter(ex => {
        const exDate = new Date(ex.createdAt || ex.date);
        return exDate >= this.filters.dateRange!.start && exDate <= this.filters.dateRange!.end;
      });
    }
    
    return filtered;
  }

  /**
   * Select/deselect exception
   */
  selectException(exceptionId: string): void {
    if (this.selectedExceptions.has(exceptionId)) {
      this.selectedExceptions.delete(exceptionId);
    } else {
      this.selectedExceptions.add(exceptionId);
    }
    this.selectedCount = this.selectedExceptions.size;
  }

  /**
   * Select all exceptions
   */
  selectAll(): void {
    this.variances.forEach(v => this.selectedExceptions.add(v.id));
    this.selectedCount = this.selectedExceptions.size;
  }

  /**
   * Deselect all exceptions
   */
  deselectAll(): void {
    this.selectedExceptions.clear();
    this.selectedCount = 0;
  }

  /**
   * Apply resolution to selected exceptions
   */
  applyResolution(): void {
    if (!this.selectedAction || this.selectedExceptions.size === 0) {
      return;
    }

    this.isResolving = true;
    
    const request: BulkResolutionRequest = {
      exceptionIds: Array.from(this.selectedExceptions),
      action: this.selectedAction,
      reason: this.resolutionReason || undefined
    };

    const sub = this.resolutionService.bulkResolve(request).subscribe({
      next: (resolutions) => {
        console.log('Resolutions applied:', resolutions);
        
        // Track actions for learning
        resolutions.forEach(resolution => {
          this.learningService.trackUserAction(resolution, {
            vendorId: resolution.vendorId,
            category: resolution.category,
            amount: resolution.amount
          });
        });
        
        // Refresh data
        this.deselectAll();
        this.selectedAction = null;
        this.resolutionReason = '';
        this.loadVariances();
        this.isResolving = false;
      },
      error: (error) => {
        console.error('Failed to apply resolutions:', error);
        this.isResolving = false;
      }
    });
    
    this.subscriptions.push(sub);
  }

  /**
   * Apply resolution by vendor
   */
  resolveByVendor(vendorId: string, action: ResolutionActionType): void {
    this.isResolving = true;
    
    const sub = this.resolutionService.resolveByVendor(vendorId, action, this.resolutionReason).subscribe({
      next: (resolutions) => {
        console.log('Vendor resolutions applied:', resolutions);
        this.loadVariances();
        this.isResolving = false;
      },
      error: (error) => {
        console.error('Failed to resolve by vendor:', error);
        this.isResolving = false;
      }
    });
    
    this.subscriptions.push(sub);
  }

  /**
   * Apply resolution by category
   */
  resolveByCategory(category: string, action: ResolutionActionType): void {
    this.isResolving = true;
    
    const sub = this.resolutionService.resolveByCategory(category, action, this.resolutionReason).subscribe({
      next: (resolutions) => {
        console.log('Category resolutions applied:', resolutions);
        this.loadVariances();
        this.isResolving = false;
      },
      error: (error) => {
        console.error('Failed to resolve by category:', error);
        this.isResolving = false;
      }
    });
    
    this.subscriptions.push(sub);
  }

  /**
   * Accept a recommendation
   */
  acceptRecommendation(recommendation: ResolutionRecommendation): void {
    this.selectedExceptions.clear();
    this.selectedExceptions.add(recommendation.exceptionId);
    this.selectedAction = recommendation.suggestedAction;
    this.selectedCount = 1;
  }

  /**
   * Get resolution options for an exception
   */
  getResolutionOptions(exception: any): ResolutionOption[] {
    return this.resolutionService.getResolutionOptions(exception);
  }

  /**
   * Get recommendation for an exception
   */
  getRecommendationForException(exceptionId: string): ResolutionRecommendation | null {
    return this.recommendations.find(rec => rec.exceptionId === exceptionId) || null;
  }

  /**
   * Check if exception is selected
   */
  isExceptionSelected(exceptionId: string): boolean {
    return this.selectedExceptions.has(exceptionId);
  }

  /**
   * Get selected exceptions count
   */
  getSelectedCount(): number {
    return this.selectedExceptions.size;
  }

  /**
   * Check if resolution can be applied
   */
  canApplyResolution(): boolean {
    return this.selectedAction !== null && 
           this.selectedExceptions.size > 0 && 
           !this.isResolving;
  }

  /**
   * Clear filters
   */
  clearFilters(): void {
    this.filters = {};
    this.loadVariances();
  }

  /**
   * Apply filters
   */
  public applyFilters(): void {
    this.loadVariances();
  }

  /**
   * Get exception status color
   */
  getStatusColor(status: string): string {
    switch (status?.toUpperCase()) {
      case 'OPEN': return 'orange';
      case 'RESOLVED': return 'green';
      case 'ESCALATED': return 'red';
      case 'PENDING_REVIEW': return 'blue';
      default: return 'gray';
    }
  }

  /**
   * Get severity color
   */
  getSeverityColor(severity: string): string {
    switch (severity?.toUpperCase()) {
      case 'CRITICAL': return 'red';
      case 'HIGH': return 'orange';
      case 'MEDIUM': return 'yellow';
      case 'LOW': return 'green';
      default: return 'gray';
    }
  }

  /**
   * Format currency
   */
  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  /**
   * Format date
   */
  formatDate(date: string | Date): string {
    return new Date(date).toLocaleDateString();
  }

  /**
   * Check if variance is selected
   */
  isVarianceSelected(varianceId: string): boolean {
    return this.selectedExceptions.has(varianceId);
  }

  /**
   * Select/deselect variance
   */
  selectVariance(varianceId: string): void {
    if (this.selectedExceptions.has(varianceId)) {
      this.selectedExceptions.delete(varianceId);
    } else {
      this.selectedExceptions.add(varianceId);
    }
    this.selectedCount = this.selectedExceptions.size;
  }

  /**
   * Get recommendation for variance
   */
  getRecommendationForVariance(varianceId: string): ResolutionRecommendation | null {
    return this.recommendations.find(rec => rec.exceptionId === varianceId) || null;
  }

  /**
   * Track by function for ngFor
   */
  trackByVarianceId(index: number, variance: any): string {
    return variance.id;
  }
}
