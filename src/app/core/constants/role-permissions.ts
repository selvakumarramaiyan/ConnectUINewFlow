import { UserRole } from '../enums/user-role.enum';

// APPLICATION ROLES
export const ALL_APP_ROLES: readonly UserRole[] = [
  UserRole.SuperAdmin, UserRole.Client, UserRole.Manager, UserRole.PracticeLead,
  UserRole.TeamLead, UserRole.Auditor, UserRole.User, UserRole.Bot, UserRole.LMSAdmin
];

// ROUTE PERMISSIONS
export const CONNECT_ROLES: readonly UserRole[] = ALL_APP_ROLES.filter(
  role => role !== UserRole.LMSAdmin
);
export const LEARN_HUB_ROLES: readonly UserRole[] = ALL_APP_ROLES.filter(
  role => role !== UserRole.Client
);
export const SUPER_ADMIN_ONLY: readonly UserRole[] = [UserRole.SuperAdmin];
export const LMS_ADMIN_ROLES: readonly UserRole[] = [UserRole.SuperAdmin, UserRole.LMSAdmin];
export const CONNECT_ANALYTICS_ROLES: readonly UserRole[] = [UserRole.SuperAdmin, UserRole.Manager];
export const CONNECT_PORTAL_ROLES: readonly UserRole[] = [UserRole.SuperAdmin, UserRole.Client];

// -------------------- ROLE-BASED LANDING ROUTE --------------------
export function getRoleLandingRoute(role: UserRole): string {
  switch (role) {
    case UserRole.LMSAdmin:
      return '/app/learn-hub/dashboard';

    // case UserRole.Client:
    //   return '/app/connect/workspace';

    default:
      return '/app/connect/home';
  }
}