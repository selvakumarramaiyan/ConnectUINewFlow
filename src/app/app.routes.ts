
import { Routes } from '@angular/router';

import { SIDEBAR_PROJECTS } from './layouts/data/sidebar-menu.data';
import { SidebarMenuItem } from './layouts/models/sidebar-menu.model';

import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

// Generate placeholder routes from sidebar menu items.
function createMenuRoutes(items: SidebarMenuItem[]): Routes {

  const routes: Routes = [];

  for (const item of items) {

    // Parent menus only expand/collapse.
    if (item.children?.length) {
      routes.push(...createMenuRoutes(item.children));
      continue;
    }

    if (!item.route) continue;

    const routePath = item.route.replace(/^\/app\//, '');

    routes.push({
      path: routePath,
      title: 'CONNECT',
      data: {
        pageTitle: item.label
      },
      loadComponent: () =>
        import('./features/placeholder/placeholder')
          .then(m => m.Placeholder)
    });
  }

  return routes;
}

const menuRoutes: Routes = SIDEBAR_PROJECTS.flatMap(
  project => createMenuRoutes(project.items)
);

export const routes: Routes = [

  // Default route
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login'
  },

  // Login
  {
    path: 'login',
    title: 'CONNECT',
    loadComponent: () =>
      import('./features/auth/login/login')
        .then(m => m.Login)
  },

  // Forgot Password
  {
    path: 'forgot-password',
    title: 'CONNECT',
    loadComponent: () =>
      import('./features/auth/forgotpassword/forgotpassword')
        .then(m => m.Forgotpassword)
  },

  // OTP
  {
    path: 'otp',
    title: 'CONNECT',
    loadComponent: () =>
      import('./features/auth/otp/otp')
        .then(m => m.Otp)
  },

  // Reset Password
  {
    path: 'reset-password',
    title: 'CONNECT',
    loadComponent: () =>
      import('./features/auth/reset-password/reset-password')
        .then(m => m.ResetPassword)
  },

  // Access Denied
  {
    path: 'access-denied',
    title: 'Access Denied | CONNECT',
    data: {
      pageTitle: 'Access Denied'
    },
    loadComponent: () =>
      import('./features/placeholder/placeholder')
        .then(m => m.Placeholder)
  },

  // Existing profile routes outside main layout
  {
    path: 'connect/my-profile',
    title: 'CONNECT',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./shared/components/userprofile/my-profile/my-profile')
        .then(m => m.MyProfile)
  },
  {
    path: 'connect/change-password',
    title: 'CONNECT',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./shared/components/userprofile/change-password/change-password')
        .then(m => m.ChangePassword)
  },
  {
    path: 'connect/login-history',
    title: 'CONNECT',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./shared/components/userprofile/login-history/login-history')
        .then(m => m.LoginHistory)
  },

  // Main application
  {
    path: 'app',
    canActivate: [authGuard],
    canActivateChild: [roleGuard],

    loadComponent: () =>
      import('./layouts/main-layout/main-layout')
        .then(m => m.MainLayout),

    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'connect/dashboard'
      },
      {
        path: 'connect/dashboard',
        title: 'Dashboard | CONNECT',
        loadComponent: () =>
          import('./features/dashboard/dashboard')
            .then(m => m.Dashboard)
      },

      // Production
      {
        path: 'connect/production',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },

      // View SOP
      {
        path: 'connect/view-sop',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },

      // CAPA Tracker
      {
        path: 'connect/capa-tracker',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },

      // Analytics - By Client
      {
        path: 'connect/analytics/by-client',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },

      // Analytics - By Processor
      {
        path: 'connect/analytics/by-processor',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },

      // Analytics - Employee Monitor
      {
        path: 'connect/analytics/employee-monitor',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },

      // Reports
      {
        path: 'connect/reports',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },

      // USER MANAGEMENT - LIST
      {
        path: 'connect/setting/user-management',
        title: 'User Management | CONNECT',
        loadComponent: () =>
          import('./features/setting/user-list/user-list')
            .then(m => m.UserList)
      },

      // USER MANAGEMENT - ADD
      {
        path: 'connect/setting/user-management/add',
        title: 'Add User | CONNECT',
        loadComponent: () =>
          import('./features/setting/userlist-addupdate/userlist-addupdate')
            .then(m => m.UserlistAddupdate)
      },

      // USER MANAGEMENT - EDIT
      {
        path: 'connect/setting/user-management/:id/edit',
        title: 'Edit User | CONNECT',
        loadComponent: () =>
          import('./features/setting/userlist-addupdate/userlist-addupdate')
            .then(m => m.UserlistAddupdate)
      },

      // CLIENT MANAGEMENT - LIST
      {
        path: 'connect/setting/client-management',
        title: 'Client Management | CONNECT',
        loadComponent: () =>
          import('./features/setting/client-list/client-list')
            .then(m => m.ClientList)
      },

      // CLIENT MANAGEMENT - ADD
      {
        path: 'connect/setting/client-management/add',
        title: 'Add Client | CONNECT',
        loadComponent: () =>
          import('./features/setting/clientlist-addupdate/clientlist-addupdate')
            .then(m => m.ClientlistAddupdate)
      },

      // CLIENT MANAGEMENT - EDIT
      {
        path: 'connect/setting/client-management/:id/edit',
        title: 'Edit Client | CONNECT',
        loadComponent: () =>
          import('./features/setting/clientlist-addupdate/clientlist-addupdate')
            .then(m => m.ClientlistAddupdate)
      },

      // Add SOP
      {
        path: 'connect/setting/add-sop',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },

      // SPLI - BDM
      {
        path: 'connect/setting/spli/bdm',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },

      // SPLI - Agency
      {
        path: 'connect/setting/spli/agency',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },

      // User profile - My Profile
      {
        path: 'connect/user-profile/my-profile',
        title: 'My Profile | CONNECT',
        loadComponent: () =>
          import('./shared/components/userprofile/my-profile/my-profile')
            .then(m => m.MyProfile)
      },

      // User profile - Change Password
      {
        path: 'connect/user-profile/change-password',
        title: 'Change Password | CONNECT',
        loadComponent: () =>
          import('./shared/components/userprofile/change-password/change-password')
            .then(m => m.ChangePassword)
      },

      // User profile - Login History
      {
        path: 'connect/user-profile/login-history',
        title: 'Login History | CONNECT',
        loadComponent: () =>
          import('./shared/components/userprofile/login-history/login-history')
            .then(m => m.LoginHistory)
      },

      // Generated routes for unfinished Connect Portal
      // and Learn Hub screens. Must remain last.
      ...menuRoutes
    ]
  },

  // Unknown routes
  {
    path: '**',
    redirectTo: 'login'
  }
];
