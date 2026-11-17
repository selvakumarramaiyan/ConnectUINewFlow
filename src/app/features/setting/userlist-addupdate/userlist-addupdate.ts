
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { UserDataStore, UserRecord } from '../user-data.store';

interface DropdownOption {
  label: string;
  value: string;
}

@Component({
  selector: 'app-userlist-addupdate',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    InputTextModule,
    SelectModule,
    DatePickerModule,
    ToggleSwitchModule,
    ToastModule
  ],
  providers: [MessageService],
  templateUrl: './userlist-addupdate.html',
  styleUrl: './userlist-addupdate.scss'
})
export class UserlistAddupdate implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly messageService = inject(MessageService);
  private readonly store = inject(UserDataStore);

  readonly currentStep = signal(0);
  readonly isEditMode = signal(false);
  readonly isSubmitting = signal(false);
  readonly photoFileName = signal('');
  readonly existingPhotoName = signal('');

  private editingId = 0;

  readonly steps = [
    { label: 'Personal Details', icon: 'pi pi-user' },
    { label: 'Job Function Mapping', icon: 'pi pi-briefcase' },
    { label: 'Operational Rules', icon: 'pi pi-sliders-h' }
  ];

  readonly managerOptions: DropdownOption[] = [
    { label: 'Demo Manager', value: 'Demo Manager' },
    { label: 'Operations Manager', value: 'Operations Manager' },
    { label: 'Team Lead', value: 'Team Lead' }
  ];

  readonly practiceOptions: DropdownOption[] = [
    { label: 'Operations', value: 'Operations' },
    { label: 'Production', value: 'Production' },
    { label: 'Finance', value: 'Finance' },
    { label: 'Benefits', value: 'Benefits' },
    { label: 'Technology', value: 'Technology' },
    { label: 'Human Resources', value: 'Human Resources' }
  ];

  readonly shiftOptions: DropdownOption[] = [
    { label: 'General', value: 'General' },
    { label: 'Morning', value: 'Morning' },
    { label: 'Evening', value: 'Evening' },
    { label: 'Night', value: 'Night' }
  ];

  readonly roleOptions: DropdownOption[] = [
    { label: 'Super Admin', value: 'Super Admin' },
    { label: 'Admin', value: 'Admin' },
    { label: 'Manager', value: 'Manager' },
    { label: 'Client', value: 'Client' },
    { label: 'User', value: 'User' }
  ];

  readonly userForm = this.fb.nonNullable.group({
    userId: ['', Validators.required],
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    phone: [''],
    location: [''],
    designation: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    reportingManager: [''],
    superManager: [''],
    practiceArea: [''],
    dateOfJoining: this.fb.control<Date | null>(null),
    shiftType: [''],
    isManager: [false],
    mis: [false],
    entity: ['CogNet', Validators.required],
    spli: [false],
    role: ['', Validators.required],
    active: [true]
  });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');

    if (!idParam) return;

    const id = Number(idParam);
    const user = this.store.getById(id);

    if (!user) {
      this.messageService.add({
        severity: 'error',
        summary: 'User Not Found',
        detail: 'The selected user could not be found.',
        life: 3000
      });
      return;
    }

    this.isEditMode.set(true);
    this.editingId = id;
    this.existingPhotoName.set(user.photoName);

    this.userForm.patchValue({
      userId: user.userId,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      location: user.location,
      designation: user.designation,
      email: user.email,
      reportingManager: user.reportingManager,
      superManager: user.superManager,
      practiceArea: user.practiceArea,
      dateOfJoining: user.dateOfJoining,
      shiftType: user.shiftType,
      isManager: user.isManager,
      mis: user.mis,
      entity: user.entity,
      spli: user.spli,
      role: user.role,
      active: user.active
    });
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

    if (!allowedTypes.includes(file.type) || file.size > 2 * 1024 * 1024) {
      input.value = '';
      this.messageService.add({
        severity: 'warn',
        summary: 'Invalid Photo',
        detail: 'Choose a JPG, PNG or WebP image up to 2 MB.',
        life: 3000
      });
      return;
    }

    // Demo stores only the filename, not image bytes.
    this.photoFileName.set(file.name);
  }

  getFieldError(field: string): boolean {
    const control = this.userForm.get(field);
    return !!control && control.invalid && control.touched;
  }

  private validateStep(step: number): boolean {
    const fields: string[][] = [
      ['userId', 'firstName', 'lastName'],
      ['designation', 'email'],
      ['entity', 'role']
    ];

    const controls = fields[step];

    for (const field of controls) {
      this.userForm.get(field)?.markAsTouched();
    }

    const valid = controls.every(field => this.userForm.get(field)?.valid);

    if (!valid) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Validation Required',
        detail: 'Please complete the required fields.',
        life: 3000
      });
    }

    return valid;
  }

  nextStep(): void {
    if (!this.validateStep(this.currentStep())) return;

    this.currentStep.update(step => Math.min(step + 1, 2));
  }

  previousStep(): void {
    this.currentStep.update(step => Math.max(step - 1, 0));
  }

  goToStep(step: number): void {
    if (step <= this.currentStep()) {
      this.currentStep.set(step);
    }
  }

  async saveUser(): Promise<void> {
    if (this.isSubmitting()) return;

    this.userForm.markAllAsTouched();

    if (this.userForm.invalid) {
      for (let step = 0; step < 3; step++) {
        if (!this.validateStep(step)) {
          this.currentStep.set(step);
          return;
        }
      }
      return;
    }

    this.isSubmitting.set(true);

    try {
      const value = this.userForm.getRawValue();

      const user: UserRecord = {
        id: this.editingId,
        ...value,
        photoName: this.photoFileName() || this.existingPhotoName()
      };

      this.store.save(user);

      this.messageService.add({
        severity: 'success',
        summary: 'Success',
        detail: this.isEditMode()
          ? 'User updated successfully in demo data.'
          : 'User created successfully in demo data.',
        life: 3000
      });

      await this.router.navigateByUrl('/app/connect/setting/users-list');
    } catch (error) {
      console.error('Save user error:', error);

      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Unable to save user.',
        life: 3000
      });
    } finally {
      this.isSubmitting.set(false);
    }
  }

  cancel(): void {
    void this.router.navigateByUrl('/app/connect/setting/users-list');
  }
}
