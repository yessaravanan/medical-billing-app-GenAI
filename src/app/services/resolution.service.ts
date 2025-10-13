import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { 
  ResolutionAction, 
  ResolutionActionType, 
  ExceptionState, 
  ResolutionOption, 
  BulkResolutionRequest,
  ResolutionFilter,
  CategoryResolutionGuideline
} from '../models/resolution.model';
import { ExceptionService } from './exception.service';

@Injectable({
  providedIn: 'root'
})
export class ResolutionService {
  private readonly STORAGE_KEY = 'genai-resolution-actions';
  private readonly MAX_BULK_RESOLUTIONS = 50;

  constructor(private exceptionService: ExceptionService) {}

  /**
   * Apply resolution to a single exception
   */
  applyResolution(exceptionId: string, action: ResolutionActionType, reason?: string, userId: string = 'system'): Observable<ResolutionAction> {
    return new Observable(observer => {
      try {
        // Get the exception
        this.exceptionService.getExceptionById(exceptionId).subscribe({
          next: (exception) => {
            if (!exception) {
              observer.error(new Error(`Exception ${exceptionId} not found`));
              return;
            }

            // Validate the resolution
            if (!this.validateResolution(exception, action)) {
              observer.error(new Error(`Invalid resolution action ${action} for exception ${exceptionId}`));
              return;
            }

            // Create resolution action
            const resolutionAction: ResolutionAction = {
              id: this.generateId(),
              exceptionId,
              userId,
              action,
              reason,
              timestamp: new Date(),
              previousState: {
                status: (exception.status as 'OPEN' | 'RESOLVED' | 'ESCALATED' | 'PENDING_REVIEW') || 'OPEN',
                resolution: exception.resolution,
                resolvedBy: undefined, // Exception model doesn't have resolvedBy
                resolvedAt: exception.resolvedAt,
                notes: exception.description
              },
              newState: this.calculateNewState(exception, action),
              confidence: this.calculateConfidence(exception, action)
            };

            // Apply the resolution (in a real app, this would update the database)
            this.saveResolutionAction(resolutionAction);
            
            observer.next(resolutionAction);
            observer.complete();
          },
          error: (error) => {
            observer.error(error);
          }
        });
      } catch (error) {
        observer.error(error);
      }
    });
  }

  /**
   * Apply resolution to multiple exceptions
   */
  bulkResolve(request: BulkResolutionRequest, userId: string = 'system'): Observable<ResolutionAction[]> {
    if (request.exceptionIds.length > this.MAX_BULK_RESOLUTIONS) {
      return throwError(new Error(`Cannot resolve more than ${this.MAX_BULK_RESOLUTIONS} exceptions at once`));
    }

    return new Observable(observer => {
      const resolutions: ResolutionAction[] = [];
      let completed = 0;
      let errors = 0;

      request.exceptionIds.forEach(exceptionId => {
        this.applyResolution(exceptionId, request.action, request.reason, userId).subscribe({
          next: (resolution) => {
            resolutions.push(resolution);
            completed++;
            
            if (completed + errors === request.exceptionIds.length) {
              if (errors === 0) {
                observer.next(resolutions);
                observer.complete();
              } else {
                observer.error(new Error(`${errors} resolutions failed`));
              }
            }
          },
          error: (error) => {
            errors++;
            console.error(`Failed to resolve exception ${exceptionId}:`, error);
            
            if (completed + errors === request.exceptionIds.length) {
              if (errors === request.exceptionIds.length) {
                observer.error(new Error('All resolutions failed'));
              } else {
                observer.next(resolutions);
                observer.complete();
              }
            }
          }
        });
      });
    });
  }

  /**
   * Resolve exceptions by vendor
   */
  resolveByVendor(vendorId: string, action: ResolutionActionType, reason?: string, userId: string = 'system'): Observable<ResolutionAction[]> {
    return new Observable(observer => {
      this.exceptionService.getAllExceptions().subscribe({
        next: (exceptions) => {
          const vendorExceptions = exceptions.filter(ex => ex.vendorId === vendorId);
          
          if (vendorExceptions.length === 0) {
            observer.next([]);
            observer.complete();
            return;
          }

          const request: BulkResolutionRequest = {
            exceptionIds: vendorExceptions.map(ex => ex.id),
            action,
            reason
          };

          this.bulkResolve(request, userId).subscribe({
            next: (resolutions) => {
              observer.next(resolutions);
              observer.complete();
            },
            error: (error) => {
              observer.error(error);
            }
          });
        },
        error: (error) => {
          observer.error(error);
        }
      });
    });
  }

  /**
   * Resolve exceptions by category
   */
  resolveByCategory(category: string, action: ResolutionActionType, reason?: string, userId: string = 'system'): Observable<ResolutionAction[]> {
    return new Observable(observer => {
      this.exceptionService.getAllExceptions().subscribe({
        next: (exceptions) => {
          const categoryExceptions = exceptions.filter(ex => ex.category === category);
          
          if (categoryExceptions.length === 0) {
            observer.next([]);
            observer.complete();
            return;
          }

          const request: BulkResolutionRequest = {
            exceptionIds: categoryExceptions.map(ex => ex.id),
            action,
            reason
          };

          this.bulkResolve(request, userId).subscribe({
            next: (resolutions) => {
              observer.next(resolutions);
              observer.complete();
            },
            error: (error) => {
              observer.error(error);
            }
          });
        },
        error: (error) => {
          observer.error(error);
        }
      });
    });
  }

  /**
   * Get resolution options for an exception
   */
  getResolutionOptions(exception: any): ResolutionOption[] {
    const options: ResolutionOption[] = [
      {
        action: 'APPROVE',
        label: 'Approve',
        description: 'Approve this exception and mark as resolved',
        icon: 'check_circle',
        color: 'green',
        requiresReason: false
      },
      {
        action: 'REJECT',
        label: 'Reject',
        description: 'Reject this exception and mark as invalid',
        icon: 'cancel',
        color: 'red',
        requiresReason: true
      },
      {
        action: 'ADJUST',
        label: 'Adjust',
        description: 'Adjust the amount and approve',
        icon: 'edit',
        color: 'orange',
        requiresReason: true
      },
      {
        action: 'ESCALATE',
        label: 'Escalate',
        description: 'Escalate to supervisor for review',
        icon: 'priority_high',
        color: 'purple',
        requiresReason: true
      },
      {
        action: 'PENDING_REVIEW',
        label: 'Pending Review',
        description: 'Mark for manual review',
        icon: 'visibility',
        color: 'blue',
        requiresReason: false
      }
    ];

    // Add auto-resolve option for certain conditions
    if (this.canAutoResolve(exception)) {
      options.push({
        action: 'AUTO_RESOLVED',
        label: 'Auto Resolve',
        description: 'Automatically resolve based on patterns',
        icon: 'auto_fix_high',
        color: 'teal',
        requiresReason: false,
        isRecommended: true
      });
    }

    return options;
  }

  /**
   * Validate if a resolution is valid for an exception
   */
  validateResolution(exception: any, action: ResolutionActionType): boolean {
    // Basic validation rules
    if (exception.status === 'RESOLVED' && action !== 'ESCALATE') {
      return false; // Cannot resolve already resolved exception
    }

    if (exception.status === 'ESCALATED' && action === 'APPROVE') {
      return false; // Cannot approve escalated exception
    }

    // Add more validation rules as needed
    return true;
  }

  /**
   * Get resolution history
   */
  getResolutionHistory(filters?: ResolutionFilter): Observable<ResolutionAction[]> {
    return new Observable(observer => {
      try {
        const stored = localStorage.getItem(this.STORAGE_KEY);
        if (!stored) {
          observer.next([]);
          observer.complete();
          return;
        }

        const actions: ResolutionAction[] = JSON.parse(stored).map((action: any) => ({
          ...action,
          timestamp: new Date(action.timestamp)
        }));

        // Apply filters if provided
        let filteredActions = actions;
        if (filters) {
          filteredActions = actions.filter(action => {
            if (filters.actionType && action.action !== filters.actionType) return false;
            if (filters.userId && action.userId !== filters.userId) return false;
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
   * Clear resolution history
   */
  clearResolutionHistory(): Observable<void> {
    return new Observable(observer => {
      try {
        localStorage.removeItem(this.STORAGE_KEY);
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
  private calculateNewState(exception: any, action: ResolutionActionType): ExceptionState {
    const newState: ExceptionState = {
      status: 'OPEN'
    };

    switch (action) {
      case 'APPROVE':
      case 'AUTO_RESOLVED':
        newState.status = 'RESOLVED';
        newState.resolvedBy = 'system';
        newState.resolvedAt = new Date();
        newState.resolution = action === 'AUTO_RESOLVED' ? 'Auto-resolved' : 'Approved';
        break;
      case 'REJECT':
        newState.status = 'RESOLVED';
        newState.resolvedBy = 'system';
        newState.resolvedAt = new Date();
        newState.resolution = 'Rejected';
        break;
      case 'ESCALATE':
        newState.status = 'ESCALATED';
        newState.resolution = 'Escalated for review';
        break;
      case 'PENDING_REVIEW':
        newState.status = 'PENDING_REVIEW';
        newState.resolution = 'Pending manual review';
        break;
      case 'ADJUST':
        newState.status = 'RESOLVED';
        newState.resolvedBy = 'system';
        newState.resolvedAt = new Date();
        newState.resolution = 'Adjusted and approved';
        break;
    }

    return newState;
  }

  private calculateConfidence(exception: any, action: ResolutionActionType): number {
    // Simple confidence calculation based on exception properties
    let confidence = 0.5; // Base confidence

    // Higher confidence for auto-resolve
    if (action === 'AUTO_RESOLVED') {
      confidence += 0.3;
    }

    // Higher confidence for low-value exceptions
    if (exception.amount && exception.amount < 100) {
      confidence += 0.2;
    }

    // Higher confidence for known vendors
    if (exception.vendorId && exception.vendorId !== 'unknown') {
      confidence += 0.1;
    }

    return Math.min(confidence, 1.0);
  }

  private canAutoResolve(exception: any): boolean {
    // Simple auto-resolve criteria
    return exception.amount && exception.amount < 50 && exception.severity !== 'CRITICAL';
  }

  private saveResolutionAction(action: ResolutionAction): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      const actions: ResolutionAction[] = stored ? JSON.parse(stored) : [];
      actions.push(action);
      
      // Keep only last 1000 actions
      if (actions.length > 1000) {
        actions.splice(0, actions.length - 1000);
      }
      
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(actions));
    } catch (error) {
      console.error('Failed to save resolution action:', error);
    }
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  /**
   * Get category-specific resolution guidelines
   */
  getCategoryResolutionGuidelines(category?: string): CategoryResolutionGuideline[] {
    const guidelines: CategoryResolutionGuideline[] = [
      {
        category: 'BILL_DATE_ISSUE',
        displayName: 'Bill Date Issue',
        description: 'Bill date is more than 6 months old or has date inconsistencies',
        recommendations: [
          'Review bill date accuracy with vendor',
          'Verify billing timeline compliance',
          'Escalate if date exceeds policy limits (>6 months)',
          'Update bill date if error confirmed',
          'Document vendor response and actions taken'
        ],
        priority: 'HIGH',
        estimatedResolutionTime: '2-3 business days',
        requiredActions: [
          'Contact vendor for verification',
          'Review billing policy compliance',
          'Update system records if needed'
        ],
        escalationCriteria: 'If bill date exceeds 12 months or vendor unresponsive'
      },
      {
        category: 'CUSTOMER_DATA_ISSUE',
        displayName: 'Customer Data Issue',
        description: 'Customer information does not match records (SSN, Name, DOB, or general data mismatch)',
        recommendations: [
          'Verify customer information against master records',
          'Request updated customer data from source system',
          'Sync with customer database',
          'Flag for manual review if mismatch persists',
          'Contact customer for verification if needed'
        ],
        priority: 'HIGH',
        estimatedResolutionTime: '1-2 business days',
        requiredActions: [
          'Cross-reference with customer database',
          'Validate SSN/Name/DOB format',
          'Update customer records with verified information'
        ],
        escalationCriteria: 'If customer data cannot be verified or multiple mismatches exist'
      },
      {
        category: 'REQUIREMENT_DATA_ISSUE',
        displayName: 'Requirement Data Issue',
        description: 'Wrong, missing, or unauthorized requirements in the system',
        recommendations: [
          'Validate requirements against current policy',
          'Check authorization status in system',
          'Update requirement data from authoritative source',
          'Contact provider for missing requirements',
          'Review requirement approval workflow'
        ],
        priority: 'MEDIUM',
        estimatedResolutionTime: '2-4 business days',
        requiredActions: [
          'Verify requirement authorization',
          'Check policy compliance',
          'Update requirement database'
        ],
        escalationCriteria: 'If requirements are unauthorized or missing critical documentation'
      },
      {
        category: 'AMOUNT_DATA_ISSUE',
        displayName: 'Amount Data Issue',
        description: 'Duplicate payment or amount exceeds negotiated rates',
        recommendations: [
          'Review payment history for duplicate entries',
          'Verify against negotiated rates contract',
          'Initiate refund process if overpayment confirmed',
          'Update payment records with correct amount',
          'Audit payment processing workflow'
        ],
        priority: 'HIGH',
        estimatedResolutionTime: '3-5 business days',
        requiredActions: [
          'Compare with contract rates',
          'Check for duplicate payment entries',
          'Calculate overpayment amount if applicable',
          'Process refund or adjustment'
        ],
        escalationCriteria: 'If overpayment exceeds $5,000 or involves multiple duplicates'
      },
      {
        category: 'FILE_ISSUE',
        displayName: 'File Issue',
        description: 'Issues with file header, details, trailer, missing data, or count mismatches',
        recommendations: [
          'Reprocess file with corrected format',
          'Validate file structure against EDI/HL7 specification',
          'Contact vendor for corrected file submission',
          'Review file validation rules and update if needed',
          'Document file processing errors for vendor'
        ],
        priority: 'MEDIUM',
        estimatedResolutionTime: '1-3 business days',
        requiredActions: [
          'Run file validation checks',
          'Identify specific format errors',
          'Request corrected file from vendor',
          'Reprocess after corrections'
        ],
        escalationCriteria: 'If file issues persist after 3 resubmissions or affect critical data'
      }
    ];

    if (category) {
      return guidelines.filter(g => g.category === category);
    }
    
    return guidelines;
  }

  /**
   * Get a single category resolution guideline
   */
  getCategoryResolutionGuideline(category: string): CategoryResolutionGuideline | null {
    const guidelines = this.getCategoryResolutionGuidelines(category);
    return guidelines.length > 0 ? guidelines[0] : null;
  }

  /**
   * Format guidelines as text for display
   */
  formatGuidelinesAsText(category: string): string {
    const guideline = this.getCategoryResolutionGuideline(category);
    if (!guideline) return 'No guidelines available';
    
    return `
**${guideline.displayName}**
${guideline.description}

**Recommended Actions:**
${guideline.recommendations.map((rec, i) => `${i + 1}. ${rec}`).join('\n')}

**Priority:** ${guideline.priority}
**Estimated Resolution Time:** ${guideline.estimatedResolutionTime}
${guideline.escalationCriteria ? `**Escalation Criteria:** ${guideline.escalationCriteria}` : ''}
    `.trim();
  }
}
