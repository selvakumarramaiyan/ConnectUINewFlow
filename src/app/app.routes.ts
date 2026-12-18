import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { SessionStateService } from './core/services/session-state.service';
import { UserRole } from './core/enums/user-role.enum';
import { SIDEBAR_PROJECTS } from './layouts/data/sidebar-menu.data';
import { SidebarMenuItem } from './core/interface/sidebar-menu.models';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

// ROLE PERMISSIONS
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

const LMS_ADMIN_ROLES: UserRole[] = [
  UserRole.SuperAdmin,
  UserRole.LMSAdmin
];

const LEARN_HUB_ROLES: UserRole[] = [
  UserRole.SuperAdmin,
  UserRole.Auditor,
  UserRole.User,
  UserRole.Client,
  UserRole.TeamLead,
  UserRole.Manager,
  UserRole.LMSAdmin,
  UserRole.Bot,
  UserRole.PracticeLead
];

// GENERATED SIDEBAR ROUTES
function getMenuAllowedRoles(path: string): UserRole[] {
  if (path.startsWith('connect/setting/')) return SUPER_ADMIN_ONLY;
  if (path.startsWith('connect/analytics/')) return CONNECT_ANALYTICS_ROLES;
  if (path.startsWith('connect/')) return CONNECT_ROLES;
  if (path.startsWith('connect-portal/')) return CONNECT_PORTAL_ROLES;

  if (path.startsWith('learn-hub/') && (
    path.includes('/soft-skills-training-setting/') ||
    path.includes('/menu-setting/') ||
    path.endsWith('/menu-setting')
  )) return LMS_ADMIN_ROLES;

  if (path.startsWith('learn-hub/')) return LEARN_HUB_ROLES;
  return [];
}

function createMenuRoutes(items: SidebarMenuItem[]): Routes {
  const routes: Routes = [];

  for (const item of items) {
    if (item.children !== undefined) {
      routes.push(...createMenuRoutes(item.children));
      continue;
    }

    if (!item.route) continue;
    const routePath = item.route.replace(/^\/?app\//, '');

    routes.push({
      path: routePath,
      data: {
        pageTitle: item.label,
        allowedRoles: getMenuAllowedRoles(routePath)
      },
      loadComponent: () => import('./features/placeholder/placeholder').then(m => m.Placeholder)
    });
  }

  return routes;
}

const menuRoutes: Routes = SIDEBAR_PROJECTS.flatMap(
  project => createMenuRoutes(project.items)
);

// APPLICATION LANDING GUARD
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
      return router.createUrlTree(['/app/connect/home']);

    case UserRole.LMSAdmin:
    case UserRole.Auditor:
    case UserRole.TeamLead:
    case UserRole.PracticeLead:
    case UserRole.Bot:
      return router.createUrlTree(['/app/learn-hub/dashboard']);

    default:
      return router.createUrlTree(['/access-denied']);
  }
};

// APPLICATION ROUTES
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login'
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login').then(m => m.Login)
  },
  {
    path: 'forgot-password',
    loadComponent: () => import('./features/auth/forgotpassword/forgotpassword').then(m => m.Forgotpassword)
  },
  {
    path: 'otp',
    loadComponent: () => import('./features/auth/otp/otp').then(m => m.Otp)
  },
  {
    path: 'set-password',
    loadComponent: () => import('./features/auth/setpassword/setpassword').then(m => m.Setpassword)
  },

  // PROFILE ROUTES (OUTSIDE MAIN LAYOUT)
  {
    path: 'connect/my-profile',
    canActivate: [authGuard],
    loadComponent: () => import('./shared/components/userprofile/my-profile/my-profile').then(m => m.MyProfile)
  },
  {
    path: 'connect/change-password',
    canActivate: [authGuard],
    loadComponent: () => import('./shared/components/userprofile/change-password/change-password').then(m => m.ChangePassword)
  },
  {
    path: 'connect/login-history',
    canActivate: [authGuard],
    loadComponent: () => import('./shared/components/userprofile/login-history/login-history').then(m => m.LoginHistory)
  },

  // AUTHENTICATED APPLICATION LAYOUT
  {
    path: 'app',
    canActivate: [authGuard],
    canActivateChild: [roleGuard],
    loadComponent: () => import('./layouts/main-layout/main-layout').then(m => m.MainLayout),

    children: [
      // CONNECT - Home
      {
        path: 'connect/home',
        data: {
          pageTitle: 'Home',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () => import('./features/landing/home/home').then(m => m.Home)
      },

      // CONNECT - Workspace
      {
        path: 'connect/workspace',
        data: {
          pageTitle: 'Workspace',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () => import('./features/landing/workspace/workspace').then(m => m.Workspace)
      },

      {
        path: '',
        pathMatch: 'full',
        canActivate: [appLandingGuard],
        loadComponent: () => import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      {
        path: 'connect/dashboard',
        data: {
          pageTitle: 'Dashboard',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () => import('./features/dashboard/dashboard').then(m => m.Dashboard)
      },

      {
        path: 'connect/capa-tracker',
        data: {
          pageTitle: 'CAPA Tracker',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () => import('./features/connect/capa/capa-landing/capa-landing').then(m => m.CapaLanding)
      },
      {
        path: 'connect/capa-tracker/add-update',
        data: {
          pageTitle: 'CAPA Tracker',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () => import('./features/connect/capa/capalog-addupdate/capalog-addupdate').then(m => m.CapalogAddupdate)
      },

      // CONNECT - USER MANAGEMENT
      {
        path: 'connect/setting/user-management',
        data: {
          pageTitle: 'User Management',
          allowedRoles: SUPER_ADMIN_ONLY
        },
        loadComponent: () => import('./features/setting/user-list/user-list').then(m => m.UserList)
      },
      {
        path: 'connect/setting/user-management/form',
        data: {
          pageTitle: 'User Account',
          allowedRoles: SUPER_ADMIN_ONLY
        },
        loadComponent: () => import('./features/setting/userlist-addupdate/userlist-addupdate').then(m => m.UserlistAddupdate)
      },

      // CONNECT - CLIENT MANAGEMENT
      {
        path: 'connect/setting/client-management',
        data: {
          pageTitle: 'Client Management',
          allowedRoles: SUPER_ADMIN_ONLY
        },
        loadComponent: () => import('./features/setting/client-list/client-list').then(m => m.ClientList)
      },
      {
        path: 'connect/setting/client-management/form',
        data: {
          pageTitle: 'Client Account',
          allowedRoles: SUPER_ADMIN_ONLY
        },
        loadComponent: () => import('./features/setting/clientlist-addupdate/clientlist-addupdate').then(m => m.ClientlistAddupdate)
      },

      // CONNECT - MASTER SETTINGS
      {
        path: 'connect/setting/masters/role-types',
        data: {
          pageTitle: 'Role Types',
          allowedRoles: SUPER_ADMIN_ONLY
        },
        loadComponent: () => import('./features/setting/masters/role-types/role-types').then(m => m.RoleTypes)
      },
      {
        path: 'connect/setting/masters/role-types/form',
        data: {
          pageTitle: 'Role Type',
          allowedRoles: SUPER_ADMIN_ONLY
        },
        loadComponent: () => import('./features/setting/masters/roletypes-addupdate/roletypes-addupdate').then(m => m.RoletypesAddupdate)
      },

      // CONNECT - USER PROFILE
      {
        path: 'connect/user-profile/my-profile',
        data: {
          pageTitle: 'My Profile',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () => import('./shared/components/userprofile/my-profile/my-profile').then(m => m.MyProfile)
      },
      {
        path: 'connect/user-profile/change-password',
        data: {
          pageTitle: 'Change Password',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () => import('./shared/components/userprofile/change-password/change-password').then(m => m.ChangePassword)
      },
      {
        path: 'connect/user-profile/login-history',
        data: {
          pageTitle: 'Login History',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () => import('./shared/components/userprofile/login-history/login-history').then(m => m.LoginHistory)
      },

      // LEARN HUB - TRAINING SETTINGS
      {
        path: 'learn-hub/soft-skills-training-setting/add-and-update-process',
        data: {
          pageTitle: 'Add and Update Process',
          allowedRoles: LMS_ADMIN_ROLES,
          mode: 'process'
        },
        loadComponent: () => import('./features/learn-hub/training-setting/training-setting').then(m => m.TrainingSetting)
      },
      {
        path: 'learn-hub/soft-skills-training-setting/add-and-update-module',
        data: {
          pageTitle: 'Add and Update Module',
          allowedRoles: LMS_ADMIN_ROLES,
          mode: 'module'
        },
        loadComponent: () => import('./features/learn-hub/training-setting/training-setting').then(m => m.TrainingSetting)
      },
      {
        path: 'learn-hub/soft-skills-training-setting/add-and-update-subprocess',
        data: {
          pageTitle: 'Add and Update SubProcess',
          allowedRoles: LMS_ADMIN_ROLES,
          mode: 'subprocess'
        },
        loadComponent: () => import('./features/learn-hub/training-setting/training-setting').then(m => m.TrainingSetting)
      },

      // LEARN HUB - DASHBOARD AND CONTENT
      {
        path: 'learn-hub/dashboard',
        data: {
          pageTitle: 'Soft Skills Dashboard',
          allowedRoles: LEARN_HUB_ROLES
        },
        loadComponent: () => import('./features/learn-hub/soft-skills-dashboard/soft-skills-dashboard').then(m => m.SoftSkillsDashboard)
      },
      {
        path: 'learn-hub/soft-skills/archives',
        data: {
          pageTitle: 'Soft Skills Archives',
          allowedRoles: LEARN_HUB_ROLES
        },
        loadComponent: () => import('./features/learn-hub/soft-skills-archives/soft-skills-archives').then(m => m.SoftSkillsArchives)
      },
      {
        path: 'learn-hub/soft-skills/archives/add-update',
        data: {
          pageTitle: 'Soft Skills Archives',
          allowedRoles: LEARN_HUB_ROLES
        },
        loadComponent: () => import('./features/learn-hub/soft-skills-archives-addupdate/soft-skills-archives-addupdate').then(m => m.SoftSkillsArchivesAddupdate)
      },
      {
        path: 'learn-hub/content/:vId',
        data: {
          pageTitle: 'Soft Skills Content',
          allowedRoles: LEARN_HUB_ROLES
        },
        loadComponent: () => import('./features/learn-hub/soft-skills-content/soft-skills-content').then(m => m.SoftSkillsContent)
      },

      // CONNECT - PRODUCTION
      {
        path: 'connect/production',
        data: {
          pageTitle: 'Production',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () => import('./features/connect/production/production-list/production-list').then(m => m.ProductionList)
      },
      // TODO: Review placeholder route for removal
      {
        path: 'connect/view-sop',
        data: {
          pageTitle: 'View SOP',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () => import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      // CONNECT - ANALYTICS
      {
        path: 'connect/analytics/by-client',
        data: {
          pageTitle: 'By Client',
          allowedRoles: CONNECT_ANALYTICS_ROLES
        },
        loadComponent: () => import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      {
        path: 'connect/analytics/by-processor',
        data: {
          pageTitle: 'By Processor',
          allowedRoles: CONNECT_ANALYTICS_ROLES
        },
        loadComponent: () => import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      {
        path: 'connect/analytics/employee-monitor',
        data: {
          pageTitle: 'Employee Monitor',
          allowedRoles: CONNECT_ANALYTICS_ROLES
        },
        loadComponent: () => import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      // CONNECT - REPORTS
      {
        path: 'connect/reports',
        data: {
          pageTitle: 'Reports',
          allowedRoles: CONNECT_ROLES
        },
        loadComponent: () => import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      // ACCESS CONTROL
      {
        path: 'access-denied',
        data: { pageTitle: 'Access Denied' },
        loadComponent: () => import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      // CONNECT - SPLI SETTINGS
      {
        path: 'connect/setting/spli/bdm',
        data: {
          pageTitle: 'BDM',
          allowedRoles: SUPER_ADMIN_ONLY
        },
        loadComponent: () => import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      {
        path: 'connect/setting/spli/agency',
        data: {
          pageTitle: 'Agency',
          allowedRoles: SUPER_ADMIN_ONLY
        },
        loadComponent: () => import('./features/placeholder/placeholder').then(m => m.Placeholder)
      },

      ...menuRoutes
    ]
  },

  {
    path: '**',
    redirectTo: 'login'
  }
];
