
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-otp',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, InputTextModule, ToastModule],
  providers: [MessageService],
  templateUrl: './otp.html',
  styleUrl: './otp.scss'
})
export class Otp {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly messageService = inject(MessageService);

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

  async verifyOtp(): Promise<void> {
    if (this.isSubmitting()) return;

    this.otpForm.markAllAsTouched();

    if (this.otpForm.invalid) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Invalid OTP',
        detail: 'Please enter a valid 6-digit OTP.',
        life: 3000
      });
      return;
    }

    // Demo only: Replace with .NET OTP verification API.
    if (this.otp.value !== '123456') {
      this.messageService.add({
        severity: 'error',
        summary: 'Invalid OTP',
        detail: 'Invalid verification code. Demo OTP: 123456.',
        life: 3000
      });
      return;
    }

    this.isSubmitting.set(true);

    try {
      await this.router.navigateByUrl('/reset-password');
    } catch (error) {
      console.error('Reset password navigation error:', error);
      this.messageService.add({
        severity: 'error',
        summary: 'Navigation Failed',
        detail: 'Unable to open the reset password screen.',
        life: 3000
      });
    } finally {
      this.isSubmitting.set(false);
    }
  }

  resendOtp(): void {
    // TODO: Integrate .NET Resend OTP API.
    this.messageService.add({
      severity: 'info',
      summary: 'Demo Mode',
      detail: 'OTP resend API is not connected yet.',
      life: 3000
    });
  }
}
