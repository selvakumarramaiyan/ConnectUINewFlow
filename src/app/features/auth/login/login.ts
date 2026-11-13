import { Component, inject, OnDestroy, signal } from '@angular/core';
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

import { LoadingService } from '../../../core/services/loading.service';

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    InputTextModule,
    CheckboxModule,
    ButtonModule,
    ToastModule
  ],
  providers: [MessageService],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})

export class Login implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly messageService = inject(MessageService);
  private readonly loadingService = inject(LoadingService);

  readonly showPassword = signal(false);
  readonly isSubmitting = signal(false);

  private readonly demoEmail = 'test@cognethro.com';
  private readonly demoPassword = 'Test@123';

  private loaderTimer?: ReturnType<typeof setTimeout>;
  private demoLoaderActive = false;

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

  login(): void {

    if (this.isSubmitting()) {
      return;
    }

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

    // Show global CONNECT infinity loader
    this.isSubmitting.set(true);
    this.loadingService.show();
    this.demoLoaderActive = true;

    // Demo loading time: 3 seconds
    this.loaderTimer = setTimeout(() => {
      void this.navigateToDashboard();
    });
  }

  private async navigateToDashboard(): Promise<void> {
    try {
      const navigated = await this.router.navigateByUrl(
        '/app/connect/dashboard'
      );

      if (!navigated) {
        this.messageService.add({
          severity: 'error',
          summary: 'Navigation Failed',
          detail: 'Unable to open the dashboard.',
          life: 3000
        });
      }
    } catch (error) {
      console.error('Dashboard navigation error:', error);

      this.messageService.add({
        severity: 'error',
        summary: 'Navigation Failed',
        detail: 'Unable to open the dashboard.',
        life: 3000
      });
    } finally {
      this.hideDemoLoader();
      this.isSubmitting.set(false);
    }
  }

  private hideDemoLoader(): void {
    if (this.demoLoaderActive) {
      this.loadingService.hide();
      this.demoLoaderActive = false;
    }
  }

  ngOnDestroy(): void {
    clearTimeout(this.loaderTimer);
    this.hideDemoLoader();
  }
}
