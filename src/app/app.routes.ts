import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/landing',
    pathMatch: 'full'
  },
  {
    path: 'landing',
    loadComponent: () => import('./pages/landing/landing').then(m => m.LandingComponent)
  },
  {
    path: 'home',
    loadComponent: () => import('./pages/landing/landing').then(m => m.LandingComponent)
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent)
  },
  {
    path: 'vendors',
    loadChildren: () => import('./pages/vendors/vendors.routes').then(m => m.vendorRoutes)
  },
  {
    path: 'customers',
    loadChildren: () => import('./pages/customers/customers.routes').then(m => m.customerRoutes)
  },
  {
    path: 'bills',
    loadChildren: () => import('./pages/bills/bills.routes').then(m => m.billRoutes)
  },
  {
    path: 'payments',
    loadChildren: () => import('./pages/payments/payments.routes').then(m => m.paymentRoutes)
  },
  {
    path: 'reports',
    loadComponent: () => import('./pages/reports/reports.component').then(m => m.ReportsComponent)
  },
  {
    path: 'insights',
    loadComponent: () => import('./pages/insights/insights').then(m => m.InsightsComponent)
  },
  {
    path: 'exceptions',
    loadComponent: () => import('./pages/exceptions/exception-dashboard/exception-dashboard.component').then(m => m.ExceptionDashboardComponent)
  },
  {
    path: 'exceptions/:id',
    loadComponent: () => import('./pages/exceptions/exception-details/exception-details.component').then(m => m.ExceptionDetailsComponent)
  },
  // {
  //   path: 'anomaly-detection',
  //   loadComponent: () => import('./pages/insights/anomaly-detection/anomaly-detection.component').then(m => m.AnomalyDetectionComponent)
  // // },
  // {
  //   path: 'price-anomalies',
  //   loadComponent: () => import('./pages/insights/price-anomaly-dashboard/price-anomaly-dashboard.component').then(m => m.PriceAnomalyDashboardComponent)
  // },
  // analytics route removed per request
  {
    path: '**',
    redirectTo: '/landing'
  }
];
