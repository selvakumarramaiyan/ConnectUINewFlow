
import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';

import { Router, RouterLink } from '@angular/router';

import { SessionStateService } from '../../core/auth/session-state.service';
import { UserRole } from '../../core/enums/user-role.enum';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.scss'
})
export class Header {

  @Input() menuOpen = false;
  @Input() sidebarCollapsed = false;
  @Output() menuToggle = new EventEmitter<void>();

  @ViewChild('profileContainer')
  profileContainer?: ElementRef<HTMLElement>;

  private readonly router = inject(Router);
  private readonly sessionState = inject(SessionStateService);

  readonly profileOpen = signal(false);
  readonly query = signal('');

  // Dynamic role from authenticated session
  readonly userRoleName = computed(() => {

    switch (this.sessionState.userRole()) {

      case UserRole.SuperAdmin:
        return 'Super Admin';

      case UserRole.Client:
        return 'Client';

      case UserRole.Manager:
        return 'Manager';

      case UserRole.TeamLead:
        return 'Team Lead';

      case UserRole.Auditor:
        return 'Auditor';

      case UserRole.User:
        return 'User';

      default:
        return 'Unknown Role';
    }
  });

  toggleProfile(): void {
    this.profileOpen.update(value => !value);
  }

  closeProfile(): void {
    this.profileOpen.set(false);
  }

  // =====================================================
  // LOGOUT
  // =====================================================
  async logout(): Promise<void> {

    this.closeProfile();

    // Clear JWT, UserId and UserRole from localStorage
    // and reset SessionStateService signals.
    this.sessionState.clearSession();

    // Redirect to Login and replace browser history entry
    await this.router.navigateByUrl('/login', {
      replaceUrl: true
    });
  }

  // Close profile dropdown when clicking outside
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {

    if (!this.profileOpen()) return;

    const target = event.target;

    if (
      target instanceof Node &&
      !this.profileContainer?.nativeElement.contains(target)
    ) {
      this.closeProfile();
    }
  }

  // Close profile dropdown on Escape
  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeProfile();
  }
}
