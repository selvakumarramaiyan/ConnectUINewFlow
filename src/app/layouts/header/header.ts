import { Component, DestroyRef, ElementRef, EventEmitter, HostListener, Input, Output, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { SessionStateService } from '../../core/services/session-state.service';
import { UserRole } from '../../core/enums/user-role.enum';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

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
  // Profile Photo
  private readonly destroyRef = inject(DestroyRef);
  private profilePhotoUrl: string | null = null;
  private photoRequestVersion = 0;

  readonly profileImage = signal<string | null>(null);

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

  constructor() {
    effect(() => {
      const userId = Number(this.sessionState.userId());

      if (Number.isSafeInteger(userId) && userId > 0) {
        this.loadProfilePhoto(userId);
      } else {
        ++this.photoRequestVersion;
        this.clearProfilePhoto();
      }
    });

    this.destroyRef.onDestroy(() => {
      this.clearProfilePhoto();
    });
  }

  // Load User Profile Photo
  private loadProfilePhoto(userId: number): void {
    const version = ++this.photoRequestVersion;

    this.clearProfilePhoto();

    this.http.get(
      `${environment.apiBaseUrl.replace(/\/+$/, '')}/api/users/${userId}/photo`,
      { responseType: 'blob' }
    ).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (blob: Blob) => {
        if (version !== this.photoRequestVersion) return;

        if (!blob.size || !blob.type.startsWith('image/')) {
          return;
        }

        this.profilePhotoUrl = URL.createObjectURL(blob);
        this.profileImage.set(this.profilePhotoUrl);
      },
      error: () => {
        if (version !== this.photoRequestVersion) return;
        this.clearProfilePhoto();
      }
    });
  }

  // Reset Profile Photo
  private clearProfilePhoto(): void {
    this.profileImage.set(null);

    if (this.profilePhotoUrl) {
      URL.revokeObjectURL(this.profilePhotoUrl);
      this.profilePhotoUrl = null;
    }
  }

  // Handle Invalid Image
  onProfileImageError(): void {
    this.clearProfilePhoto();
  }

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
