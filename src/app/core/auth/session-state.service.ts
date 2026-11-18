
import { Injectable, computed, signal } from '@angular/core';
import { LoginResponseDto } from './models/login.model';
import { UserRole } from '../enums/user-role.enum';

@Injectable({
  providedIn: 'root'
})
export class SessionStateService {
  // Local storage keys
  private readonly TOKEN_KEY = 'connect_access_token';
  private readonly USER_ID_KEY = 'connect_user_id';
  private readonly USER_ROLE_KEY = 'connect_user_role';

  // Valid application roles
  private readonly validRoles: number[] = [
    UserRole.SuperAdmin,
    UserRole.Auditor,
    UserRole.User,
    UserRole.Client,
    UserRole.TeamLead,
    UserRole.Manager
  ];

  // Initialize Signals from localStorage
  private readonly accessTokenState = signal<string | null>(
    this.getStoredValue(this.TOKEN_KEY)
  );
  private readonly userIdState = signal<number | string | null>(
    this.getStoredValue(this.USER_ID_KEY)
  );
  private readonly userRoleState = signal<UserRole | null>(this.getStoredRole());

  // Public readonly Signals
  readonly accessToken = this.accessTokenState.asReadonly();
  readonly userId = this.userIdState.asReadonly();
  readonly userRole = this.userRoleState.asReadonly();
  readonly isAuthenticated = computed(() => !!this.accessTokenState());

  // Save session after login
  setSession(response: LoginResponseDto): void {
    if (response.mfaRequired || !response.accessToken) {
      throw new Error('Authentication is incomplete.');
    }

    const role = Number(response.userRole);
    if (!this.validRoles.includes(role)) {
      throw new Error(`Unknown user role: ${role}`);
    }

    // Store in browser localStorage
    localStorage.setItem(this.TOKEN_KEY, response.accessToken);
    localStorage.setItem(this.USER_ID_KEY, String(response.userId ?? ''));
    localStorage.setItem(this.USER_ROLE_KEY, String(role));

    // Update Angular Signals
    this.accessTokenState.set(response.accessToken);
    this.userIdState.set(response.userId);
    this.userRoleState.set(role as UserRole);
  }

  // Clear session on logout
  clearSession(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_ID_KEY);
    localStorage.removeItem(this.USER_ROLE_KEY);

    this.accessTokenState.set(null);
    this.userIdState.set(null);
    this.userRoleState.set(null);
  }

  // Read localStorage
  private getStoredValue(key: string): string | null {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  }

  // Read stored user role
  private getStoredRole(): UserRole | null {
    const storedRole = this.getStoredValue(this.USER_ROLE_KEY);
    if (!storedRole) return null;

    const role = Number(storedRole);
    return this.validRoles.includes(role) ? role as UserRole : null;
  }
}
