
import { Routes } from '@angular/router';
import { SIDEBAR_PROJECTS } from './layouts/data/sidebar-menu.data';
import { SidebarMenuItem } from './layouts/models/sidebar-menu.model';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

// Generate placeholder routes from sidebar menu items
function createMenuRoutes(items: SidebarMenuItem[]): Routes {
  const routes: Routes = [];

  for (const item of items) {
    // Parent menus only expand/collapse
    if (item.children?.length) {
      routes.push(...createMenuRoutes(item.children));
      continue;
    }

    if (!item.route) continue;

    const routePath = item.route.replace(/^\/app\//, '');

    routes.push({
      path: routePath,

      data: { pageTitle: item.label },
      loadComponent: () =>
        import('./features/placeholder/placeholder').then(m => m.Placeholder)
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

    loadComponent: () =>
      import('./features/auth/login/login').then(m => m.Login)
  },

  // Forgot Password
  {
    path: 'forgot-password',

    loadComponent: () =>
      import('./features/auth/forgotpassword/forgotpassword').then(m => m.Forgotpassword)
  },

  // OTP
  {
    path: 'otp',

    loadComponent: () =>
      import('./features/auth/otp/otp').then(m => m.Otp)
  },

  // set Password
  {
    path: 'set-password',

    loadComponent: () =>
      import('./features/auth/setpassword/setpassword').then(m => m.Setpassword)
  },

  // Access Denied
  {
    path: 'access-denied',
    title: 'Access Denied | CONNECT',
    data: { pageTitle: 'Access Denied' },
    loadComponent: () =>
      import('./features/placeholder/placeholder').then(m => m.Placeholder)
  },

  // Existing profile routes outside main layout
  {
    path: 'connect/my-profile',

    canActivate: [authGuard],
    loadComponent: () =>
      import('./shared/components/userprofile/my-profile/my-profile').then(m => m.MyProfile)
  },
  {
    path: 'connect/change-password',

    canActivate: [authGuard],
    loadComponent: () =>
      import('./shared/components/userprofile/change-password/change-password').then(m => m.ChangePassword)
  },
  {
    path: 'connect/login-history',

    canActivate: [authGuard],
    loadComponent: () =>
      import('./shared/components/userprofile/login-history/login-history').then(m => m.LoginHistory)
  },

  // Main application
  {
    path: 'app',
    canActivate: [authGuard],
    canActivateChild: [roleGuard],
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
        loadComponent: () =>
          import('./features/dashboard/dashboard').then(m => m.Dashboard)
      },

      // Production
      {
        path: 'connect/production',

        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      // View SOP
      {
        path: 'connect/view-sop',

        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      // CAPA Tracker
      {
        path: 'connect/capa-tracker',
        loadComponent: () =>
          import('./features/connect/capa-tracker/capa-tracker').then(m => m.CapaTracker)
      },

      // Analytics - By Client
      {
        path: 'connect/analytics/by-client',

        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      // Analytics - By Processor
      {
        path: 'connect/analytics/by-processor',

        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      // Analytics - Employee Monitor
      {
        path: 'connect/analytics/employee-monitor',

        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      // Reports
      {
        path: 'connect/reports',

        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      // User Management - List
      {
        path: 'connect/setting/user-management',
        title: 'User Management | CONNECT',
        loadComponent: () =>
          import('./features/setting/user-list/user-list').then(m => m.UserList)
      },

      // User Management - Add
      {
        path: 'connect/setting/user-management/add',
        title: 'Add User | CONNECT',
        loadComponent: () =>
          import('./features/setting/userlist-addupdate/userlist-addupdate').then(m => m.UserlistAddupdate)
      },

      // User Management - Edit
      {
        path: 'connect/setting/user-management/:id/edit',
        title: 'Edit User | CONNECT',
        loadComponent: () =>
          import('./features/setting/userlist-addupdate/userlist-addupdate').then(m => m.UserlistAddupdate)
      },

      // Client Management - List
      {
        path: 'connect/setting/client-management',
        title: 'Client Management | CONNECT',
        loadComponent: () =>
          import('./features/setting/client-list/client-list').then(m => m.ClientList)
      },

      // Client Management - Add
      {
        path: 'connect/setting/client-management/add',
        title: 'Add Client | CONNECT',
        loadComponent: () =>
          import('./features/setting/clientlist-addupdate/clientlist-addupdate').then(m => m.ClientlistAddupdate)
      },

      // Client Management - Edit
      {
        path: 'connect/setting/client-management/:id/edit',
        title: 'Edit Client | CONNECT',
        loadComponent: () =>
          import('./features/setting/clientlist-addupdate/clientlist-addupdate').then(m => m.ClientlistAddupdate)
      },

      // Add SOP
      {
        path: 'connect/setting/add-sop',

        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      // SPLI - BDM
      {
        path: 'connect/setting/spli/bdm',

        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      // SPLI - Agency
      {
        path: 'connect/setting/spli/agency',

        loadComponent: () =>
          import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      // User Profile - My Profile
      {
        path: 'connect/user-profile/my-profile',
        title: 'My Profile | CONNECT',
        loadComponent: () =>
          import('./shared/components/userprofile/my-profile/my-profile').then(m => m.MyProfile)
      },

      // User Profile - Change Password
      {
        path: 'connect/user-profile/change-password',
        title: 'Change Password | CONNECT',
        loadComponent: () =>
          import('./shared/components/userprofile/change-password/change-password').then(m => m.ChangePassword)
      },

      // User Profile - Login History
      {
        path: 'connect/user-profile/login-history',
        title: 'Login History | CONNECT',
        loadComponent: () =>
          import('./shared/components/userprofile/login-history/login-history').then(m => m.LoginHistory)
      },

      // ==========================================
      // LEARN HUB - SOFT SKILLS TRAINING SETTING
      // ==========================================

      // Add and Update Process
      {
        path: 'learn-hub/soft-skills/soft-skills-training-setting/add-and-update-process',
        title: 'Add and Update Process | CONNECT',
        data: {
          mode: 'process',
          pageTitle: 'Add and Update Process'
        },
        loadComponent: () =>
          import('./features/learn-hub/soft-skills/training-setting/training-setting')
            .then(m => m.TrainingSetting)
      },

      // Add and Update Module
      {
        path: 'learn-hub/soft-skills/soft-skills-training-setting/add-and-update-module',
        title: 'Add and Update Module | CONNECT',
        data: {
          mode: 'module',
          pageTitle: 'Add and Update Module'
        },
        loadComponent: () =>
          import('./features/learn-hub/soft-skills/training-setting/training-setting')
            .then(m => m.TrainingSetting)
      },

      // Add and Update SubProcess
      {
        path: 'learn-hub/soft-skills/soft-skills-training-setting/add-and-update-subprocess',
        title: 'Add and Update SubProcess | CONNECT',
        data: {
          mode: 'subprocess',
          pageTitle: 'Add and Update SubProcess'
        },
        loadComponent: () =>
          import('./features/learn-hub/soft-skills/training-setting/training-setting')
            .then(m => m.TrainingSetting)
      },

      {
        // Dynamic Soft Skills Content
        // Navigation is based on database VId only.
        path: 'learn-hub/soft-skills/content/:vId',
        title: 'Soft Skills Content | CONNECT',
        data: {
          pageTitle: 'Soft Skills Content'
        },
        loadComponent: () =>
          import('./features/learn-hub/soft-skills/soft-skills-content/soft-skills-content')
            .then(m => m.SoftSkillsContent)
      },


      // Generated routes for unfinished Connect Portal and Learn Hub screens
      // Must remain last
      ...menuRoutes
    ]
  },

  // Unknown routes
  {
    path: '**',
    redirectTo: 'login'
  }
];
