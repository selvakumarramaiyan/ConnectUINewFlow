
import {
  Component,
  DestroyRef,
  inject,
  signal
} from '@angular/core';

import { Router, RouterLink } from '@angular/router';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  HttpClient,
  HttpErrorResponse
} from '@angular/common/http';

import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { InputTextModule } from 'primeng/inputtext';
import { CheckboxModule } from 'primeng/checkbox';

import { environment } from '../../../../environments/environment';

import { LoadingService } from '../../../core/services/loading.service';
import { SessionStateService } from '../../../core/auth/session-state.service';
import { CryptoService } from '../../../core/security/crypto.service';

import {
  LoginApiResponse,
  LoginResponseDto
} from '../../../core/auth/models/login.model';

import { UserRole } from '../../../core/enums/user-role.enum';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    InputTextModule,
    CheckboxModule,
    ToastModule
  ],
  providers: [MessageService],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class Login {

  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly messageService = inject(MessageService);
  private readonly loadingService = inject(LoadingService);
  private readonly sessionState = inject(SessionStateService);
  private readonly cryptoService = inject(CryptoService);

  readonly showPassword = signal(false);
  readonly isSubmitting = signal(false);

  readonly mfaRequired = signal(false);
  readonly maskedEmail = signal<string | null>(null);

  readonly loginForm = this.fb.nonNullable.group({
    email: ['', Validators.required],
    password: ['', Validators.required],
    rememberMe: [false]
  });

  get email() {
    return this.loginForm.controls.email;
  }

  get password() {
    return this.loginForm.controls.password;
  }

  togglePassword(): void {
    this.showPassword.update(value => !value);
  }

  // =====================================================
  // LOGIN API
  // =====================================================
  login(): void {

    if (this.isSubmitting()) {
      return;
    }

    this.loginForm.markAllAsTouched();

    if (this.loginForm.invalid) {
      this.showMessage(
        'warn',
        'Validation Required',
        'Please enter your username and password.'
      );
      return;
    }

    const formValue = this.loginForm.getRawValue();

    const username = formValue.email.trim();

    if (!username) {
      this.email.setErrors({ required: true });

      this.showMessage(
        'warn',
        'Validation Required',
        'Please enter your email or username.'
      );
      return;
    }

    // Clear any previous session before authentication.
    this.sessionState.clearSession();

    this.mfaRequired.set(false);
    this.maskedEmail.set(null);

    // Legacy DES encryption compatibility.
    let encryptedPassword: string;

    try {
      encryptedPassword = this.cryptoService.encryptPassword(
        formValue.password
      );

    } catch (error) {

      console.error('Password encryption failed:', error);

      this.showMessage(
        'error',
        'Encryption Failed',
        'Unable to prepare the login request.'
      );

      return;
    }

    const request = {
      userInput: username,
      password: encryptedPassword
    };

    this.isSubmitting.set(true);
    this.loadingService.show();

    this.http.post<LoginApiResponse>(
      `${environment.apiBaseUrl.replace(/\/+$/, '')}/api/auth/sessions`,
      request
    )
    .pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        // Navigation completes asynchronously.
        // Stop loading after the HTTP request finishes.
        this.stopLoading();
      })
    )
    .subscribe({

      next: response => {

        if (!response.success || !response.data) {

          this.showMessage(
            'error',
            'Login Failed',
            response.message || 'Invalid login response.'
          );

          return;
        }

        void this.handleLoginResponse(response.data);
      },

      error: (error: HttpErrorResponse) => {
        this.handleLoginError(error);
      }

    });
  }

  // =====================================================
  // HANDLE LOGIN RESPONSE
  // =====================================================
  private async handleLoginResponse(
    response: LoginResponseDto
  ): Promise<void> {

    // MFA verification must finish before app access.
    if (response.mfaRequired) {

      this.sessionState.clearSession();

      this.mfaRequired.set(true);
      this.maskedEmail.set(response.maskedEmail);

      this.showMessage(
        'info',
        'MFA Verification Required',
        'Please complete MFA verification.'
      );

      // MFA challenge/verification API integration pending.
      return;
    }

    if (!response.accessToken) {

      this.showMessage(
        'error',
        'Login Failed',
        'Access token was not returned by the API.'
      );

      return;
    }

    const role = Number(response.userRole);

    // Configured sidebar roles.
    const allowedRoles: number[] = [
      UserRole.SuperAdmin,
      UserRole.User,
      UserRole.Client,
      UserRole.Manager
    ];

    if (!allowedRoles.includes(role)) {

      this.sessionState.clearSession();

      this.showMessage(
        'warn',
        'Access Not Configured',
        `Application permissions are not configured for role ${role}.`
      );

      return;
    }

    try {

      // IMPORTANT: Save JWT and role BEFORE navigation.
      this.sessionState.setSession(response);

      const dashboardUrl =
        role === UserRole.Client
          ? '/app/connect-portal/dashboard'
          : '/app/connect/dashboard';

      // Debugging (do not log JWT/password values).
      console.log('Login successful');
      console.log('User role:', role);
      console.log(
        'Session authenticated:',
        this.sessionState.isAuthenticated()
      );
      console.log('Navigating to:', dashboardUrl);

      const navigated = await this.router.navigateByUrl(
        dashboardUrl
      );

      if (!navigated) {

        this.sessionState.clearSession();

        this.showMessage(
          'error',
          'Navigation Failed',
          'Dashboard navigation was cancelled.'
        );

        return;
      }

      console.log('Dashboard navigation successful');

    } catch (error) {

      this.sessionState.clearSession();

      console.error('Dashboard navigation error:', error);

      this.showMessage(
        'error',
        'Navigation Failed',
        'Unable to open the dashboard.'
      );
    }
  }

  // =====================================================
  // HANDLE LOGIN API ERRORS
  // =====================================================
  private handleLoginError(
    error: HttpErrorResponse
  ): void {

    let detail = 'Login failed. Please try again.';

    switch (error.status) {

      case 0:
        detail =
          'Unable to connect to the API. Check server availability and CORS.';
        break;

      case 400:
        detail = 'Invalid login request.';
        break;

      case 401:
        detail = 'Invalid username or password.';
        break;

      case 403:
        detail = 'You do not have permission to log in.';
        break;

      case 429:
        detail = 'Too many login attempts. Please try again later.';
        break;

      default:
        if (error.status >= 500) {
          detail = 'Server error. Please try again later.';
        }
        break;
    }

    this.showMessage(
      'error',
      'Login Failed',
      detail
    );
  }

  // =====================================================
  // STOP LOADING
  // =====================================================
  private stopLoading(): void {
    this.loadingService.hide();
    this.isSubmitting.set(false);
  }

  // =====================================================
  // COMMON TOAST
  // =====================================================
  private showMessage(
    severity: 'success' | 'info' | 'warn' | 'error',
    summary: string,
    detail: string
  ): void {

    this.messageService.add({
      severity,
      summary,
      detail,
      life: 3500
    });
  }
}
