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
  {
    path: 'connect/my-profile',
    title: 'CONNECT',
    data: { pageTitle: 'My Profile' },
    loadComponent: () =>
      import('./shared/components/userprofile/my-profile/my-profile').then(m => m.MyProfile)
  },
  {
    path: 'connect/change-password',
    title: 'CONNECT',
    data: { pageTitle: 'Change Password' },
    loadComponent: () =>
      import('./shared/components/userprofile/change-password/change-password').then(m => m.ChangePassword)
  },
  {
    path: 'connect/login-history',
    title: 'CONNECT',
    data: { pageTitle: 'Login History' },
    loadComponent: () =>
      import('./shared/components/userprofile/login-history/login-history').then(m => m.LoginHistory)
  },


  // Main application layout
  {
    path: 'app',
    loadComponent: () =>
      import('./layouts/main-layout/main-layout').then(m => m.MainLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'connect/dashboard'
      },
      {
        path: 'connect/dashboard',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/dashboard/dashboard').then(m => m.Dashboard)
      },
      {
        path: 'connect/production',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },
      {
        path: 'connect/view-sop',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },
      {
        path: 'connect/capa-tracker',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },
      {
        path: 'connect/analytics/by-client',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },
      {
        path: 'connect/analytics/by-processor',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },
      {
        path: 'connect/analytics/employee-monitor',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },
      {
        path: 'connect/reports',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      // Users List
      {
        path: 'connect/setting/user-management',
        title: 'User Management | CONNECT',
        loadComponent: () =>
          import('./features/setting/user-list/user-list')
            .then(m => m.UserList)
      },

      // Add User
      {
        path: 'connect/setting/user-management/add',
        title: 'Add User | CONNECT',
        loadComponent: () =>
          import('./features/setting/userlist-addupdate/userlist-addupdate')
            .then(m => m.UserlistAddupdate)
      },

      // Edit User
      {
        path: 'connect/setting/user-management/:id/edit',
        title: 'Edit User | CONNECT',
        loadComponent: () =>
          import('./features/setting/userlist-addupdate/userlist-addupdate')
            .then(m => m.UserlistAddupdate)
      },
      {
        path: 'connect/setting/client-management',
        title: 'Client List | CONNECT',
        loadComponent: () =>
          import('./features/setting/client-list/client-list')
            .then(m => m.ClientList)
      },
      {
        path: 'connect/setting/client-management/add',
        title: 'Add Client | CONNECT',
        loadComponent: () =>
          import('./features/setting/clientlist-addupdate/clientlist-addupdate')
            .then(m => m.ClientlistAddupdate)
      },
      {
        path: 'connect/setting/client-management/:id/edit',
        title: 'Edit Client | CONNECT',
        loadComponent: () =>
          import('./features/setting/clientlist-addupdate/clientlist-addupdate')
            .then(m => m.ClientlistAddupdate)
      },
      {
        path: 'connect/setting/add-sop',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },
      {
        path: 'connect/setting/spli/bdm',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },
      {
        path: 'connect/setting/spli/agency',
        title: 'CONNECT',
        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },
      {
        path: 'connect/user-profile/my-profile',
        title: 'CONNECT',
        loadComponent: () =>
          import('./shared/components/userprofile/my-profile/my-profile').then(m => m.MyProfile)
      },
      {
        path: 'connect/user-profile/change-password',
        title: 'CONNECT',
        loadComponent: () =>
          import('./shared/components/userprofile/change-password/change-password').then(m => m.ChangePassword)
      },
      {
        path: 'connect/user-profile/login-history',
        title: 'CONNECT',
        loadComponent: () =>
          import('./shared/components/userprofile/login-history/login-history').then(m => m.LoginHistory)
      }
    ]
  },
  // Unknown routes
  {
    path: '**',
    redirectTo: 'login'
  }
];
