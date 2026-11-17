import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import {
  ClientActivity, ClientContact, ClientDataStore, ClientDocument,
  ClientProcess, ClientRecord, ClientSubprocess
} from '../client-data.store';
import { ClientDemographics } from './client-demographics/client-demographics';
import { ClientContacts } from './client-contacts/client-contacts';
import { ClientProcesses } from './client-processes/client-processes';
import { ClientActivities } from './client-activities/client-activities';
import { ClientDocuments } from './client-documents/client-documents';

@Component({
  selector: 'app-clientlist-addupdate',
  standalone: true,
  imports: [
    ReactiveFormsModule, ToastModule, ClientDemographics, ClientContacts,
    ClientProcesses, ClientActivities, ClientDocuments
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
  private editingId = 0;
  private originalCreatedBy = '';
  private originalCreatedDate = '';

  readonly steps = [
    { label: 'Client Demographics', icon: 'pi pi-building' },
    { label: 'Client Contact', icon: 'pi pi-address-book' },
    { label: 'Processes', icon: 'pi pi-sitemap' },
    { label: 'Activities', icon: 'pi pi-calendar' },
    { label: 'Documents', icon: 'pi pi-file' }
  ];

  readonly demographicsForm = this.fb.nonNullable.group({
    clientName: ['', Validators.required],
    address: [''], city: [''], state: [''], zip: [''], phone: [''],
    clientType: [''], effectiveDate: [''], active: [true]
  });

  readonly contacts = signal<ClientContact[]>([]);
  readonly processes = signal<ClientProcess[]>([]);
  readonly subprocesses = signal<ClientSubprocess[]>([]);
  readonly activities = signal<ClientActivity[]>([]);
  readonly documents = signal<ClientDocument[]>([]);

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) return;
    const id = Number(idParam);
    const client = this.store.getById(id);
    if (!client) {
      this.messages.add({ severity: 'error', summary: 'Not Found', detail: 'Client not found.' });
      return;
    }
    this.isEditMode.set(true);
    this.editingId = id;
    this.originalCreatedBy = client.createdBy;
    this.originalCreatedDate = client.createdDate;
    this.demographicsForm.patchValue({
      clientName: client.clientName, address: client.address, city: client.city,
      state: client.state, zip: client.zip, phone: client.phone,
      clientType: client.clientType, effectiveDate: client.effectiveDate, active: client.active
    });
    this.contacts.set(client.contacts);
    this.processes.set(client.processes);
    this.subprocesses.set(client.subprocesses);
    this.activities.set(client.activities);
    this.documents.set(client.documents);
  }

  private validateStep(step: number): boolean {
    if (step !== 0) return true; // Demo: only Client Name is required
    this.demographicsForm.markAllAsTouched();
    if (this.demographicsForm.valid) return true;
    this.messages.add({
      severity: 'warn', summary: 'Validation Required', detail: 'Enter Client Name.'
    });
    return false;
  }

  nextStep(): void {
    if (!this.validateStep(this.currentStep())) return;
    this.currentStep.update(step => Math.min(step + 1, this.steps.length - 1));
  }

  previousStep(): void {
    this.currentStep.update(step => Math.max(0, step - 1));
  }

  goToStep(step: number): void {
    if (step >= 0 && step <= this.currentStep()) this.currentStep.set(step);
  }

  async saveClient(): Promise<void> {
    if (this.isSubmitting()) return;
    if (!this.validateStep(0)) {
      this.currentStep.set(0);
      return;
    }
    this.isSubmitting.set(true);
    try {
      const form = this.demographicsForm.getRawValue();
      const data: ClientRecord = {
        ...form, id: this.editingId,
        createdBy: this.isEditMode() ? this.originalCreatedBy : 'Demo User',
        createdDate: this.isEditMode() ? this.originalCreatedDate : new Date().toISOString().slice(0, 10),
        contacts: this.contacts(), processes: this.processes(),
        subprocesses: this.subprocesses(), activities: this.activities(), documents: this.documents()
      };
      this.store.save(data);
      this.messages.add({
        severity: 'success', summary: 'Saved',
        detail: this.isEditMode() ? 'Client updated in demo data.' : 'Client added to demo data.'
      });
      await this.router.navigateByUrl('/app/connect/setting/client-management');
    } catch (error) {
      console.error('Save client failed', error);
      this.messages.add({ severity: 'error', summary: 'Error', detail: 'Unable to save client.' });
    } finally {
      this.isSubmitting.set(false);
    }
  }

  cancel(): void {
    void this.router.navigateByUrl('/app/connect/setting/client-management');
  }
}
