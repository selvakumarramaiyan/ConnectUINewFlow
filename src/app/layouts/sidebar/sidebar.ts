import {
  Component,
  EventEmitter,
  HostListener,
  Input,
  Output,
  inject,
  signal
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
import { SIDEBAR_PROJECTS } from '../data/sidebar-menu.data';
import { SidebarProject, SidebarMenuItem } from '../models/sidebar-menu.model';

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
  styleUrl: './sidebar.scss',
})
export class Sidebar {
  private readonly router = inject(Router);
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

  readonly projects: SidebarProject[] = SIDEBAR_PROJECTS;
  readonly activeProject = signal<string | null>('connect');
  readonly openPath = signal<string[]>([]);

  // Floating menu state for collapsed desktop sidebar
  readonly flyoutProject = signal<SidebarProject | null>(null);
  readonly flyoutOrigin = signal<CdkOverlayOrigin | null>(null);

  // Open to the right of the collapsed sidebar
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
    this.syncMenuWithRoute(this.router.url);
    this.router.events
      .pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd
        ),
        takeUntilDestroyed()
      )
      .subscribe(event => {
        this.syncMenuWithRoute(event.urlAfterRedirects);
      });
  }

  // Open project normally or show floating menu
  toggleProject(
    project: SidebarProject,
    origin: CdkOverlayOrigin
  ): void {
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
    this.activeProject.set(
      isOpen ? null : project.id
    );
    this.openPath.set([]);
    this.closeFlyout();
  }

  isProjectOpen(id: string): boolean {
    return this.activeProject() === id;
  }

  // Only one nested menu path remains open
  toggleMenu(
    item: SidebarMenuItem,
    ancestors: string[]
  ): void {
    if (!item.children?.length) {
      return;
    }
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

  getChildAncestors(
    ancestors: string[],
    itemId: string
  ): string[] {
    return [...ancestors, itemId];
  }

  submenuId(id: string): string {
    return `submenu-${id}`;
  }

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

  // Expand parent menus for the active route
  private syncMenuWithRoute(url: string): void {
    const cleanUrl =
      url.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';

    for (const project of this.projects) {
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
