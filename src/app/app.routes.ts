import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { SessionStateService } from './core/services/session-state.service';
import { UserRole } from './core/enums/user-role.enum';
import { SIDEBAR_PROJECTS } from './layouts/data/sidebar-menu.data';
import { SidebarMenuItem } from './layouts/models/sidebar-menu.model';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
// ==========================================
// ROLE PERMISSIONS
// ==========================================
const SUPER_ADMIN_ONLY: UserRole[] = [
  UserRole.SuperAdmin
];
const CONNECT_ROLES: UserRole[] = [
  UserRole.SuperAdmin,
  UserRole.Manager,
  UserRole.User
];
const CONNECT_ANALYTICS_ROLES: UserRole[] = [
  UserRole.SuperAdmin,
  UserRole.Manager
];
const CONNECT_PORTAL_ROLES: UserRole[] = [
  UserRole.SuperAdmin,
  UserRole.Client
];
const LEARN_HUB_ROLES: UserRole[] = [
  UserRole.SuperAdmin,
  UserRole.Manager,
  UserRole.User
];
// ==========================================
// ROUTE PERMISSION HELPERS
// ==========================================
function getMenuAllowedRoles(
  path: string
): UserRole[] {
  // Connect Settings:
  // User Management, Client Management, SPLI.
  if (path.startsWith('connect/setting/')) {
    return SUPER_ADMIN_ONLY;
  }
  // Connect Analytics.
  if (path.startsWith('connect/analytics/')) {
    return CONNECT_ANALYTICS_ROLES;
  }
  // Other Connect pages.
  if (path.startsWith('connect/')) {
    return CONNECT_ROLES;
  }
  // Connect Portal.
  if (path.startsWith('connect-portal/')) {
    return CONNECT_PORTAL_ROLES;
  }
  // Learn Hub settings.
  if (
    path.includes('/soft-skills-training-setting/') ||
    path.includes('/menu-setting/')
  ) {
    return SUPER_ADMIN_ONLY;
  }
  // Other Learn Hub pages.
  if (path.startsWith('learn-hub/')) {
    return LEARN_HUB_ROLES;
  }
  // Unknown generated routes should not
  // automatically be accessible.
  return [];
}
// ==========================================
// GENERATE PLACEHOLDER ROUTES
// ==========================================
function createMenuRoutes(
  items: SidebarMenuItem[]
): Routes {
  const routes: Routes = [];
  for (const item of items) {
    // Parent menus expand/collapse.
    // Check children !== undefined because
    // a dynamic parent may initially be empty.
    if (item.children !== undefined) {
      routes.push(
        ...createMenuRoutes(item.children)
      );
      continue;
    }
    if (!item.route) {
      continue;
    }
    const routePath = item.route.replace(/^\/?app\//, '');
    routes.push({
      path: routePath,
      data: {
        pageTitle: item.label,
        allowedRoles: getMenuAllowedRoles(routePath)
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
// ==========================================
// APPLICATION ROUTES
// ==========================================
/**
 * Route /app to the correct landing page for the authenticated role.
 * A redirectTo route cannot select a destination based on session role.
 */
const appLandingGuard: CanActivateFn = () => {
  const router = inject(Router);
  const session = inject(SessionStateService);
  if (!session.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }
  switch (session.userRole()) {
    case UserRole.Client:
      return router.createUrlTree(['/app/connect-portal/dashboard']);
    case UserRole.SuperAdmin:
    case UserRole.Manager:
    case UserRole.User:
      return router.createUrlTree(['/app/connect/dashboard']);
    default:
      return router.createUrlTree(['/access-denied']);
  }
};
export const routes: Routes = [
  // ========================================
  // DEFAULT ROUTE
  // ========================================
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login'
  },
  // ========================================
  // AUTHENTICATION
  // ========================================
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login')
        .then(m => m.Login)
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/auth/forgotpassword/forgotpassword')
        .then(m => m.Forgotpassword)
  },
  {
    path: 'otp',
    loadComponent: () =>
      import('./features/auth/otp/otp')
        .then(m => m.Otp)
  },
  {
    path: 'set-password',
    loadComponent: () =>
      import('./features/auth/setpassword/setpassword')
        .then(m => m.Setpassword)
  },
  // ========================================
  // ACCESS DENIED
  // ========================================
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
  // ========================================
  // PROFILE ROUTES OUTSIDE MAIN LAYOUT
  // ========================================
  {
    path: 'connect/my-profile',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./shared/components/userprofile/my-profile/my-profile')
        .then(m => m.MyProfile)
  },
  {
    path: 'connect/change-password',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./shared/components/userprofile/change-password/change-password')
        .then(m => m.ChangePassword)
  },
  {
    path: 'connect/login-history',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./shared/components/userprofile/login-history/login-history')
        .then(m => m.LoginHistory)
  },
  // ========================================
  // MAIN APPLICATION
  // ========================================
  {
    path: 'app',
    canActivate: [authGuard],
    // Role check applies to child routes.
    canActivateChild: [roleGuard],
    loadComponent: () =>
      import('./layouts/main-layout/main-layout')
        .then(m => m.MainLayout),
    children: [
      // ====================================
      // DEFAULT APPLICATION PAGE
      // ====================================
            {
        path: '',
        pathMatch: 'full',
        canActivate: [appLandingGuard],
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },
      // ====================================
      // CONNECT - DASHBOARD
      // ====================================
      {
        path: 'connect/dashboard',
        title: 'Dashboard | CONNECT',
        data: {
          pageTitle: 'Dashboard',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () =>
          import('./features/dashboard/dashboard')
            .then(m => m.Dashboard)
      },
      // ====================================
      // CONNECT - PRODUCTION
      // ====================================
      {
        path: 'connect/production',
        title: 'Production | CONNECT',
        data: {
          pageTitle: 'Production',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },
      // ====================================
      // CONNECT - VIEW SOP
      // ====================================
      {
        path: 'connect/view-sop',
        title: 'View SOP | CONNECT',
        data: {
          pageTitle: 'View SOP',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },
      // ====================================
      // CONNECT - CAPA TRACKER
      // ====================================
      {
        path: 'connect/capa-tracker',
        title: 'CAPA Tracker | CONNECT',
        data: {
          pageTitle: 'CAPA Tracker',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () =>
          import('./features/connect/capa/capa-landing/capa-landing')
            .then(m => m.CapaLanding)
      },
      {
        path: 'connect/capa-tracker/add-update',
        title: 'CAPA Tracker | CONNECT',
        data: {
          pageTitle: 'CAPA Tracker',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () =>
          import('./features/connect/capa/capalog-addupdate/capalog-addupdate')
            .then(m => m.CapalogAddupdate)
      },
      // ====================================
      // CONNECT - ANALYTICS
      // SUPER ADMIN + MANAGER ONLY
      // ====================================
      {
        path: 'connect/analytics/by-client',
        title: 'Analytics By Client | CONNECT',
        data: {
          pageTitle: 'By Client',
          allowedRoles: CONNECT_ANALYTICS_ROLES
        },
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },
      {
        path: 'connect/analytics/by-processor',
        title: 'Analytics By Processor | CONNECT',
        data: {
          pageTitle: 'By Processor',
          allowedRoles: CONNECT_ANALYTICS_ROLES
        },
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },
      {
        path: 'connect/analytics/employee-monitor',
        title: 'Employee Monitor | CONNECT',
        data: {
          pageTitle: 'Employee Monitor',
          allowedRoles: CONNECT_ANALYTICS_ROLES
        },
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },
      // ====================================
      // CONNECT - REPORTS
      // ====================================
      {
        path: 'connect/reports',
        title: 'Reports | CONNECT',
        data: {
          pageTitle: 'Reports',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },
      // ====================================
      // CONNECT - USER MANAGEMENT
      // SUPER ADMIN ONLY
      // ====================================
      {
        path: 'connect/setting/user-management',
        title: 'User Management | CONNECT',
        data: {
          pageTitle: 'User Management',
          allowedRoles: SUPER_ADMIN_ONLY
        },
        loadComponent: () =>
          import('./features/setting/user-list/user-list')
            .then(m => m.UserList)
      },
      {
        path: 'connect/setting/user-management/add',
        title: 'Add User | CONNECT',
        data: {
          pageTitle: 'Add User',
          allowedRoles: SUPER_ADMIN_ONLY
        },
        loadComponent: () =>
          import('./features/setting/userlist-addupdate/userlist-addupdate')
            .then(m => m.UserlistAddupdate)
      },
      {
        path: 'connect/setting/user-management/:id/edit',
        title: 'Edit User | CONNECT',
        data: {
          pageTitle: 'Edit User',
          allowedRoles: SUPER_ADMIN_ONLY
        },
        loadComponent: () =>
          import('./features/setting/userlist-addupdate/userlist-addupdate')
            .then(m => m.UserlistAddupdate)
      },
      // ====================================
      // CONNECT - CLIENT MANAGEMENT
      // SUPER ADMIN ONLY
      // ====================================
      {
        path: 'connect/setting/client-management',
        title: 'Client Management | CONNECT',
        data: {
          pageTitle: 'Client Management',
          allowedRoles: SUPER_ADMIN_ONLY
        },
        loadComponent: () =>
          import('./features/setting/client-list/client-list')
            .then(m => m.ClientList)
      },
      {
        path: 'connect/setting/client-management/add',
        title: 'Add Client | CONNECT',
        data: {
          pageTitle: 'Add Client',
          allowedRoles: SUPER_ADMIN_ONLY
        },
        loadComponent: () =>
          import('./features/setting/clientlist-addupdate/clientlist-addupdate')
            .then(m => m.ClientlistAddupdate)
      },
      {
        path: 'connect/setting/client-management/:id/edit',
        title: 'Edit Client | CONNECT',
        data: {
          pageTitle: 'Edit Client',
          allowedRoles: SUPER_ADMIN_ONLY
        },
        loadComponent: () =>
          import('./features/setting/clientlist-addupdate/clientlist-addupdate')
            .then(m => m.ClientlistAddupdate)
      },
      // ====================================
      // CONNECT - SPLI SETTINGS
      // SUPER ADMIN ONLY
      // ====================================
      {
        path: 'connect/setting/spli/bdm',
        title: 'SPLI BDM | CONNECT',
        data: {
          pageTitle: 'BDM',
          allowedRoles: SUPER_ADMIN_ONLY
        },
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },
      {
        path: 'connect/setting/spli/agency',
        title: 'SPLI Agency | CONNECT',
        data: {
          pageTitle: 'Agency',
          allowedRoles: SUPER_ADMIN_ONLY
        },
        loadComponent: () =>
          import('./features/placeholder/placeholder')
            .then(m => m.Placeholder)
      },
      // ====================================
      // CONNECT - USER PROFILE
      // ====================================
      {
        path: 'connect/user-profile/my-profile',
        title: 'My Profile | CONNECT',
        data: {
          pageTitle: 'My Profile',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () =>
          import('./shared/components/userprofile/my-profile/my-profile')
            .then(m => m.MyProfile)
      },
      {
        path: 'connect/user-profile/change-password',
        title: 'Change Password | CONNECT',
        data: {
          pageTitle: 'Change Password',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () =>
          import('./shared/components/userprofile/change-password/change-password')
            .then(m => m.ChangePassword)
      },
      {
        path: 'connect/user-profile/login-history',
        title: 'Login History | CONNECT',
        data: {
          pageTitle: 'Login History',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () =>
          import('./shared/components/userprofile/login-history/login-history')
            .then(m => m.LoginHistory)
      },
      // ==========================================
      // LEARN HUB - SOFT SKILLS TRAINING SETTINGS
      // SUPER ADMIN ONLY
      // ==========================================
      // Add and Update Process
      {
        path: 'learn-hub/soft-skills/soft-skills-training-setting/add-and-update-process',
        title: 'Add and Update Process | CONNECT',
        data: {
          mode: 'process',
          pageTitle: 'Add and Update Process',
          allowedRoles: SUPER_ADMIN_ONLY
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
          pageTitle: 'Add and Update Module',
          allowedRoles: SUPER_ADMIN_ONLY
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
          pageTitle: 'Add and Update SubProcess',
          allowedRoles: SUPER_ADMIN_ONLY
        },
        loadComponent: () =>
          import('./features/learn-hub/soft-skills/training-setting/training-setting')
            .then(m => m.TrainingSetting)
      },
      // ==========================================
      // LEARN HUB - DYNAMIC SOFT SKILLS CONTENT
      // SUPER ADMIN + MANAGER + USER
      // ==========================================
      {
        path: 'learn-hub/soft-skills/content/:vId',
        title: 'Soft Skills Content | CONNECT',
        data: {
          pageTitle: 'Soft Skills Content',
          allowedRoles: LEARN_HUB_ROLES
        },
        loadComponent: () =>
          import('./features/learn-hub/soft-skills/soft-skills-content/soft-skills-content')
            .then(m => m.SoftSkillsContent)
      },
      // ==========================================
      // GENERATED PLACEHOLDER ROUTES
      // MUST REMAIN LAST
      // ==========================================
      ...menuRoutes
    ]
  },
  // ========================================
  // UNKNOWN ROUTES
  // ========================================
  {
    path: '**',
    redirectTo: 'login'
  }
];
