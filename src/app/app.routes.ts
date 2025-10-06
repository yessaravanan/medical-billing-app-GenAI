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
  // analytics route removed per request
  {
    path: '**',
    redirectTo: '/landing'
  }
];
