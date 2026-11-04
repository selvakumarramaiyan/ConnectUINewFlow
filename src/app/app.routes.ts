import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login'
  },
  {
    path: 'login',
    title: 'CONNECT | Login',
    loadComponent: () =>
      import('./features/auth/login/login')
        .then(m => m.Login)
  },
  {
    path: 'app',
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard'
      },
    //   {
    //     path: 'dashboard',
    //     title: 'CONNECT | Dashboard',
    //     loadComponent: () =>
    //       import('./features/dashboard/dashboard/dashboard/dashboard/')
    //         .then(m => m.Dashboard)
    //   }
    ]
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];