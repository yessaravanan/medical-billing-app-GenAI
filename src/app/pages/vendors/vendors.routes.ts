import { Routes } from '@angular/router';

export const vendorRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./vendor-list/vendor-list.component').then(m => m.VendorListComponent)
  },
  {
    path: 'new',
    loadComponent: () => import('./vendor-form/vendor-form.component').then(m => m.VendorFormComponent)
  },
  {
    path: 'edit/:id',
    loadComponent: () => import('./vendor-form/vendor-form.component').then(m => m.VendorFormComponent)
  },
  {
    path: 'view/:id',
    loadComponent: () => import('./vendor-details/vendor-details.component').then(m => m.VendorDetailsComponent)
  }
];
