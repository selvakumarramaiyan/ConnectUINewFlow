
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';

import { InputTextModule } from 'primeng/inputtext';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

// Check whether New Password and Confirm Password match
function passwordMatchValidator(
  control: AbstractControl
): ValidationErrors | null {

  const password = control.get('newPassword')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;

  if (!password || !confirmPassword) {
    return null;
  }

  return password === confirmPassword
    ? null
    : { passwordMismatch: true };
}

@Component({
  selector: 'app-forgotpassword',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    InputTextModule,
    ToastModule
  ],
  providers: [MessageService],
  templateUrl: './forgotpassword.html',
  styleUrl: './forgotpassword.scss'
})
export class Forgotpassword {

  private readonly fb = inject(FormBuilder);
  private readonly messageService = inject(MessageService);

  readonly isSubmitting = signal(false);

  readonly showNewPassword = signal(false);
  readonly showConfirmPassword = signal(false);

  readonly forgotForm = this.fb.nonNullable.group({
    email: ['', Validators.required],
    newPassword: [
      '',
      [
        Validators.required,
        Validators.minLength(8)
      ]
    ],
    confirmPassword: ['', Validators.required]
  }, {
    validators: passwordMatchValidator
  });

  get email() {
    return this.forgotForm.controls.email;
  }

  get newPassword() {
    return this.forgotForm.controls.newPassword;
  }

  get confirmPassword() {
    return this.forgotForm.controls.confirmPassword;
  }

  toggleNewPassword(): void {
    this.showNewPassword.update(value => !value);
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword.update(value => !value);
  }

  submit(): void {

    if (this.isSubmitting()) return;

    this.forgotForm.markAllAsTouched();

    if (this.forgotForm.invalid) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Validation Required',
        detail: 'Please enter valid details and matching passwords.',
        life: 3000
      });

      return;
    }

    // TODO: Integrate the password recovery API.
    // The server must verify identity through OTP before
    // accepting a new password.
    //
    // Do not place passwords in query parameters,
    // router state, or localStorage.
    //
    // Only navigate to OTP after the backend has
    // successfully initiated the recovery challenge.

    this.messageService.add({
      severity: 'info',
      summary: 'API Integration Pending',
      detail: 'Form validation passed. Password recovery API is not connected yet.',
      life: 3500
    });
  }
}
