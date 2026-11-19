
import { Component, EventEmitter, HostListener, Input, Output, computed, effect, inject, signal, untracked } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, NavigationEnd } from '@angular/router';
import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition } from '@angular/cdk/overlay';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionStateService } from '../../core/services/session-state.service';
import { getSidebarProjectsByRole } from '../data/sidebar-menu.data';
import { SidebarProject, SidebarMenuItem } from '../models/sidebar-menu.model';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, NgTemplateOutlet, CdkConnectedOverlay, CdkOverlayOrigin],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss'
})

export class Sidebar {
  private readonly router = inject(Router);
  private readonly sessionState = inject(SessionStateService);
  private _collapsed = false;

  // Sidebar collapse is controlled by MainLayout
  @Input()
  set collapsed(value: boolean) {
    this._collapsed = value;
    if (!value) this.closeFlyout();
  }

  get collapsed(): boolean {
    return this._collapsed;
  }

  @Output() menuSelected = new EventEmitter<void>();

  // Role-based sidebar projects
  readonly projects = computed<SidebarProject[]>(() =>
    getSidebarProjectsByRole(this.sessionState.userRole())
  );

  // Sidebar menu state
  readonly activeProject = signal<string | null>(null);
  readonly openPath = signal<string[]>([]);

  // Floating menu state for collapsed sidebar
  readonly flyoutProject = signal<SidebarProject | null>(null);
  readonly flyoutOrigin = signal<CdkOverlayOrigin | null>(null);

  // CDK overlay positions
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

  constructor() {
    // Update menu when route changes
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(event => {
        this.closeFlyout();
        this.syncMenuWithRoute(event.urlAfterRedirects);
      });

    // Update menu when logged-in role changes
    effect(() => {
      const availableProjects = this.projects();

      // Avoid tracking menu state Signals
      untracked(() => {
        const activeId = this.activeProject();

        // Remove selection if no longer permitted
        if (activeId && !availableProjects.some(project => project.id === activeId)) {
          this.activeProject.set(null);
          this.openPath.set([]);
        }

        const currentFlyout = this.flyoutProject();
        if (currentFlyout && !availableProjects.some(project => project.id === currentFlyout.id)) {
          this.closeFlyout();
        }

        // Open project matching current route
        this.syncMenuWithRoute(this.router.url);

        // Default to first permitted project
        if (!this.activeProject() && availableProjects.length > 0) {
          this.activeProject.set(availableProjects[0].id);
        }
      });
    });
  }

  // Open project normally or display floating menu
  toggleProject(project: SidebarProject, origin: CdkOverlayOrigin): void {
    if (this.collapsed) {
      if (this.flyoutProject()?.id === project.id) {
        this.closeFlyout();
        return;
      }

      this.activeProject.set(project.id);
      this.openPath.set([]);
      this.flyoutOrigin.set(origin);
      this.flyoutProject.set(project);
      return;
    }

    const isOpen = this.activeProject() === project.id;
    this.activeProject.set(isOpen ? null : project.id);
    this.openPath.set([]);
    this.closeFlyout();
  }

  isProjectOpen(id: string): boolean {
    return this.activeProject() === id;
  }

  // Only one nested menu path remains open
  toggleMenu(item: SidebarMenuItem, ancestors: string[]): void {
    if (!item.children?.length) return;

    const current = this.openPath();
    if (current.includes(item.id)) {
      this.openPath.set([...ancestors]);
    } else {
      this.openPath.set([...ancestors, item.id]);
    }
  }

  isMenuOpen(id: string): boolean {
    return this.openPath().includes(id);
  }

  getChildAncestors(ancestors: string[], itemId: string): string[] {
    return [...ancestors, itemId];
  }

  submenuId(id: string): string {
    return `submenu-${id}`;
  }

  // Close floating menu after navigation
  onMenuSelected(): void {
    this.closeFlyout();
    this.menuSelected.emit();
  }

  closeFlyout(): void {
    this.flyoutProject.set(null);
    this.flyoutOrigin.set(null);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeFlyout();
  }

  // Expand parent menus for active route
  private syncMenuWithRoute(url: string): void {
    const cleanUrl = url.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';

    for (const project of this.projects()) {
      const path = this.findMenuPath(project.items, cleanUrl, []);
      if (path !== null) {
        this.activeProject.set(project.id);
        this.openPath.set(path);
        return;
      }
    }
  }

  // Find nested menu path
  private findMenuPath(
    items: SidebarMenuItem[],
    route: string,
    ancestors: string[]
  ): string[] | null {
    for (const item of items) {
      if (item.route === route) return ancestors;

      if (item.children?.length) {
        const found = this.findMenuPath(item.children, route, [...ancestors, item.id]);
        if (found !== null) return found;
      }
    }
    return null;
  }
}
