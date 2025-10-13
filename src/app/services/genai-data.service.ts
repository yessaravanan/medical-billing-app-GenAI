import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, combineLatest } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { BillService } from './bill.service';
import { PaymentService } from './payment.service';
import { CustomerService } from './customer.service';
import { VendorService } from './vendor.service';
import { ExceptionService } from './exception.service';
import { SystemData } from './gemini.service';

@Injectable({
  providedIn: 'root'
})
export class GenaiDataService {
  private dataCache: SystemData | null = null;
  private cacheTimestamp: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  constructor(
    private http: HttpClient,
    private billService: BillService,
    private paymentService: PaymentService,
    private customerService: CustomerService,
    private vendorService: VendorService,
    private exceptionService: ExceptionService
  ) {}

  /**
   * Get comprehensive system data for GenAI processing
   */
  getSystemData(forceRefresh: boolean = false): Observable<SystemData> {
    // Check cache first (unless force refresh is requested)
    if (!forceRefresh && this.dataCache && this.isCacheValid()) {
      console.log('🔍 [DEBUG] GenaiDataService: Using cached data');
      return of(this.dataCache);
    }
    
    if (forceRefresh) {
      console.log('🔍 [DEBUG] GenaiDataService: Force refresh requested, clearing cache');
      this.clearCache();
    }

    // Gather data from all services
    console.log('🔍 [DEBUG] GenaiDataService: Starting to gather data from all services...');
    return combineLatest([
      this.billService.getAllBills(),
      this.paymentService.getAllPayments(),
      this.customerService.getAllCustomers(),
      this.vendorService.getAllVendors(),
      this.exceptionService.getAllExceptions().pipe(
        catchError(() => of([])) // Handle case where exceptions might not be available
      )
    ]).pipe(
      map(([bills, payments, customers, vendors, exceptions]) => {
        console.log('🔍 [DEBUG] GenaiDataService: All services completed, formatting data...');
        console.log('🔍 [DEBUG] GenaiDataService: Data counts - Bills:', bills.length, 'Payments:', payments.length, 'Customers:', customers.length, 'Vendors:', vendors.length, 'Exceptions:', exceptions.length);
        const systemData = this.formatSystemData(bills, payments, customers, vendors, exceptions);
        
        // Cache the data
        this.dataCache = systemData;
        this.cacheTimestamp = Date.now();
        
        console.log('🔍 [DEBUG] GenaiDataService: Data formatting completed, returning system data');
        return systemData;
      }),
      catchError(error => {
        console.error('Error gathering system data:', error);
        // Return minimal data structure on error
        return of(this.getMinimalSystemData());
      })
    );
  }

  /**
   * Get fresh system data (bypass cache)
   */
  getFreshSystemData(): Observable<SystemData> {
    this.clearCache();
    return this.getSystemData();
  }


  /**
   * Format raw data into SystemData structure
   */
  private formatSystemData(
    bills: any[],
    payments: any[],
    customers: any[],
    vendors: any[],
    exceptions: any[]
  ): SystemData {
    // Calculate summary statistics
    const totalRevenue = bills.reduce((sum, bill) => sum + (bill.totalAmount || 0), 0);
    const totalCollected = payments.reduce((sum, payment) => sum + (payment.amount || 0), 0);
    const outstandingBalance = totalRevenue - totalCollected;
    
    // Calculate yearly breakdown
    const yearlyStats = this.calculateYearlyStats(bills, payments);
    
    // Return all data, not just recent items
    return {
      bills: bills,
      payments: payments,
      customers: customers,
      vendors: vendors,
      exceptions: exceptions || [],
      yearlyStats,
      summary: {
        totalBills: bills.length,
        totalPayments: payments.length,
        totalCustomers: customers.length,
        totalVendors: vendors.length,
        outstandingBalance,
        totalRevenue,
        totalCollected,
        totalExceptions: exceptions?.length || 0
      }
    };
  }

  /**
   * Calculate yearly statistics
   */
  private calculateYearlyStats(bills: any[], payments: any[]): any {
    const yearlyStats: any = {};
    
    // Process bills by year
    bills.forEach(bill => {
      const year = new Date(bill.createdAt || bill.date).getFullYear().toString();
      if (!yearlyStats[year]) {
        yearlyStats[year] = {
          bills: 0,
          payments: 0,
          totalRevenue: 0,
          totalCollected: 0,
          outstandingBalance: 0
        };
      }
      yearlyStats[year].bills++;
      yearlyStats[year].totalRevenue += bill.totalAmount || 0;
    });

    // Process payments by year
    payments.forEach(payment => {
      const year = new Date(payment.paymentDate || payment.createdAt).getFullYear().toString();
      if (!yearlyStats[year]) {
        yearlyStats[year] = {
          bills: 0,
          payments: 0,
          totalRevenue: 0,
          totalCollected: 0,
          outstandingBalance: 0
        };
      }
      yearlyStats[year].payments++;
      yearlyStats[year].totalCollected += payment.amount || 0;
    });

    // Calculate outstanding balance for each year
    Object.keys(yearlyStats).forEach(year => {
      yearlyStats[year].outstandingBalance = 
        yearlyStats[year].totalRevenue - yearlyStats[year].totalCollected;
    });

    return yearlyStats;
  }

  /**
   * Get minimal system data when services fail
   */
  private getMinimalSystemData(): SystemData {
    return {
      bills: [],
      payments: [],
      customers: [],
      vendors: [],
      exceptions: [],
      yearlyStats: {},
      summary: {
        totalBills: 0,
        totalPayments: 0,
        totalCustomers: 0,
        totalVendors: 0,
        outstandingBalance: 0,
        totalRevenue: 0,
        totalCollected: 0,
        totalExceptions: 0
      }
    };
  }

  /**
   * Check if cache is still valid
   */
  private isCacheValid(): boolean {
    return Date.now() - this.cacheTimestamp < this.CACHE_DURATION;
  }

  /**
   * Clear the data cache
   */
  clearCache(): void {
    this.dataCache = null;
    this.cacheTimestamp = 0;
    console.log('🔍 [DEBUG] GenaiDataService: Cache cleared');
  }

  /**
   * Get specific data insights for common queries
   */
  getDataInsights(): Observable<any> {
    return this.getSystemData().pipe(
      map(systemData => ({
        // Financial insights
        collectionRate: systemData.summary.totalRevenue > 0 
          ? (systemData.summary.totalCollected / systemData.summary.totalRevenue) * 100 
          : 0,
        
        // Operational insights
        averageBillAmount: systemData.summary.totalBills > 0 
          ? systemData.summary.totalRevenue / systemData.summary.totalBills 
          : 0,
        
        averagePaymentAmount: systemData.summary.totalPayments > 0 
          ? systemData.summary.totalCollected / systemData.summary.totalPayments 
          : 0,
        
        // Status breakdowns
        billStatusBreakdown: this.getBillStatusBreakdown(systemData.bills),
        paymentStatusBreakdown: this.getPaymentStatusBreakdown(systemData.payments),
        vendorStatusBreakdown: this.getVendorStatusBreakdown(systemData.vendors),
        
        // Recent activity
        recentActivity: this.getRecentActivity(systemData),
        
        // Trends
        monthlyTrends: this.getMonthlyTrends(systemData),
        
        // Alerts
        alerts: this.generateAlerts(systemData)
      }))
    );
  }

  /**
   * Get bill status breakdown
   */
  private getBillStatusBreakdown(bills: any[]): any {
    const breakdown: any = {};
    bills.forEach(bill => {
      const status = bill.status || 'UNKNOWN';
      breakdown[status] = (breakdown[status] || 0) + 1;
    });
    return breakdown;
  }

  /**
   * Get payment status breakdown
   */
  private getPaymentStatusBreakdown(payments: any[]): any {
    const breakdown: any = {};
    payments.forEach(payment => {
      const status = payment.status || 'UNKNOWN';
      breakdown[status] = (breakdown[status] || 0) + 1;
    });
    return breakdown;
  }

  /**
   * Get vendor status breakdown
   */
  private getVendorStatusBreakdown(vendors: any[]): any {
    const breakdown: any = {};
    vendors.forEach(vendor => {
      const status = vendor.status || vendor.isActive ? 'ACTIVE' : 'INACTIVE';
      breakdown[status] = (breakdown[status] || 0) + 1;
    });
    return breakdown;
  }

  /**
   * Get recent activity summary
   */
  private getRecentActivity(systemData: SystemData): any {
    const now = new Date();
    const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    return {
      recentBills: systemData.bills.filter(bill => 
        new Date(bill.createdAt || bill.date) > lastWeek
      ).length,
      
      recentPayments: systemData.payments.filter(payment => 
        new Date(payment.paymentDate || payment.createdAt) > lastWeek
      ).length,
      
      recentCustomers: systemData.customers.filter(customer => 
        new Date(customer.createdAt) > lastWeek
      ).length,
      
      recentExceptions: (systemData.exceptions || []).filter(exception => 
        new Date(exception.createdAt || exception.date) > lastWeek
      ).length
    };
  }

  /**
   * Get monthly trends
   */
  private getMonthlyTrends(systemData: SystemData): any {
    const trends: any = {};
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                   'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    // Initialize all months
    months.forEach(month => {
      trends[month] = { bills: 0, payments: 0, revenue: 0, collected: 0 };
    });
    
    // Process bills
    systemData.bills.forEach(bill => {
      const date = new Date(bill.createdAt || bill.date);
      const month = months[date.getMonth()];
      trends[month].bills++;
      trends[month].revenue += bill.totalAmount || 0;
    });
    
    // Process payments
    systemData.payments.forEach(payment => {
      const date = new Date(payment.paymentDate || payment.createdAt);
      const month = months[date.getMonth()];
      trends[month].payments++;
      trends[month].collected += payment.amount || 0;
    });
    
    return trends;
  }

  /**
   * Generate system alerts
   */
  private generateAlerts(systemData: SystemData): string[] {
    const alerts: string[] = [];
    
    // High outstanding balance
    if (systemData.summary.outstandingBalance > systemData.summary.totalRevenue * 0.3) {
      alerts.push('High outstanding balance detected');
    }
    
    // Low collection rate
    const collectionRate = systemData.summary.totalRevenue > 0 
      ? (systemData.summary.totalCollected / systemData.summary.totalRevenue) * 100 
      : 0;
    if (collectionRate < 70) {
      alerts.push('Collection rate is below 70%');
    }
    
    // Recent exceptions
    const recentExceptions = (systemData.exceptions || []).filter(exception => {
      const date = new Date(exception.createdAt || exception.date);
      const lastWeek = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      return date > lastWeek;
    });
    if (recentExceptions.length > 5) {
      alerts.push('High number of recent exceptions');
    }
    
    return alerts;
  }

  /**
   * Get variance data for variance-related queries
   */
  getVarianceData(): Observable<SystemData> {
    console.log('🔍 [DEBUG] GenaiDataService: Loading dedicated variance data files...');
    
    // Load dedicated variance data files
    return combineLatest([
      this.loadVarianceExceptions(),
      this.loadVariances(),
      this.loadVendorVarianceData()
    ]).pipe(
      map(([varianceExceptions, variances, vendorVarianceData]) => {
        console.log('🔍 [DEBUG] GenaiDataService: Variance data loaded - Exceptions:', varianceExceptions.length, 'Variances:', variances.length, 'Vendor Data:', vendorVarianceData.length);
        
        // Create a specialized SystemData structure for variance analysis
        const varianceSystemData: SystemData = {
          bills: [], // Not needed for variance analysis
          payments: [], // Not needed for variance analysis
          customers: [], // Not needed for variance analysis
          vendors: [], // Not needed for variance analysis
          exceptions: variances, // Use variances data instead of varianceExceptions
          yearlyStats: {},
          summary: {
            totalBills: 0,
            totalPayments: 0,
            totalCustomers: 0,
            totalVendors: 0,
            outstandingBalance: 0,
            totalRevenue: 0,
            totalCollected: 0,
            totalExceptions: variances.length // Use variances count
          },
          // Add variance-specific data
          varianceData: {
            variances: variances,
            vendorVarianceData: vendorVarianceData,
            varianceExceptions: varianceExceptions,
            dataType: 'variance',
            description: 'Variance analysis data for price, cost, and budget variance insights'
          }
        };
        
        console.log('🔍 [DEBUG] GenaiDataService: Variance system data created successfully');
        return varianceSystemData;
      }),
      catchError(error => {
        console.error('Error loading variance data:', error);
        // Fallback to standard system data if variance files fail
        return this.getSystemData();
      })
    );
  }

  /**
   * Load variance exceptions from dedicated file
   */
  private loadVarianceExceptions(): Observable<any[]> {
    console.log('🔍 [DEBUG] GenaiDataService: Loading variance exceptions from variance-exceptions.json...');
    return this.http.get<any[]>('/assets/data/variance-exceptions.json').pipe(
      map(data => {
        console.log('🔍 [DEBUG] GenaiDataService: Loaded variance exceptions:', data.length);
        return data || [];
      }),
      catchError(error => {
        console.error('Error loading variance exceptions, falling back to regular exceptions:', error);
        // Fallback to regular exceptions if variance-exceptions.json doesn't exist
        return this.exceptionService.getAllExceptions().pipe(
          catchError(() => of([]))
        );
      })
    );
  }

  /**
   * Load variances from dedicated file
   */
  private loadVariances(): Observable<any[]> {
    console.log('🔍 [DEBUG] GenaiDataService: Loading variances from variances.json...');
    return this.http.get<any[]>('/assets/data/variances.json').pipe(
      map(data => {
        console.log('🔍 [DEBUG] GenaiDataService: Loaded variances:', data.length);
        return data || [];
      }),
      catchError(error => {
        console.error('Error loading variances.json:', error);
        return of([]);
      })
    );
  }

  /**
   * Load vendor variance data from dedicated file
   */
  private loadVendorVarianceData(): Observable<any[]> {
    console.log('🔍 [DEBUG] GenaiDataService: Loading vendor variance data from vendor-variance-data.json...');
    return this.http.get<any[]>('/assets/data/vendor-variance-data.json').pipe(
      map(data => {
        console.log('🔍 [DEBUG] GenaiDataService: Loaded vendor variance data:', data.length);
        return data || [];
      }),
      catchError(error => {
        console.error('Error loading vendor-variance-data.json:', error);
        return of([]);
      })
    );
  }
}
