
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-forgotpassword',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, InputTextModule, ToastModule],
  providers: [MessageService],
  templateUrl: './forgotpassword.html',
  styleUrl: './forgotpassword.scss'
})
export class Forgotpassword {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly messageService = inject(MessageService);

  readonly isSubmitting = signal(false);

  readonly forgotForm = this.fb.nonNullable.group({
    email: ['', [Validators.required]]
  });

  get email() {
    return this.forgotForm.controls.email;
  }

  async submit(): Promise<void> {
    if (this.isSubmitting()) return;

    this.forgotForm.markAllAsTouched();

    if (this.forgotForm.invalid) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Validation Required',
        detail: 'Please enter your email or username.',
        life: 3000
      });
      return;
    }

    this.isSubmitting.set(true);

    try {
      // TODO: Call .NET Forgot Password API to send OTP.
      // For now, navigate to the OTP screen without sending an email.
      await this.router.navigate(['/otp']);
    } catch (error) {
      console.error('OTP navigation error:', error);
      this.messageService.add({
        severity: 'error',
        summary: 'Navigation Failed',
        detail: 'Unable to open the OTP screen.',
        life: 3000
      });
    } finally {
      this.isSubmitting.set(false);
    }
  }
}
