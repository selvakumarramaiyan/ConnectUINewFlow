
import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { ClientDemographics } from './client-demographics/client-demographics';
import { ClientContacts } from './client-contacts/client-contacts';
import { ClientProcesses } from './client-processes/client-processes';
import { ClientActivities } from './client-activities/client-activities';
import { ClientDocuments } from './client-documents/client-documents';
import { ClientWorkforce, WorkforceAssignment } from './client-workforce/client-workforce';
import {
  ClientActivity,
  ClientContact,
  ClientDocument,
  ClientProcess,
  ClientSubprocess
} from '../client-data.store';

@Component({
  selector: 'app-clientlist-addupdate',
  standalone: true,
  imports: [
    ToastModule,
    ClientDemographics,
    ClientContacts,
    ClientProcesses,
    ClientActivities,
    ClientDocuments,
    ClientWorkforce
  ],
  providers: [MessageService],
  templateUrl: './clientlist-addupdate.html'
})

export class ClientlistAddupdate implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly messages = inject(MessageService);

  @ViewChild(ClientDemographics) demographicsComponent?: ClientDemographics;

  readonly currentStep = signal(0);
  readonly isEditMode = signal(false);
  readonly isViewMode = signal(false);
  readonly isSubmitting = signal(false);
  readonly clientName = signal('');

  editingId = 0;

  readonly steps = [
    { label: 'Client Demographics', icon: 'pi pi-building' },
    { label: 'Client Contact', icon: 'pi pi-address-book' },
    { label: 'Processes', icon: 'pi pi-sitemap' },
    { label: 'Activities', icon: 'pi pi-calendar' },
    { label: 'Documents', icon: 'pi pi-file' },
    { label: 'Workforce', icon: 'pi pi-users' }
  ];

  readonly processes = signal<ClientProcess[]>([]);
  readonly subprocesses = signal<ClientSubprocess[]>([]);
  readonly activities = signal<ClientActivity[]>([]);
  readonly documents = signal<ClientDocument[]>([]);
  readonly workforceAssignments = signal<WorkforceAssignment[]>([]);

  ngOnInit(): void {
    this.isViewMode.set(this.route.snapshot.queryParamMap.get('mode') === 'view');

    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) return;

    const id = Number(idParam);
    if (!Number.isSafeInteger(id) || id <= 0) {
      this.showMessage('error', 'Invalid Client', 'Invalid client ID.');
      return;
    }

    this.editingId = id;
    this.isEditMode.set(true);
  }


  private validateStep(step: number): boolean {
    if (this.isViewMode() || step !== 0) return true;

    const child = this.demographicsComponent;

    if (!child || child.isLoading()) return false;

    const form = child.demographicsForm;
    form.markAllAsTouched();

    if (form.invalid) {
      this.showMessage(
        'warn',
        'Validation Required',
        'Please complete all required client demographics fields.'
      );
      return false;
    }

    this.clientName.set(form.getRawValue().clientName.trim());

    return true;
  }


  nextStep(): void {
    if (this.isSubmitting() || !this.validateStep(this.currentStep())) return;
    this.currentStep.update(step => Math.min(step + 1, this.steps.length - 1));
  }

  previousStep(): void {
    if (this.isSubmitting()) return;
    this.currentStep.update(step => Math.max(0, step - 1));
  }

  goToStep(step: number): void {
    if (this.isSubmitting()) return;
    if (step < 0 || step >= this.steps.length || step > this.currentStep()) return;
    if (!this.validateStep(this.currentStep())) return;

    this.currentStep.set(step);
  }

  async saveClient(): Promise<void> {
    if (this.isViewMode() || this.isSubmitting() || !this.validateStep(0)) return;

    const child = this.demographicsComponent;
    if (!child) return;

    this.isSubmitting.set(true);

    try {
      const saved = await child.saveClient();

      if (saved) {
        this.clientName.set(child.demographicsForm.getRawValue().clientName.trim());
        // Stay on Client Demographics screen.
        // Do not navigate after saving.
      }
    } finally {
      this.isSubmitting.set(false);
    }
  }

  async updateDemographics(): Promise<void> {
    if (!this.isEditMode() || this.isViewMode() || this.isSubmitting()) return;
    if (!this.validateStep(0)) return;

    const child = this.demographicsComponent;
    if (!child) return;

    this.isSubmitting.set(true);

    try {
      await child.saveClient();
    } finally {
      this.isSubmitting.set(false);
    }
  }


  cancel(): void {
    if (this.isSubmitting()) return;
    void this.router.navigateByUrl('/app/connect/setting/client-management');
  }

  private showMessage(
    severity: 'success' | 'warn' | 'error',
    summary: string,
    detail: string
  ): void {
    this.messages.add({ severity, summary, detail, life: 3000 });
  }

  finish(): void {
    if (this.isSubmitting()) return;
    void this.router.navigateByUrl('/app/connect/setting/client-management');
  }
}
