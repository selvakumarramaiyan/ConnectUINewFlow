
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { InputOtpModule } from 'primeng/inputotp';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { environment } from '../../../../environments/environment';
import { PasswordRecoveryStateService, PasswordSetRequest, PasswordSetResponse } from '../../../core/services/password-recovery.service';

interface ResendOtpResponse {
  data: {
    mfaChallengeId?: string | null;
    maskedEmail?: string | null;
    otpExpiresAt?: string | null;
    resendAvailableAt?: string | null;
  } | null;
  success: boolean;
  message: string;
  statusCode: number;
  errors: string[];
}

@Component({
  selector: 'app-otp',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, InputOtpModule, ToastModule],
  providers: [MessageService],
  templateUrl: './otp.html',
  styleUrl: './otp.scss'
})
export class Otp implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly messageService = inject(MessageService);
  private readonly recoveryState = inject(PasswordRecoveryStateService);

  private readonly baseUrl = environment.apiBaseUrl.replace(/\/+$/, '');
  private readonly passwordSetUrl = `${this.baseUrl}/api/auth/passwordSet`;
  private readonly resendOtpUrl = `${this.baseUrl}/api/auth/mfa/challenges`;

  private timerId: ReturnType<typeof setInterval> | null = null;
  private otpExpiresAt = 0;
  private resendAvailableAt = 0;

  readonly isSubmitting = signal(false);
  readonly isResending = signal(false);
  readonly isCompleted = signal(false);
  readonly otpRemainingSeconds = signal(0);
  readonly resendRemainingSeconds = signal(0);

  readonly isOtpExpired = computed(() => this.otpRemainingSeconds() <= 0);

  readonly canResend = computed(() =>
    this.resendRemainingSeconds() <= 0 &&
    !this.isSubmitting() &&
    !this.isResending() &&
    !this.isCompleted()
  );

  readonly otpTimer = computed(() =>
    this.formatTime(this.otpRemainingSeconds())
  );

  readonly resendTimer = computed(() =>
    this.formatTime(this.resendRemainingSeconds())
  );

  readonly otpForm = this.fb.nonNullable.group({
    otp: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]]
  });

  get otp() {
    return this.otpForm.controls.otp;
  }

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.stopTimer();
    });
  }

  ngOnInit(): void {
    const recovery = this.recoveryState.get();

    if (!recovery) {
      void this.router.navigateByUrl('/forgot-password', {
        replaceUrl: true
      });
      return;
    }

    if (!recovery.otpExpiresAt || !recovery.resendAvailableAt) {
      this.showMessage(
        'error',
        'Recovery Details Missing',
        'OTP expiry information is unavailable. Please restart recovery.'
      );
      this.recoveryState.clear();
      return;
    }

    // Read timestamps returned by the first API call
    this.startTimer(
      recovery.otpExpiresAt,
      recovery.resendAvailableAt
    );
  }

  // Start or restart countdowns from absolute expiry times
  private startTimer(
    otpExpiry: string,
    resendAvailable: string
  ): void {
    const otpTime = Date.parse(otpExpiry);
    const resendTime = Date.parse(resendAvailable);

    if (!Number.isFinite(otpTime) || !Number.isFinite(resendTime)) {
      this.showMessage(
        'error',
        'Invalid Expiry Time',
        'The API returned invalid OTP expiry information.'
      );
      return;
    }

    this.otpExpiresAt = otpTime;
    this.resendAvailableAt = resendTime;

    this.stopTimer();
    this.updateTimer();

    this.timerId = setInterval(() => {
      this.updateTimer();
    }, 1000);
  }

  private updateTimer(): void {
    const now = Date.now();

    this.otpRemainingSeconds.set(
      Math.max(0, Math.ceil((this.otpExpiresAt - now) / 1000))
    );

    this.resendRemainingSeconds.set(
      Math.max(0, Math.ceil((this.resendAvailableAt - now) / 1000))
    );
  }

  private stopTimer(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
  }

  // Verify OTP and update password
  verifyOtp(): void {
    if (this.isSubmitting() || this.isResending() || this.isCompleted()) return;

    this.updateTimer();

    if (this.isOtpExpired()) {
      this.showMessage(
        'warn',
        'OTP Expired',
        'Your OTP has expired. Please request a new OTP.'
      );
      return;
    }

    this.otpForm.markAllAsTouched();

    if (this.otpForm.invalid) {
      this.showMessage(
        'warn',
        'Invalid OTP',
        'Please enter a valid 6-digit OTP.'
      );
      return;
    }

    const recovery = this.recoveryState.get();

    if (!recovery) {
      this.showMessage(
        'warn',
        'Recovery Session Missing',
        'Please start password recovery again.'
      );
      return;
    }

    const request: PasswordSetRequest = {
      userInput: recovery.userInput,
      newPassword: recovery.newPassword,
      confirmPassword: recovery.confirmPassword,
      isNewLogin: false,
      mfaChallengeId: recovery.mfaChallengeId,
      otp: Number(this.otp.value)
    };

    this.isSubmitting.set(true);

    this.http.post<PasswordSetResponse>(this.passwordSetUrl, request)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSubmitting.set(false))
      )
      .subscribe({
        next: response => {
          if (!response.success || response.data?.passwordChanged !== true) {
            this.showMessage(
              'error',
              'OTP Verification Failed',
              response.message || 'Invalid OTP or password update not confirmed.'
            );
            return;
          }

          this.isCompleted.set(true);
          this.stopTimer();
          this.recoveryState.clear();
          this.otpForm.reset();

          this.showMessage(
            'success',
            'Password Updated',
            response.message || 'Your password has been changed successfully.'
          );

          // Display success message for 3 seconds
          setTimeout(() => {
            void this.router.navigateByUrl('/login', {
              replaceUrl: true
            });
          }, 3000);
        },
        error: (error: HttpErrorResponse) => {
          this.showMessage(
            'error',
            'OTP Verification Failed',
            this.getErrorMessage(error)
          );
        }
      });
  }

  // Resend OTP through the MFA challenge API
  resendOtp(): void {
    this.updateTimer();

    if (!this.canResend()) return;

    const recovery = this.recoveryState.get();

    if (!recovery) {
      this.showMessage(
        'warn',
        'Recovery Session Missing',
        'Please start password recovery again.'
      );
      return;
    }

    this.isResending.set(true);

    this.http.post<ResendOtpResponse>(
      this.resendOtpUrl,
      { mfaChallengeId: recovery.mfaChallengeId }
    )
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isResending.set(false))
      )
      .subscribe({
        next: response => {
          if (!response.success) {
            this.showMessage(
              'error',
              'Resend OTP Failed',
              response.message || 'Unable to resend OTP.'
            );
            return;
          }

          const data = response.data;

          // Prefer server timestamps; use configured durations only
          // when the resend response omits those timestamps.
          const now = Date.now();

          const otpExpiresAt = data?.otpExpiresAt ||
            new Date(now + 5 * 60 * 1000).toISOString();

          const resendAvailableAt = data?.resendAvailableAt ||
            new Date(now + 2 * 60 * 1000).toISOString();

          // Update the challenge ID if the API returns a new one
          this.recoveryState.updateChallenge({
            mfaChallengeId: data?.mfaChallengeId,
            maskedEmail: data?.maskedEmail,
            otpExpiresAt,
            resendAvailableAt
          });

          // Previous OTP is no longer displayed
          this.otpForm.reset();

          // Restart the 5-minute and 2-minute timers
          this.startTimer(otpExpiresAt, resendAvailableAt);

          this.showMessage(
            'success',
            'OTP Resent',
            response.message || 'A new OTP has been sent to your registered email.'
          );
        },
        error: (error: HttpErrorResponse) => {
          this.showMessage(
            'error',
            'Resend OTP Failed',
            this.getErrorMessage(error)
          );
        }
      });
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 0) {
      return 'Unable to connect to the API.';
    }

    if (error.status === 429) {
      return 'Too many attempts. Please try again later.';
    }

    const apiMessage = error.error?.message;

    return typeof apiMessage === 'string' && apiMessage.trim()
      ? apiMessage
      : 'Request failed. Please try again.';
  }

  private showMessage(
    severity: 'success' | 'info' | 'warn' | 'error',
    summary: string,
    detail: string
  ): void {
    this.messageService.add({
      severity,
      summary,
      detail,
      life: 3000
    });
  }
}
