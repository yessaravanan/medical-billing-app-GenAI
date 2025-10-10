import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTextareaModule } from '@angular/material/textarea';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { Subject, takeUntil } from 'rxjs';

import { ExceptionService } from '../../../services/exception.service';
import { Exception, ExceptionSeverity, ExceptionStatus } from '../../../models/exception.model';

@Component({
  selector: 'app-exception-details',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatTextareaModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTabsModule,
    MatDividerModule,
    MatTooltipModule,
    MatMenuModule
  ],
  templateUrl: './exception-details.component.html',
  styleUrls: ['./exception-details.component.scss']
})
export class ExceptionDetailsComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  exception: Exception | null = null;
  loading = true;
  error: string | null = null;

  // Resolution form
  resolutionText = '';
  isResolving = false;

  // Related exceptions
  relatedExceptions: Exception[] = [];

  constructor(
    private route: ActivatedRoute,
    public router: Router,
    private exceptionService: ExceptionService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.route.params.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const exceptionId = params['id'];
      if (exceptionId) {
        this.loadException(exceptionId);
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadException(id: string): void {
    this.loading = true;
    this.error = null;

    this.exceptionService.getExceptionById(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (exception) => {
          if (exception) {
            this.exception = exception;
            this.loadRelatedExceptions(exception);
          } else {
            this.error = 'Exception not found';
          }
          this.loading = false;
        },
        error: (error) => {
          this.error = 'Error loading exception';
          this.loading = false;
          console.error('Error loading exception:', error);
        }
      });
  }

  private loadRelatedExceptions(exception: Exception): void {
    this.exceptionService.getAllExceptions()
      .pipe(takeUntil(this.destroy$))
      .subscribe(exceptions => {
        this.relatedExceptions = exceptions
          .filter(exc => 
            exc.id !== exception.id && 
            (exc.vendorId === exception.vendorId || exc.customerId === exception.customerId)
          )
          .slice(0, 5);
      });
  }

  getSeverityColor(severity: ExceptionSeverity): string {
    switch (severity) {
      case 'CRITICAL': return 'warn';
      case 'HIGH': return 'accent';
      case 'MEDIUM': return 'primary';
      case 'LOW': return 'basic';
      default: return 'basic';
    }
  }

  getStatusColor(status: ExceptionStatus): string {
    switch (status) {
      case 'OPEN': return 'warn';
      case 'IN_PROGRESS': return 'accent';
      case 'RESOLVED': return 'primary';
      case 'CLOSED': return 'basic';
      default: return 'basic';
    }
  }

  getCategoryIcon(category: string): string {
    switch (category) {
      case 'PAYMENT_MISMATCH': return 'payment';
      case 'OVERPAYMENT': return 'trending_up';
      case 'UNDERPAYMENT': return 'trending_down';
      case 'OVERDUE_BILL': return 'schedule';
      case 'LATE_PAYMENT': return 'access_time';
      case 'PRICE_ANOMALY': return 'warning';
      case 'DUPLICATE_PAYMENT': return 'content_copy';
      case 'MISSING_PAYMENT': return 'error_outline';
      default: return 'error';
    }
  }

  resolveException(): void {
    if (!this.exception || !this.resolutionText.trim()) {
      this.snackBar.open('Please enter resolution notes', 'Close', { duration: 3000 });
      return;
    }

    this.isResolving = true;

    this.exceptionService.resolveException(this.exception.id, this.resolutionText)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (result) => {
          if (result) {
            this.snackBar.open('Exception resolved successfully', 'Close', { duration: 3000 });
            this.loadException(this.exception!.id);
            this.resolutionText = '';
          }
          this.isResolving = false;
        },
        error: (error) => {
          this.snackBar.open('Error resolving exception', 'Close', { duration: 3000 });
          this.isResolving = false;
          console.error('Error resolving exception:', error);
        }
      });
  }

  closeException(): void {
    if (!this.exception) return;

    this.exceptionService.closeException(this.exception.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (result) => {
          if (result) {
            this.snackBar.open('Exception closed successfully', 'Close', { duration: 3000 });
            this.loadException(this.exception!.id);
          }
        },
        error: (error) => {
          this.snackBar.open('Error closing exception', 'Close', { duration: 3000 });
          console.error('Error closing exception:', error);
        }
      });
  }

  goBack(): void {
    this.router.navigate(['/exceptions']);
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  formatDate(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  }

  formatRelativeDate(date: Date): string {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return 'Today';
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return this.formatDate(date);
    }
  }

  canResolve(): boolean {
    return this.exception?.status === 'OPEN' || this.exception?.status === 'IN_PROGRESS';
  }

  canClose(): boolean {
    return this.exception?.status === 'RESOLVED';
  }

  getVarianceClass(): string {
    if (!this.exception) return '';
    return this.exception.variance > 0 ? 'positive' : this.exception.variance < 0 ? 'negative' : '';
  }
}
