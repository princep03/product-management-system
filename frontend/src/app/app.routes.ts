import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./components/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./components/auth/register/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./components/layout/layout.component').then((m) => m.LayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./components/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'categories',
        loadComponent: () => import('./components/categories/category-list/category-list.component').then((m) => m.CategoryListComponent),
      },
      {
        path: 'products',
        loadComponent: () => import('./components/products/product-list/product-list.component').then((m) => m.ProductListComponent),
      },
      {
        path: 'products/bulk-upload',
        loadComponent: () => import('./components/products/bulk-upload/bulk-upload.component').then((m) => m.BulkUploadComponent),
      },
      {
        path: 'users',
        loadComponent: () => import('./components/users/user-list/user-list.component').then((m) => m.UserListComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
