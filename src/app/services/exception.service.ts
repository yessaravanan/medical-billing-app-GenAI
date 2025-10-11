import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { 
  Exception, 
  ExceptionCategory, 
  ExceptionSeverity, 
  ExceptionStatus, 
  ExceptionByCategoryData, 
  ExceptionByVendorData, 
  ExceptionByDateData, 
  ExceptionSummary, 
  ExceptionFilters,
  ExceptionFormData 
} from '../models/exception.model';
import { Bill } from '../models/bill.model';
import { Payment } from '../models/payment.model';

@Injectable({
  providedIn: 'root'
})
export class ExceptionService {
  private exceptionsSubject = new BehaviorSubject<Exception[]>([]);
  public exceptions$ = this.exceptionsSubject.asObservable();

  private readonly STORAGE_KEY = 'medical_billing_exceptions';

  constructor() {
    this.loadExceptions();
  }

  private loadExceptions(): void {
    // Always load from JSON file first, then cache in localStorage
    this.loadFromJson();
  }

  private loadFromJson(): void {
    console.log('Loading exceptions from JSON file...');
    
    fetch('/assets/data/exceptions.json')
      .then(response => {
        console.log('Fetch response status:', response.status);
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .then(data => {
        console.log('Successfully loaded exceptions data:', data.length, 'exceptions');
        
        // Convert date strings to Date objects
        const exceptions = data.map((exc: any) => {
          try {
            return {
              ...exc,
              occurredAt: new Date(exc.occurredAt),
              detectedAt: new Date(exc.detectedAt),
              resolvedAt: exc.resolvedAt ? new Date(exc.resolvedAt) : undefined,
              createdAt: new Date(exc.createdAt),
              updatedAt: new Date(exc.updatedAt)
            };
          } catch (dateError) {
            console.warn('Date conversion error for exception:', exc.id, dateError);
            return {
              ...exc,
              occurredAt: new Date(),
              detectedAt: new Date(),
              resolvedAt: undefined,
              createdAt: new Date(),
              updatedAt: new Date()
            };
          }
        });
        
        console.log('Processed exceptions:', exceptions.length);
        this.exceptionsSubject.next(exceptions);
        this.saveExceptionsToStorage(exceptions);
      })
      .catch(error => {
        console.error('Error loading exceptions from JSON:', error);
        console.error('Error details:', error.message);
        
        // Try to load from localStorage as fallback
        const stored = localStorage.getItem(this.STORAGE_KEY);
        if (stored) {
          try {
            const exceptions = JSON.parse(stored);
            console.log('Loaded exceptions from localStorage fallback:', exceptions.length);
            this.exceptionsSubject.next(exceptions);
            return;
          } catch (localError) {
            console.error('Error loading from localStorage:', localError);
          }
        }
        
        // Create some sample data as last resort
        console.log('Creating sample exception data as fallback');
        const sampleExceptions = this.createSampleExceptions();
        this.exceptionsSubject.next(sampleExceptions);
      });
  }

  private saveExceptionsToStorage(exceptions: Exception[]): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(exceptions));
    } catch (error) {
      console.error('Error saving exceptions to localStorage:', error);
    }
  }

  getAllExceptions(): Observable<Exception[]> {
    return this.exceptions$;
  }

  getExceptionById(id: string): Observable<Exception | undefined> {
    return this.exceptions$.pipe(
      map(exceptions => exceptions.find(exc => exc.id === id))
    );
  }

  getExceptionsByCategory(): Observable<ExceptionByCategoryData[]> {
    return this.exceptions$.pipe(
      map(exceptions => {
        const grouped = exceptions.reduce((acc, exc) => {
          if (!acc[exc.category]) {
            acc[exc.category] = {
              category: exc.category,
              count: 0,
              totalImpact: 0,
              criticalCount: 0,
              highCount: 0,
              mediumCount: 0,
              lowCount: 0,
              percentageOfTotal: 0
            };
          }
          
          acc[exc.category].count++;
          acc[exc.category].totalImpact += Math.abs(exc.variance);
          
          // Type-safe severity count increment
          const severityKey = `${exc.severity.toLowerCase()}Count` as keyof ExceptionByCategoryData;
          if (severityKey in acc[exc.category]) {
            (acc[exc.category][severityKey] as number)++;
          }
          
          return acc;
        }, {} as { [key: string]: ExceptionByCategoryData });

        const result = Object.values(grouped);
        const total = result.reduce((sum, item) => sum + item.count, 0);
        
        return result.map(item => ({
          ...item,
          percentageOfTotal: (item.count / total) * 100
        }));
      })
    );
  }

  getExceptionsByVendor(vendorId?: string): Observable<ExceptionByVendorData[]> {
    return this.exceptions$.pipe(
      map(exceptions => {
        const filtered = vendorId ? exceptions.filter(exc => exc.vendorId === vendorId) : exceptions;
        
        const grouped = filtered.reduce((acc, exc) => {
          if (!acc[exc.vendorId]) {
            acc[exc.vendorId] = {
              vendorId: exc.vendorId,
              vendorName: exc.vendorName,
              totalExceptions: 0,
              exceptionsByCategory: {},
              totalImpact: 0,
              averageResolutionTime: 0,
              openExceptions: 0,
              resolvedExceptions: 0
            };
          }
          
          acc[exc.vendorId].totalExceptions++;
          acc[exc.vendorId].exceptionsByCategory[exc.category] = 
            (acc[exc.vendorId].exceptionsByCategory[exc.category] || 0) + 1;
          acc[exc.vendorId].totalImpact += Math.abs(exc.variance);
          
          if (exc.status === 'RESOLVED' || exc.status === 'CLOSED') {
            acc[exc.vendorId].resolvedExceptions++;
          } else {
            acc[exc.vendorId].openExceptions++;
          }
          
          return acc;
        }, {} as { [key: string]: ExceptionByVendorData });

        return Object.values(grouped);
      })
    );
  }

  getExceptionsByDateRange(
    startDate: Date, 
    endDate: Date, 
    groupBy: 'day' | 'week' | 'month' = 'day'
  ): Observable<ExceptionByDateData[]> {
    return this.exceptions$.pipe(
      map(exceptions => {
        const filtered = exceptions.filter(exc => 
          exc.occurredAt >= startDate && exc.occurredAt <= endDate
        );
        
        const grouped = filtered.reduce((acc, exc) => {
          const dateKey = this.formatDate(exc.occurredAt, groupBy);
          
          if (!acc[dateKey]) {
            acc[dateKey] = {
              date: dateKey,
              totalExceptions: 0,
              exceptionsByCategory: {},
              exceptionsBySeverity: {
                critical: 0,
                high: 0,
                medium: 0,
                low: 0
              },
              totalImpact: 0,
              resolvedCount: 0,
              openCount: 0
            };
          }
          
          acc[dateKey].totalExceptions++;
          acc[dateKey].exceptionsByCategory[exc.category] = 
            (acc[dateKey].exceptionsByCategory[exc.category] || 0) + 1;
          const severityKey = exc.severity.toLowerCase() as 'critical' | 'high' | 'medium' | 'low';
          acc[dateKey].exceptionsBySeverity[severityKey]++;
          acc[dateKey].totalImpact += Math.abs(exc.variance);
          
          if (exc.status === 'RESOLVED' || exc.status === 'CLOSED') {
            acc[dateKey].resolvedCount++;
          } else {
            acc[dateKey].openCount++;
          }
          
          return acc;
        }, {} as { [key: string]: ExceptionByDateData });

        return Object.values(grouped).sort((a, b) => 
          new Date(a.date).getTime() - new Date(b.date).getTime()
        );
      })
    );
  }

  private formatDate(date: Date, groupBy: 'day' | 'week' | 'month'): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    switch (groupBy) {
      case 'day':
        return `${year}-${month}-${day}`;
      case 'week':
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        return `${weekStart.getFullYear()}-W${Math.ceil(weekStart.getDate() / 7)}`;
      case 'month':
        return `${year}-${month}`;
      default:
        return `${year}-${month}-${day}`;
    }
  }

  getExceptionStats(): Observable<ExceptionSummary> {
    return this.exceptions$.pipe(
      map(exceptions => {
        const totalExceptions = exceptions.length;
        const openExceptions = exceptions.filter(exc => exc.status === 'OPEN').length;
        const resolvedExceptions = exceptions.filter(exc => exc.status === 'RESOLVED' || exc.status === 'CLOSED').length;
        
        const criticalExceptions = exceptions.filter(exc => exc.severity === 'CRITICAL').length;
        const highExceptions = exceptions.filter(exc => exc.severity === 'HIGH').length;
        const mediumExceptions = exceptions.filter(exc => exc.severity === 'MEDIUM').length;
        const lowExceptions = exceptions.filter(exc => exc.severity === 'LOW').length;
        
        const totalFinancialImpact = exceptions.reduce((sum, exc) => sum + Math.abs(exc.variance), 0);
        
        // Calculate average resolution time
        const resolvedWithDates = exceptions.filter(exc => 
          exc.status === 'RESOLVED' && exc.resolvedAt
        );
        const averageResolutionTime = resolvedWithDates.length > 0 
          ? resolvedWithDates.reduce((sum, exc) => {
              const resolutionTime = exc.resolvedAt!.getTime() - exc.detectedAt.getTime();
              return sum + (resolutionTime / (1000 * 60 * 60 * 24)); // Convert to days
            }, 0) / resolvedWithDates.length
          : 0;

        return {
          totalExceptions,
          openExceptions,
          resolvedExceptions,
          criticalExceptions,
          highExceptions,
          mediumExceptions,
          lowExceptions,
          totalFinancialImpact,
          averageResolutionTime,
          exceptionsByCategory: [], // Will be populated by getExceptionsByCategory
          topVendorsByExceptions: [], // Will be populated by getExceptionsByVendor
          recentExceptions: exceptions
            .sort((a, b) => b.detectedAt.getTime() - a.detectedAt.getTime())
            .slice(0, 10)
        };
      })
    );
  }

  getFilteredExceptions(filters: ExceptionFilters): Observable<Exception[]> {
    return this.exceptions$.pipe(
      map(exceptions => {
        let filtered = [...exceptions];

        if (filters.categories && filters.categories.length > 0) {
          filtered = filtered.filter(exc => filters.categories!.includes(exc.category));
        }

        if (filters.vendors && filters.vendors.length > 0) {
          filtered = filtered.filter(exc => filters.vendors!.includes(exc.vendorId));
        }

        if (filters.severities && filters.severities.length > 0) {
          filtered = filtered.filter(exc => filters.severities!.includes(exc.severity));
        }

        if (filters.statuses && filters.statuses.length > 0) {
          filtered = filtered.filter(exc => filters.statuses!.includes(exc.status));
        }

        if (filters.startDate) {
          filtered = filtered.filter(exc => exc.occurredAt >= filters.startDate!);
        }

        if (filters.endDate) {
          filtered = filtered.filter(exc => exc.occurredAt <= filters.endDate!);
        }

        if (filters.searchTerm) {
          const searchLower = filters.searchTerm.toLowerCase();
          filtered = filtered.filter(exc => 
            exc.exceptionNumber.toLowerCase().includes(searchLower) ||
            exc.vendorName.toLowerCase().includes(searchLower) ||
            exc.customerName.toLowerCase().includes(searchLower) ||
            exc.errorMessage.toLowerCase().includes(searchLower) ||
            exc.description.toLowerCase().includes(searchLower)
          );
        }

        return filtered;
      })
    );
  }

  createException(formData: ExceptionFormData): Observable<Exception> {
    const newException: Exception = {
      id: `exc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      exceptionNumber: `EXC-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
      category: formData.category,
      severity: formData.severity,
      entityType: formData.entityType,
      entityId: formData.entityId,
      entityNumber: formData.entityNumber,
      vendorId: formData.vendorId,
      customerId: formData.customerId,
      vendorName: '', // Will be populated from vendor service
      customerName: '', // Will be populated from customer service
      expectedAmount: formData.expectedAmount,
      actualAmount: formData.actualAmount,
      variance: formData.actualAmount - formData.expectedAmount,
      variancePercent: ((formData.actualAmount - formData.expectedAmount) / formData.expectedAmount) * 100,
      errorCode: formData.errorCode,
      errorMessage: formData.errorMessage,
      description: formData.description,
      occurredAt: formData.occurredAt,
      detectedAt: new Date(),
      status: ExceptionStatus.OPEN,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const currentExceptions = this.exceptionsSubject.value;
    const updatedExceptions = [...currentExceptions, newException];
    this.exceptionsSubject.next(updatedExceptions);
    this.saveExceptionsToStorage(updatedExceptions);

    return of(newException);
  }

  updateException(id: string, updates: Partial<Exception>): Observable<Exception | null> {
    const currentExceptions = this.exceptionsSubject.value;
    const index = currentExceptions.findIndex(exc => exc.id === id);
    
    if (index === -1) {
      return of(null);
    }

    const updatedException = {
      ...currentExceptions[index],
      ...updates,
      updatedAt: new Date()
    };

    const updatedExceptions = [...currentExceptions];
    updatedExceptions[index] = updatedException;
    this.exceptionsSubject.next(updatedExceptions);
    this.saveExceptionsToStorage(updatedExceptions);

    return of(updatedException);
  }

  resolveException(id: string, resolution: string): Observable<Exception | null> {
    return this.updateException(id, {
      status: ExceptionStatus.RESOLVED,
      resolution,
      resolvedAt: new Date()
    });
  }

  closeException(id: string): Observable<Exception | null> {
    return this.updateException(id, {
      status: ExceptionStatus.CLOSED,
      resolvedAt: new Date()
    });
  }

  deleteException(id: string): Observable<boolean> {
    const currentExceptions = this.exceptionsSubject.value;
    const updatedExceptions = currentExceptions.filter(exc => exc.id !== id);
    
    if (updatedExceptions.length === currentExceptions.length) {
      return of(false);
    }

    this.exceptionsSubject.next(updatedExceptions);
    this.saveExceptionsToStorage(updatedExceptions);
    return of(true);
  }

  detectExceptions(bills: Bill[], payments: Payment[]): Observable<Exception[]> {
    // This method would implement the same logic as the Python script
    // For now, return empty array as we're using pre-generated data
    return of([]);
  }

  exportExceptions(format: 'csv' | 'json' = 'json'): Observable<string> {
    return this.exceptions$.pipe(
      map(exceptions => {
        if (format === 'csv') {
          const headers = [
            'Exception Number', 'Category', 'Severity', 'Status', 'Vendor', 'Customer',
            'Expected Amount', 'Actual Amount', 'Variance', 'Error Message', 'Occurred At'
          ];
          
          const rows = exceptions.map(exc => [
            exc.exceptionNumber,
            exc.category,
            exc.severity,
            exc.status,
            exc.vendorName,
            exc.customerName,
            exc.expectedAmount.toString(),
            exc.actualAmount.toString(),
            exc.variance.toString(),
            exc.errorMessage,
            exc.occurredAt.toISOString()
          ]);
          
          const csvContent = [headers, ...rows]
            .map(row => row.map(field => `"${field}"`).join(','))
            .join('\n');
          
          return csvContent;
        } else {
          return JSON.stringify(exceptions, null, 2);
        }
      })
    );
  }

  private createSampleExceptions(): Exception[] {
    return [
      {
        id: 'sample-001',
        exceptionNumber: 'EXC-2025-0001',
        category: ExceptionCategory.OVERPAYMENT,
        severity: 'HIGH',
        entityType: 'PAYMENT',
        entityId: 'sample-payment-1',
        entityNumber: 'PAY-2025-0001',
        vendorId: 'sample-vendor-1',
        vendorName: 'Sample Vendor',
        customerId: 'sample-customer-1',
        customerName: 'Sample Customer',
        expectedAmount: 1000,
        actualAmount: 1200,
        variance: 200,
        variancePercent: 20,
        errorCode: 'SAMPLE_001',
        errorMessage: 'Sample overpayment detected',
        description: 'This is a sample exception for testing',
        occurredAt: new Date(),
        detectedAt: new Date(),
        status: ExceptionStatus.OPEN,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
  }
}
