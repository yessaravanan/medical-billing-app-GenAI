import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatChipsModule } from '@angular/material/chips';
import { MatBadgeModule } from '@angular/material/badge';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { Subject, takeUntil, combineLatest } from 'rxjs';

import { ExceptionService } from '../../../services/exception.service';
import { 
  Exception, 
  ExceptionCategory, 
  ExceptionSeverity, 
  ExceptionStatus, 
  ExceptionFilters,
  ExceptionSummary 
} from '../../../models/exception.model';

@Component({
  selector: 'app-exception-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatChipsModule,
    MatBadgeModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatMenuModule,
    MatSnackBarModule
  ],
  templateUrl: './exception-dashboard.component.html',
  styleUrls: ['./exception-dashboard.component.scss']
})
export class ExceptionDashboardComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  // Data
  exceptions: Exception[] = [];
  filteredExceptions: Exception[] = [];
  summary: ExceptionSummary | null = null;
  loading = true;

  // Filters
  filters: ExceptionFilters = {};
  searchTerm = '';

  // Table
  displayedColumns: string[] = [
    'exceptionNumber', 'category', 'severity', 'status', 'vendorName', 
    'customerName', 'variance', 'occurredAt', 'actions'
  ];

  // Pagination
  pageSize = 25;
  pageSizeOptions = [25, 50, 100];
  currentPage = 0;
  totalItems = 0;

  // Filter options
  categoryOptions = Object.values(ExceptionCategory);
  severityOptions = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as ExceptionSeverity[];
  statusOptions = Object.values(ExceptionStatus);

  constructor(
    private exceptionService: ExceptionService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadData();
    
    // Fallback timeout in case data doesn't load
    setTimeout(() => {
      if (this.loading) {
        console.warn('Exception data loading timeout - showing empty state');
        this.loading = false;
        this.exceptions = [];
        this.summary = {
          totalExceptions: 0,
          openExceptions: 0,
          resolvedExceptions: 0,
          criticalExceptions: 0,
          highExceptions: 0,
          mediumExceptions: 0,
          lowExceptions: 0,
          totalFinancialImpact: 0,
          averageResolutionTime: 0,
          exceptionsByCategory: [],
          topVendorsByExceptions: [],
          recentExceptions: []
        };
      }
    }, 15000); // 15 second timeout
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadData(): void {
    this.loading = true;
    console.log('Loading exception data...');

    // Add a small delay to ensure service is initialized
    setTimeout(() => {
      combineLatest([
        this.exceptionService.getAllExceptions(),
        this.exceptionService.getExceptionStats()
      ])
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ([exceptions, summary]) => {
          console.log('Loaded exceptions:', exceptions.length, 'Summary:', summary);
          this.exceptions = exceptions;
          this.summary = summary;
          this.applyFilters();
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading exception data:', error);
          this.loading = false;
        }
      });
    }, 100);
  }

  applyFilters(): void {
    let filtered = [...this.exceptions];

    // Apply search term
    if (this.searchTerm) {
      const searchLower = this.searchTerm.toLowerCase();
      filtered = filtered.filter(exc => 
        exc.exceptionNumber.toLowerCase().includes(searchLower) ||
        exc.vendorName.toLowerCase().includes(searchLower) ||
        exc.customerName.toLowerCase().includes(searchLower) ||
        exc.errorMessage.toLowerCase().includes(searchLower)
      );
    }

    // Apply other filters
    if (this.filters.categories && this.filters.categories.length > 0) {
      filtered = filtered.filter(exc => this.filters.categories!.includes(exc.category));
    }

    if (this.filters.severities && this.filters.severities.length > 0) {
      filtered = filtered.filter(exc => this.filters.severities!.includes(exc.severity));
    }

    if (this.filters.statuses && this.filters.statuses.length > 0) {
      filtered = filtered.filter(exc => this.filters.statuses!.includes(exc.status));
    }

    if (this.filters.startDate) {
      filtered = filtered.filter(exc => exc.occurredAt >= this.filters.startDate!);
    }

    if (this.filters.endDate) {
      filtered = filtered.filter(exc => exc.occurredAt <= this.filters.endDate!);
    }

    this.filteredExceptions = filtered;
    this.totalItems = filtered.length;
    this.currentPage = 0;
  }

  onSearchChange(): void {
    this.applyFilters();
  }

  onFilterChange(): void {
    this.applyFilters();
  }

  clearFilters(): void {
    this.filters = {};
    this.searchTerm = '';
    this.applyFilters();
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

  getCategoryIcon(category: ExceptionCategory): string {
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

  resolveException(exception: Exception): void {
    const resolution = prompt('Enter resolution notes:');
    if (resolution) {
      this.exceptionService.resolveException(exception.id, resolution)
        .pipe(takeUntil(this.destroy$))
        .subscribe(result => {
          if (result) {
            this.snackBar.open('Exception resolved successfully', 'Close', { duration: 3000 });
            this.loadData();
          }
        });
    }
  }

  closeException(exception: Exception): void {
    this.exceptionService.closeException(exception.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe(result => {
        if (result) {
          this.snackBar.open('Exception closed successfully', 'Close', { duration: 3000 });
          this.loadData();
        }
      });
  }

  exportExceptions(): void {
    this.exceptionService.exportExceptions('csv')
      .pipe(takeUntil(this.destroy$))
      .subscribe(csvContent => {
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `exceptions-${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
        window.URL.revokeObjectURL(url);
      });
  }

  getPaginatedExceptions(): Exception[] {
    const startIndex = this.currentPage * this.pageSize;
    return this.filteredExceptions.slice(startIndex, startIndex + this.pageSize);
  }

  onPageChange(event: any): void {
    this.currentPage = event.pageIndex;
    this.pageSize = event.pageSize;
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
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  }
}
