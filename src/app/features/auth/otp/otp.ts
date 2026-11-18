
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { InputTextModule } from 'primeng/inputtext';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { environment } from '../../../../environments/environment';
import { PasswordRecoveryStateService, PasswordSetRequest, PasswordSetResponse } from '../../../core/services/password-recovery.service';
import { InputOtpModule } from 'primeng/inputotp';


@Component({
  selector: 'app-otp',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, InputTextModule, ToastModule, InputOtpModule],
  providers: [MessageService],
  templateUrl: './otp.html',
  styleUrl: './otp.scss'
})
export class Otp {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly messageService = inject(MessageService);
  private readonly recoveryState = inject(PasswordRecoveryStateService);

  private readonly apiUrl = `${environment.apiBaseUrl.replace(/\/+$/, '')}/api/auth/passwordSet`;

  readonly isSubmitting = signal(false);

  readonly otpForm = this.fb.nonNullable.group({
    otp: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]]
  });

  get otp() {
    return this.otpForm.controls.otp;
  }

  onOtpInput(): void {
    const value = this.otp.value.replace(/\D/g, '').slice(0, 6);

    if (this.otp.value !== value) {
      this.otp.setValue(value);
    }
  }

  // Second API call: Verify OTP and update password
  verifyOtp(): void {
    if (this.isSubmitting()) return;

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

    // Check OTP expiry before submitting
    if (
      recovery.otpExpiresAt &&
      Date.now() >= new Date(recovery.otpExpiresAt).getTime()
    ) {
      this.showMessage(
        'warn',
        'OTP Expired',
        'Your verification code has expired. Please restart password recovery.'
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

    this.http.post<PasswordSetResponse>(this.apiUrl, request)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSubmitting.set(false))
      )
      .subscribe({
        next: response => {
          if (!response.success) {
            this.showMessage(
              'error',
              'OTP Verification Failed',
              response.message || 'Invalid verification code.'
            );
            return;
          }

          // Confirm password was updated successfully
          if (response.data?.passwordChanged !== true) {
            this.showMessage(
              'warn',
              'Verification Incomplete',
              response.message || 'Password update was not confirmed.'
            );
            return;
          }

          // Remove the temporary password and challenge ID
          this.recoveryState.clear();
          this.otpForm.reset();

          this.messageService.add({
            severity: 'success',
            summary: 'Password Update',
            detail: response.message || 'Your password has been changed successfully.',
            life: 2000
          });

          // Return to Login after successful password update
          setTimeout(() => {
            void this.router.navigateByUrl('/login', {
              replaceUrl: true
            });
          }, 2000);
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

  // Resend OTP requires a confirmed backend API contract
  resendOtp(): void {
    this.showMessage(
      'info',
      'Resend OTP',
      'Resend OTP functionality is not configured yet.'
    );
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 0) {
      return 'Unable to connect to the API. Check server availability.';
    }

    if (error.status === 429) {
      return 'Too many attempts. Please try again later.';
    }

    const apiMessage = error.error?.message;

    return typeof apiMessage === 'string' && apiMessage.trim()
      ? apiMessage
      : 'Unable to verify OTP. Please try again.';
  }

  private showMessage(
    severity: 'success' | 'info' | 'warn' | 'error',
    summary: string,
    detail: string
  ): void {
    this.messageService.add({ severity, summary, detail, life: 3500 });
  }
}
