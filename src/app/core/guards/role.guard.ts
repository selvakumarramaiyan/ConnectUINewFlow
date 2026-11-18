
import { inject } from '@angular/core';
import {
  CanActivateChildFn,
  Router
} from '@angular/router';

import { SessionStateService } from '../auth/session-state.service';
import { UserRole } from '../enums/user-role.enum';

import {
  getSidebarProjectsByRole
} from '../../layouts/data/sidebar-menu.data';

import {
  SidebarMenuItem
} from '../../layouts/models/sidebar-menu.model';

function collectRoutes(items: SidebarMenuItem[]): string[] {

  const routes: string[] = [];

  for (const item of items) {

    if (item.route) {
      routes.push(item.route);
    }

    if (item.children?.length) {
      routes.push(...collectRoutes(item.children));
    }
  }

  return routes;
}

export const roleGuard: CanActivateChildFn = (
  route,
  state
) => {

  const session = inject(SessionStateService);
  const router = inject(Router);

  if (!session.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  const role = session.userRole();

  const url = state.url.split(/[?#]/)[0];

  // Super Admin
  if (role === UserRole.SuperAdmin) {
    return true;
  }

  // Default dashboard navigation
  if (url === '/app' || url === '/app/') {
    return router.createUrlTree([
      role === UserRole.Client
        ? '/app/connect-portal/dashboard'
        : '/app/connect/dashboard'
    ]);
  }

  const projects = getSidebarProjectsByRole(role);

  const allowedRoutes = projects.flatMap(project =>
    collectRoutes(project.items)
  );

  // Check menu permissions
  if (allowedRoutes.includes(url)) {
    return true;
  }

  return router.createUrlTree(['/access-denied']);
};
