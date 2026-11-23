import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import {
  ClientActivity,
  ClientContact,
  ClientDataStore,
  ClientDocument,
  ClientProcess,
  ClientRecord,
  ClientSubprocess
} from '../client-data.store';
import { ClientDemographics } from './client-demographics/client-demographics';
import { ClientContacts } from './client-contacts/client-contacts';
import { ClientProcesses } from './client-processes/client-processes';
import { ClientActivities } from './client-activities/client-activities';
import { ClientDocuments } from './client-documents/client-documents';
import { ClientWorkforce, WorkforceAssignment } from './client-workforce/client-workforce';
@Component({
  selector: 'app-clientlist-addupdate',
  standalone: true,
  imports: [
    ReactiveFormsModule,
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
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly messages = inject(MessageService);
  private readonly store = inject(ClientDataStore);
  readonly currentStep = signal(0);
  readonly isEditMode = signal(false);
  readonly isSubmitting = signal(false);
  editingId = 0;
  private originalCreatedBy = '';
  private originalCreatedDate = '';
  readonly steps = [
    {
      label: 'Client Demographics',
      icon: 'pi pi-building'
    },
    {
      label: 'Client Contact',
      icon: 'pi pi-address-book'
    },
    {
      label: 'Processes',
      icon: 'pi pi-sitemap'
    },
    {
      label: 'Activities',
      icon: 'pi pi-calendar'
    },
    {
      label: 'Documents',
      icon: 'pi pi-file'
    },
    {
      label: 'Workforce',
      icon: 'pi pi-users'
    }
  ];
  readonly demographicsForm = this.fb.nonNullable.group({
    clientName: ['', Validators.required],
    address: [''],
    city: [''],
    state: [''],
    zip: [''],
    phone: [''],
    clientType: [''],
    effectiveDate: [''],
    active: [true]
  });
  readonly contacts = signal<ClientContact[]>([]);
  readonly processes = signal<ClientProcess[]>([]);
  readonly subprocesses = signal<ClientSubprocess[]>([]);
  readonly activities = signal<ClientActivity[]>([]);
  readonly documents = signal<ClientDocument[]>([]);
  readonly workforceAssignments = signal<WorkforceAssignment[]>([]);
  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) {
      this.isEditMode.set(false);
      return;
    }
    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) {
      this.showMessage(
        'error',
        'Invalid Client',
        'Invalid client ID.'
      );
      return;
    }
    const client = this.store.getById(id);
    if (!client) {
      this.showMessage(
        'error',
        'Not Found',
        'Client not found.'
      );
      return;
    }
    this.isEditMode.set(true);
    this.editingId = id;
    this.originalCreatedBy = client.createdBy;
    this.originalCreatedDate = client.createdDate;
    this.demographicsForm.patchValue({
      clientName: client.clientName,
      address: client.address,
      city: client.city,
      state: client.state,
      zip: client.zip,
      phone: client.phone,
      clientType: client.clientType,
      effectiveDate: client.effectiveDate,
      active: client.active
    });
    this.contacts.set([...(client.contacts ?? [])]);
    this.processes.set([...(client.processes ?? [])]);
    this.subprocesses.set([...(client.subprocesses ?? [])]);
    this.activities.set([...(client.activities ?? [])]);
    this.documents.set([...(client.documents ?? [])]);
  }
  private validateStep(step: number): boolean {
    if (step !== 0) {
      return true;
    }
    this.demographicsForm.markAllAsTouched();
    if (this.demographicsForm.valid) {
      return true;
    }
    this.showMessage(
      'warn',
      'Validation Required',
      'Please enter Client Name.'
    );
    return false;
  }
  nextStep(): void {
    if (this.isSubmitting()) {
      return;
    }
    if (!this.validateStep(this.currentStep())) {
      return;
    }
    this.currentStep.update(step =>
      Math.min(step + 1, this.steps.length - 1)
    );
  }
  previousStep(): void {
    if (this.isSubmitting()) {
      return;
    }
    this.currentStep.update(step =>
      Math.max(0, step - 1)
    );
  }
  goToStep(step: number): void {
    if (this.isSubmitting()) {
      return;
    }
    if (
      step < 0 ||
      step >= this.steps.length ||
      step > this.currentStep()
    ) {
      return;
    }
    this.currentStep.set(step);
  }
  updateDemographics(): void {
    if (!this.isEditMode() || this.isSubmitting()) {
      return;
    }
    if (!this.validateStep(0)) {
      this.currentStep.set(0);
      return;
    }
    this.isSubmitting.set(true);
    try {
      const existingClient = this.store.getById(
        this.editingId
      );
      if (!existingClient) {
        this.showMessage(
          'error',
          'Not Found',
          'The selected client no longer exists.'
        );
        return;
      }
      const formValue = this.demographicsForm.getRawValue();
      const updatedClient: ClientRecord = {
        ...existingClient,
        ...formValue,
        id: existingClient.id,
        createdBy: existingClient.createdBy,
        createdDate: existingClient.createdDate
      };
      this.store.save(updatedClient);
      this.showMessage(
        'success',
        'Client Updated',
        'Client demographics updated successfully.'
      );
      this.demographicsForm.markAsPristine();
    } catch (error) {
      console.error(
        'Update demographics failed:',
        error
      );
      this.showMessage(
        'error',
        'Update Failed',
        'Unable to update client demographics.'
      );
    } finally {
      this.isSubmitting.set(false);
    }
  }
  async saveClient(): Promise<void> {
    if (this.isSubmitting()) {
      return;
    }
    if (!this.validateStep(0)) {
      this.currentStep.set(0);
      return;
    }
    this.isSubmitting.set(true);
    try {
      const formValue =
        this.demographicsForm.getRawValue();
      const existingClient = this.isEditMode()
        ? this.store.getById(this.editingId)
        : undefined;
      if (this.isEditMode() && !existingClient) {
        this.showMessage(
          'error',
          'Not Found',
          'The selected client no longer exists.'
        );
        return;
      }
      const clientData: ClientRecord = {
        ...(existingClient ?? {}),
        ...formValue,
        id: this.isEditMode() ? this.editingId : 0,
        createdBy: this.isEditMode()
          ? this.originalCreatedBy
          : 'Demo User',
        createdDate: this.isEditMode()
          ? this.originalCreatedDate
          : new Date().toISOString().slice(0, 10),
        contacts: this.contacts(),
        processes: this.processes(),
        subprocesses: this.subprocesses(),
        activities: this.activities(),
        documents: this.documents()
      };
      this.store.save(clientData);
      this.showMessage(
        'success',
        this.isEditMode() ? 'Client Updated' : 'Client Created',
        this.isEditMode()
          ? 'Client updated successfully.'
          : 'Client created successfully.'
      );
      await this.router.navigateByUrl(
        '/app/connect/setting/client-management'
      );
    } catch (error) {
      console.error(
        'Save client failed:',
        error
      );
      this.showMessage(
        'error',
        'Save Failed',
        'Unable to save client details.'
      );
    } finally {
      this.isSubmitting.set(false);
    }
  }
  cancel(): void {
    if (this.isSubmitting()) {
      return;
    }
    void this.router.navigateByUrl(
      '/app/connect/setting/client-management'
    );
  }
  private showMessage(
    severity: 'success' | 'warn' | 'error',
    summary: string,
    detail: string
  ): void {
    this.messages.add({
      severity,
      summary,
      detail,
      life: 3000
    });
  }
}
