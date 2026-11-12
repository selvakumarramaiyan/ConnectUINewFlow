import { Routes } from '@angular/router';
import { SIDEBAR_PROJECTS } from './layouts/data/sidebar-menu.data';
import { SidebarMenuItem } from './layouts/models/sidebar-menu.model';

// Generate routes from sidebar menu configuration
function createMenuRoutes(items: SidebarMenuItem[]): Routes {
  const routes: Routes = [];

  for (const item of items) {
    // Parent menus only expand/collapse
    if (item.children?.length) {
      routes.push(...createMenuRoutes(item.children));
      continue;
    }
    if (!item.route) {
      continue;
    }

    // Convert /app/connect/production to connect/production
    const routePath = item.route.replace(/^\/app\//, '');

    // Connect Dashboard uses the real Dashboard component
    if (routePath === 'connect/dashboard') {
      routes.push({
        path: routePath,
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/dashboard/dashboard').then(m => m.Dashboard)
      });
      continue;
    }

    // Other menu items currently use Placeholder
    // routes.push({
    //   path: routePath,
    //   title: 'CONNECT',
    //   data: {
    //     pageTitle: item.label
    //   },
    //   loadComponent: () =>
    //     import('./features/placeholder/placeholder').then(m => m.Placeholder)
    // });
  }
  return routes;
}

// Collect routes from sidebar projects
const menuRoutes: Routes = SIDEBAR_PROJECTS.flatMap(
  project => createMenuRoutes(project.items)
);

// Application routes
export const routes: Routes = [
  // Default page
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login'
  },
  // Login page
  {
    path: 'login',
    title: 'CONNECT',
    loadComponent: () =>
      import('./features/auth/login/login').then(m => m.Login)
  },
  // Forgot Password
  {
    path: 'forgot-password',
    title: 'CONNECT',
    loadComponent: () =>
      import('./features/auth/forgotpassword/forgotpassword')
        .then(m => m.Forgotpassword)
  },

  // OTP Verification
  {
    path: 'otp',
    title: 'CONNECT',
    loadComponent: () =>
      import('./features/auth/otp/otp')
        .then(m => m.Otp)
  },
  {
    path: 'reset-password',
    title: 'CONNECT',
    loadComponent: () =>
      import('./features/auth/reset-password/reset-password')
        .then(m => m.ResetPassword)
  },

  // Profile menu pages
  // {
  //   path: 'connect/my-profile',
  //   title: 'CONNECT',
  //   data: { pageTitle: 'My Profile' },
  //   loadComponent: () =>
  //     import('./features/placeholder/placeholder').then(m => m.Placeholder)
  // },
  // {
  //   path: 'connect/change-password',
  //   title: 'CONNECT',
  //   data: { pageTitle: 'Change Password' },
  //   loadComponent: () =>
  //     import('./features/placeholder/placeholder').then(m => m.Placeholder)
  // },
  // {
  //   path: 'connect/login-history',
  //   title: 'CONNECT',
  //   data: { pageTitle: 'Login History' },
  //   loadComponent: () =>
  //     import('./features/placeholder/placeholder').then(m => m.Placeholder)
  // },


  // Main application layout
  {
    path: 'app',
    loadComponent: () =>
      import('./layouts/main-layout/main-layout').then(m => m.MainLayout),
    children: [
      // Default application dashboard
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'connect/dashboard'
      },
      // Automatically generated sidebar routes
      ...menuRoutes,
      // Legacy dashboard URL compatibility
      {
        path: 'dashboard',
        pathMatch: 'full',
        redirectTo: 'connect/dashboard'
      }
    ]
  },
  // Unknown routes
  {
    path: '**',
    redirectTo: 'login'
  }
];
