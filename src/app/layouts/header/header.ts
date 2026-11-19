
import { Component, ElementRef, EventEmitter, HostListener, Input, Output, ViewChild, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { SessionStateService } from '../../core/services/session-state.service';
import { UserRole } from '../../core/enums/user-role.enum';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { finalize } from 'rxjs';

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
  @ViewChild('profileContainer') profileContainer?: ElementRef<HTMLElement>;

  private readonly router = inject(Router);
  private readonly sessionState = inject(SessionStateService);
  private readonly http = inject(HttpClient);

  readonly isLoggingOut = signal(false);
  readonly profileOpen = signal(false);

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

  // Clear authenticated session and redirect to Login

  logout(): void {
    if (this.isLoggingOut()) return;

    const refreshToken = this.sessionState.refreshToken();

    // If refresh token is unavailable, clear local session
    if (!refreshToken) {
      this.completeLogout();
      return;
    }

    this.isLoggingOut.set(true);

    this.http.delete(
      `${environment.apiBaseUrl.replace(/\/+$/, '')}/api/auth/sessions/current`,
      {
        body: { refreshToken }
      }
    )
      .pipe(
        finalize(() => this.isLoggingOut.set(false))
      )
      .subscribe({
        next: () => {
          this.completeLogout();
        },
        error: error => {
          console.error('Logout API failed:', error);

          // Clear local credentials even if server logout fails
          this.completeLogout();
        }
      });
  }

  // Clear authentication details and navigate to Login
  private completeLogout(): void {
    this.sessionState.clearSession();
    this.profileOpen.set(false);

    void this.router.navigateByUrl('/login', {
      replaceUrl: true
    });
  }


  // Close profile dropdown when clicking outside
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.profileOpen()) return;

    const target = event.target;
    if (target instanceof Node && !this.profileContainer?.nativeElement.contains(target)) {
      this.closeProfile();
    }
  }

  // Close profile dropdown on Escape
  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeProfile();
  }
}
