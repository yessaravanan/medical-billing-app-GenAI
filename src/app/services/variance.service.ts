import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, BehaviorSubject } from 'rxjs';
import { map, tap } from 'rxjs/operators';

import { 
  Variance, 
  VarianceByCategoryData, 
  VarianceByVendorData, 
  VarianceByDateData,
  VarianceSummary,
  VarianceFilters,
  VarianceCategory,
  VarianceType,
  VarianceStatus,
  VarianceSeverity
} from '../models/variance.model';

@Injectable({
  providedIn: 'root'
})
export class VarianceService {
  private variancesSubject = new BehaviorSubject<Variance[]>([]);
  public variances$ = this.variancesSubject.asObservable();

  constructor(private http: HttpClient) {}

  getVariances(): Observable<Variance[]> {
    return this.http.get<Variance[]>('/assets/data/variances.json').pipe(
      map(variances => 
        variances.map(variance => ({
          ...variance,
          dateOccurred: new Date(variance.dateOccurred),
          createdAt: new Date(variance.createdAt),
          updatedAt: new Date(variance.updatedAt)
        }))
      ),
      tap(variances => this.variancesSubject.next(variances))
    );
  }

  getVariancesByCategory(): Observable<VarianceByCategoryData[]> {
    return this.variances$.pipe(
      map(variances => {
        const categoryMap = new Map<string, VarianceByCategoryData>();
        
        variances.forEach(variance => {
          const key = variance.category;
          if (!categoryMap.has(key)) {
            categoryMap.set(key, {
              category: variance.category,
              count: 0,
              totalAmount: 0,
              criticalCount: 0,
              highCount: 0,
              mediumCount: 0,
              lowCount: 0,
              percentageOfTotal: 0,
              types: {}
            });
          }
          
          const categoryData = categoryMap.get(key)!;
          categoryData.count++;
          categoryData.totalAmount += variance.amount;
          
          // Count by severity
          switch (variance.severity) {
            case VarianceSeverity.CRITICAL:
              categoryData.criticalCount++;
              break;
            case VarianceSeverity.HIGH:
              categoryData.highCount++;
              break;
            case VarianceSeverity.MEDIUM:
              categoryData.mediumCount++;
              break;
            case VarianceSeverity.LOW:
              categoryData.lowCount++;
              break;
          }
          
          // Count by type
          if (!categoryData.types[variance.type]) {
            categoryData.types[variance.type] = 0;
          }
          categoryData.types[variance.type]++;
        });
        
        const totalVariances = variances.length;
        const result = Array.from(categoryMap.values());
        
        // Calculate percentages
        result.forEach(category => {
          category.percentageOfTotal = (category.count / totalVariances) * 100;
        });
        
        return result.sort((a, b) => b.count - a.count);
      })
    );
  }

  getVariancesByVendor(): Observable<VarianceByVendorData[]> {
    return this.variances$.pipe(
      map(variances => {
        const vendorMap = new Map<string, VarianceByVendorData>();
        
        variances.forEach(variance => {
          const key = variance.vendorId;
          if (!vendorMap.has(key)) {
            vendorMap.set(key, {
              vendorId: variance.vendorId,
              vendorName: variance.vendorName,
              totalVariances: 0,
              variancesByCategory: {},
              totalAmount: 0,
              averageResolutionTime: 0,
              openVariances: 0,
              resolvedVariances: 0,
              criticalVariances: 0
            });
          }
          
          const vendorData = vendorMap.get(key)!;
          vendorData.totalVariances++;
          vendorData.totalAmount += variance.amount;
          
          // Count by category
          if (!vendorData.variancesByCategory[variance.category]) {
            vendorData.variancesByCategory[variance.category] = 0;
          }
          vendorData.variancesByCategory[variance.category]++;
          
          // Count by status
          if (variance.status === VarianceStatus.OPEN || variance.status === VarianceStatus.IN_PROGRESS) {
            vendorData.openVariances++;
          } else if (variance.status === VarianceStatus.RESOLVED || variance.status === VarianceStatus.CLOSED) {
            vendorData.resolvedVariances++;
          }
          
          // Count critical variances
          if (variance.severity === VarianceSeverity.CRITICAL) {
            vendorData.criticalVariances++;
          }
        });
        
        return Array.from(vendorMap.values()).sort((a, b) => b.totalVariances - a.totalVariances);
      })
    );
  }

  getVariancesByDateRange(startDate: Date, endDate: Date, groupBy: 'day' | 'week' | 'month' = 'day'): Observable<VarianceByDateData[]> {
    return this.variances$.pipe(
      map(variances => {
        const filteredVariances = variances.filter(variance => 
          variance.dateOccurred >= startDate && variance.dateOccurred <= endDate
        );
        
        const dateMap = new Map<string, VarianceByDateData>();
        
        filteredVariances.forEach(variance => {
          let dateKey: string;
          const date = new Date(variance.dateOccurred);
          
          switch (groupBy) {
            case 'day':
              dateKey = date.toISOString().split('T')[0];
              break;
            case 'week':
              const weekStart = new Date(date);
              weekStart.setDate(date.getDate() - date.getDay());
              dateKey = weekStart.toISOString().split('T')[0];
              break;
            case 'month':
              dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`;
              break;
            default:
              dateKey = date.toISOString().split('T')[0];
          }
          
          if (!dateMap.has(dateKey)) {
            dateMap.set(dateKey, {
              date: dateKey,
              totalVariances: 0,
              variancesByCategory: {},
              variancesBySeverity: {
                critical: 0,
                high: 0,
                medium: 0,
                low: 0
              },
              totalAmount: 0,
              resolvedCount: 0,
              openCount: 0
            });
          }
          
          const dateData = dateMap.get(dateKey)!;
          dateData.totalVariances++;
          dateData.totalAmount += variance.amount;
          
          // Count by category
          if (!dateData.variancesByCategory[variance.category]) {
            dateData.variancesByCategory[variance.category] = 0;
          }
          dateData.variancesByCategory[variance.category]++;
          
          // Count by severity
          switch (variance.severity) {
            case VarianceSeverity.CRITICAL:
              dateData.variancesBySeverity.critical++;
              break;
            case VarianceSeverity.HIGH:
              dateData.variancesBySeverity.high++;
              break;
            case VarianceSeverity.MEDIUM:
              dateData.variancesBySeverity.medium++;
              break;
            case VarianceSeverity.LOW:
              dateData.variancesBySeverity.low++;
              break;
          }
          
          // Count by status
          if (variance.status === VarianceStatus.RESOLVED || variance.status === VarianceStatus.CLOSED) {
            dateData.resolvedCount++;
          } else {
            dateData.openCount++;
          }
        });
        
        return Array.from(dateMap.values()).sort((a, b) => a.date.localeCompare(b.date));
      })
    );
  }

  filterVariances(filters: VarianceFilters): Observable<Variance[]> {
    return this.variances$.pipe(
      map(variances => {
        let filtered = [...variances];
        
        if (filters.categories && filters.categories.length > 0) {
          filtered = filtered.filter(v => filters.categories!.includes(v.category));
        }
        
        if (filters.types && filters.types.length > 0) {
          filtered = filtered.filter(v => filters.types!.includes(v.type));
        }
        
        if (filters.vendors && filters.vendors.length > 0) {
          filtered = filtered.filter(v => filters.vendors!.includes(v.vendorId));
        }
        
        if (filters.severities && filters.severities.length > 0) {
          filtered = filtered.filter(v => filters.severities!.includes(v.severity));
        }
        
        if (filters.statuses && filters.statuses.length > 0) {
          filtered = filtered.filter(v => filters.statuses!.includes(v.status));
        }
        
        if (filters.startDate) {
          filtered = filtered.filter(v => v.dateOccurred >= filters.startDate!);
        }
        
        if (filters.endDate) {
          filtered = filtered.filter(v => v.dateOccurred <= filters.endDate!);
        }
        
        if (filters.searchTerm) {
          const searchLower = filters.searchTerm.toLowerCase();
          filtered = filtered.filter(v => 
            v.varianceNumber.toLowerCase().includes(searchLower) ||
            v.vendorName.toLowerCase().includes(searchLower) ||
            v.description.toLowerCase().includes(searchLower)
          );
        }
        
        return filtered;
      })
    );
  }

  getVarianceSummary(): Observable<VarianceSummary> {
    return this.variances$.pipe(
      map(variances => {
        const totalVariances = variances.length;
        const openVariances = variances.filter(v => v.status === VarianceStatus.OPEN || v.status === VarianceStatus.IN_PROGRESS).length;
        const resolvedVariances = variances.filter(v => v.status === VarianceStatus.RESOLVED || v.status === VarianceStatus.CLOSED).length;
        
        const criticalVariances = variances.filter(v => v.severity === VarianceSeverity.CRITICAL).length;
        const highVariances = variances.filter(v => v.severity === VarianceSeverity.HIGH).length;
        const mediumVariances = variances.filter(v => v.severity === VarianceSeverity.MEDIUM).length;
        const lowVariances = variances.filter(v => v.severity === VarianceSeverity.LOW).length;
        
        const totalFinancialImpact = variances.reduce((sum, v) => sum + v.amount, 0);
        
        // Calculate average resolution time (simplified)
        const resolvedVars = variances.filter(v => v.status === VarianceStatus.RESOLVED || v.status === VarianceStatus.CLOSED);
        const averageResolutionTime = resolvedVars.length > 0 ? 
          resolvedVars.reduce((sum, v) => {
            const daysDiff = Math.floor((v.updatedAt.getTime() - v.dateOccurred.getTime()) / (1000 * 60 * 60 * 24));
            return sum + daysDiff;
          }, 0) / resolvedVars.length : 0;
        
        return {
          totalVariances,
          openVariances,
          resolvedVariances,
          criticalVariances,
          highVariances,
          mediumVariances,
          lowVariances,
          totalFinancialImpact,
          averageResolutionTime,
          variancesByCategory: [], // Will be populated by getVariancesByCategory
          topVendorsByVariances: [], // Will be populated by getVariancesByVendor
          recentVariances: variances
            .sort((a, b) => b.dateOccurred.getTime() - a.dateOccurred.getTime())
            .slice(0, 10)
        };
      })
    );
  }
}
