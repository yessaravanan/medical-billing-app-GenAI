import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'landing',
    loadComponent: () => import('./pages/landing/landing').then(m => m.LandingComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'home',
    loadComponent: () => import('./pages/landing/landing').then(m => m.LandingComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'vendors',
    loadChildren: () => import('./pages/vendors/vendors.routes').then(m => m.vendorRoutes),
    canActivate: [AuthGuard]
  },
  {
    path: 'customers',
    loadChildren: () => import('./pages/customers/customers.routes').then(m => m.customerRoutes),
    canActivate: [AuthGuard]
  },
  {
    path: 'bills',
    loadChildren: () => import('./pages/bills/bills.routes').then(m => m.billRoutes),
    canActivate: [AuthGuard]
  },
  {
    path: 'payments',
    loadChildren: () => import('./pages/payments/payments.routes').then(m => m.paymentRoutes),
    canActivate: [AuthGuard]
  },
  {
    path: 'reports',
    loadComponent: () => import('./pages/reports/reports.component').then(m => m.ReportsComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'insights',
    loadComponent: () => import('./pages/insights/insights').then(m => m.InsightsComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'exceptions',
    loadComponent: () => import('./pages/exceptions/exception-dashboard/exception-dashboard.component').then(m => m.ExceptionDashboardComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'exceptions/:id',
    loadComponent: () => import('./pages/exceptions/exception-details/exception-details.component').then(m => m.ExceptionDetailsComponent),
    canActivate: [AuthGuard]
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
