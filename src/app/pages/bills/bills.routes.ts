import { Routes } from '@angular/router';

export const billRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./bill-list/bill-list.component').then(m => m.BillListComponent)
  },
  {
    path: 'new',
    loadComponent: () => import('./bill-form/bill-form.component').then(m => m.BillFormComponent)
  },
  {
    path: 'edit/:id',
    loadComponent: () => import('./bill-form/bill-form.component').then(m => m.BillFormComponent)
  },
  {
    path: 'view/:id',
    loadComponent: () => import('./bill-details/bill-details.component').then(m => m.BillDetailsComponent)
  }
];
