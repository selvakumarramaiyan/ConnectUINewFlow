import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { InputTextModule } from 'primeng/inputtext';
import { CheckboxModule } from 'primeng/checkbox';
import { ButtonModule } from 'primeng/button';


@Component({
  selector: 'app-login',
   imports: [
    ReactiveFormsModule,
    InputTextModule,
    CheckboxModule,
    ButtonModule,
    ToastModule
  ],
  providers: [MessageService],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})

export class Login {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly messageService = inject(MessageService);

  // UI state
  readonly showPassword = signal(false);

  // Demo credentials
  private readonly demoEmail = 'test@cognethro.com';
  private readonly demoPassword = 'Test@123';

  // Reactive Form
  readonly loginForm = this.fb.nonNullable.group({
    email: ['', Validators.required],
    password: ['', Validators.required],
    rememberMe: [false]
  });

  // Form controls
  get email() {
    return this.loginForm.controls.email;
  }

  get password() {
    return this.loginForm.controls.password;
  }

  // Password visibility
  togglePassword(): void {
    this.showPassword.update(value => !value);
  }

  // Login
  login(): void {

    this.loginForm.markAllAsTouched();

    if (this.loginForm.invalid) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Validation Required',
        detail: 'Please enter your email and password.',
        life: 3000
      });
      return;
    }

    const { email, password } = this.loginForm.getRawValue();

    const isValid =
      email.trim().toLowerCase() === this.demoEmail &&
      password === this.demoPassword;

    if (!isValid) {
      this.messageService.add({
        severity: 'error',
        summary: 'Login Failed',
        detail: 'Invalid email or password.',
        life: 3000
      });
      return;
    }

    void this.router.navigateByUrl('/app/dashboard');
  }
}
