
import {
  Component,
  EventEmitter,
  HostListener,
  Input,
  Output,
  computed,
  effect,
  inject,
  signal,
  untracked
} from '@angular/core';

import { NgTemplateOutlet } from '@angular/common';

import {
  Router,
  RouterLink,
  RouterLinkActive,
  NavigationEnd
} from '@angular/router';

import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  ConnectedPosition
} from '@angular/cdk/overlay';

import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { SessionStateService } from '../../core/auth/session-state.service';

import {
  getSidebarProjectsByRole
} from '../data/sidebar-menu.data';

import {
  SidebarProject,
  SidebarMenuItem
} from '../models/sidebar-menu.model';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    NgTemplateOutlet,
    CdkConnectedOverlay,
    CdkOverlayOrigin
  ],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss'
})
export class Sidebar {

  private readonly router = inject(Router);

  private readonly sessionState = inject(SessionStateService);

  // =====================================================
  // SIDEBAR COLLAPSE - CONTROLLED BY MAIN LAYOUT
  // =====================================================

  private _collapsed = false;

  @Input()
  set collapsed(value: boolean) {
    this._collapsed = value;

    if (!value) {
      this.closeFlyout();
    }
  }

  get collapsed(): boolean {
    return this._collapsed;
  }

  @Output()
  menuSelected = new EventEmitter<void>();

  // =====================================================
  // ROLE-BASED SIDEBAR PROJECTS
  // =====================================================

  readonly projects = computed<SidebarProject[]>(() =>
    getSidebarProjectsByRole(
      this.sessionState.userRole()
    )
  );

  // =====================================================
  // ORIGINAL SIDEBAR MENU STATE
  // =====================================================

  readonly activeProject = signal<string | null>(null);

  readonly openPath = signal<string[]>([]);

  // =====================================================
  // ORIGINAL FLOATING MENU STATE
  // =====================================================

  readonly flyoutProject = signal<SidebarProject | null>(null);

  readonly flyoutOrigin = signal<CdkOverlayOrigin | null>(null);

  // Original CDK overlay positions
  readonly flyoutPositions: ConnectedPosition[] = [
    {
      originX: 'end',
      originY: 'top',
      overlayX: 'start',
      overlayY: 'top',
      offsetX: 12,
      offsetY: 0
    },
    {
      originX: 'end',
      originY: 'bottom',
      overlayX: 'start',
      overlayY: 'bottom',
      offsetX: 12,
      offsetY: 0
    }
  ];

  // =====================================================
  // CONSTRUCTOR
  // =====================================================

  constructor() {

    // Update menu when the route changes.
    this.router.events
      .pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd
        ),
        takeUntilDestroyed()
      )
      .subscribe(event => {
        this.closeFlyout();

        this.syncMenuWithRoute(
          event.urlAfterRedirects
        );
      });

    // Update menu when the logged-in role changes.
    effect(() => {

      const availableProjects = this.projects();

      // Avoid tracking the menu state Signals.
      untracked(() => {

        const activeId = this.activeProject();

        // Remove selection if it is no longer permitted.
        if (
          activeId &&
          !availableProjects.some(
            project => project.id === activeId
          )
        ) {
          this.activeProject.set(null);
          this.openPath.set([]);
        }

        const currentFlyout = this.flyoutProject();

        if (
          currentFlyout &&
          !availableProjects.some(
            project => project.id === currentFlyout.id
          )
        ) {
          this.closeFlyout();
        }

        // Open the project matching the current route.
        this.syncMenuWithRoute(this.router.url);

        // Default to first permitted project.
        if (
          !this.activeProject() &&
          availableProjects.length > 0
        ) {
          this.activeProject.set(
            availableProjects[0].id
          );
        }
      });
    });
  }

  // =====================================================
  // PROJECT TOGGLE - ORIGINAL FLOW
  // =====================================================

  toggleProject(
    project: SidebarProject,
    origin: CdkOverlayOrigin
  ): void {

    // Collapsed sidebar:
    // Show the original CDK floating menu.
    if (this.collapsed) {

      if (
        this.flyoutProject()?.id === project.id
      ) {
        this.closeFlyout();
        return;
      }

      this.activeProject.set(project.id);

      this.openPath.set([]);

      this.flyoutOrigin.set(origin);

      this.flyoutProject.set(project);

      return;
    }

    // Expanded sidebar:
    // Open or close the selected project.
    const isOpen =
      this.activeProject() === project.id;

    this.activeProject.set(
      isOpen ? null : project.id
    );

    this.openPath.set([]);

    this.closeFlyout();
  }

  isProjectOpen(id: string): boolean {
    return this.activeProject() === id;
  }

  // =====================================================
  // NESTED MENU TOGGLE - ORIGINAL FLOW
  // =====================================================

  toggleMenu(
    item: SidebarMenuItem,
    ancestors: string[]
  ): void {

    if (!item.children?.length) {
      return;
    }

    const current = this.openPath();

    if (current.includes(item.id)) {

      // Close the selected group.
      this.openPath.set([...ancestors]);

    } else {

      // Keep only the selected nested path open.
      this.openPath.set([
        ...ancestors,
        item.id
      ]);
    }
  }

  isMenuOpen(id: string): boolean {
    return this.openPath().includes(id);
  }

  getChildAncestors(
    ancestors: string[],
    itemId: string
  ): string[] {
    return [...ancestors, itemId];
  }

  submenuId(id: string): string {
    return `submenu-${id}`;
  }

  // =====================================================
  // MENU NAVIGATION
  // =====================================================

  onMenuSelected(): void {

    this.closeFlyout();

    this.menuSelected.emit();
  }

  // =====================================================
  // CLOSE FLOATING MENU
  // =====================================================

  closeFlyout(): void {

    this.flyoutProject.set(null);

    this.flyoutOrigin.set(null);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeFlyout();
  }

  // =====================================================
  // SYNC ACTIVE MENU WITH CURRENT ROUTE
  // =====================================================

  private syncMenuWithRoute(url: string): void {

    const cleanUrl =
      url.split('?')[0]
        .split('#')[0]
        .replace(/\/+$/, '') || '/';

    for (const project of this.projects()) {

      const path = this.findMenuPath(
        project.items,
        cleanUrl,
        []
      );

      if (path !== null) {

        this.activeProject.set(project.id);

        this.openPath.set(path);

        return;
      }
    }
  }

  // =====================================================
  // FIND NESTED MENU PATH
  // =====================================================

  private findMenuPath(
    items: SidebarMenuItem[],
    route: string,
    ancestors: string[]
  ): string[] | null {

    for (const item of items) {

      if (item.route === route) {
        return ancestors;
      }

      if (item.children?.length) {

        const found = this.findMenuPath(
          item.children,
          route,
          [...ancestors, item.id]
        );

        if (found !== null) {
          return found;
        }
      }
    }

    return null;
  }
}
