import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ToastModule } from 'primeng/toast';
import { InputTextModule } from 'primeng/inputtext';
import { MessageService } from 'primeng/api';

function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('newPassword')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;
  return password === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, InputTextModule, ToastModule],
  providers: [MessageService],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.scss',
})

export class ResetPassword {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly messageService = inject(MessageService);

  readonly showNewPassword = signal(false);
  readonly showConfirmPassword = signal(false);
  readonly isSubmitting = signal(false);

  readonly resetForm = this.fb.nonNullable.group({
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required]
  }, { validators: passwordMatchValidator });

  get newPassword() {
    return this.resetForm.controls.newPassword;
  }

  get confirmPassword() {
    return this.resetForm.controls.confirmPassword;
  }

  toggleNewPassword(): void {
    this.showNewPassword.update(value => !value);
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword.update(value => !value);
  }

  async resetPassword(): Promise<void> {
    if (this.isSubmitting()) return;

    this.resetForm.markAllAsTouched();

    if (this.resetForm.invalid) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Validation Required',
        detail: 'Please enter valid and matching passwords.',
        life: 3000
      });
      return;
    }

    this.isSubmitting.set(true);

    try {
      // TODO: Call .NET Reset Password API using the
      // short-lived token issued after OTP verification.
      // Never mark the password as reset until the API succeeds.

      this.messageService.add({
        severity: 'info',
        summary: 'Demo Mode',
        detail: 'Password reset API is not connected yet.',
        life: 3000
      });

      // After successful API response, use:
      // await this.router.navigateByUrl('/login');
    } catch (error) {
      console.error('Password reset error:', error);
      this.messageService.add({
        severity: 'error',
        summary: 'Reset Failed',
        detail: 'Unable to reset your password.',
        life: 3000
      });
    } finally {
      this.isSubmitting.set(false);
    }
  }
}
