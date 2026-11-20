
import {
  Component,
  inject,
  OnInit,
  signal
} from '@angular/core';

import {
  ActivatedRoute,
  Router
} from '@angular/router';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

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

  // ==========================================
  // WIZARD STATE
  // ==========================================

  readonly currentStep = signal(0);
  readonly isEditMode = signal(false);
  readonly isSubmitting = signal(false);

  editingId = 0;

  private originalCreatedBy = '';
  private originalCreatedDate = '';

  // ==========================================
  // WIZARD STEPS
  // ==========================================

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

  // ==========================================
  // CLIENT DEMOGRAPHICS FORM
  // ==========================================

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

  // ==========================================
  // CHILD COMPONENT DATA
  // ==========================================

  readonly contacts = signal<ClientContact[]>([]);

  readonly processes = signal<ClientProcess[]>([]);

  readonly subprocesses = signal<ClientSubprocess[]>([]);

  readonly activities = signal<ClientActivity[]>([]);

  readonly documents = signal<ClientDocument[]>([]);

  // Store workforce assignments from child component
  readonly workforceAssignments = signal<WorkforceAssignment[]>([]);
  // ==========================================
  // INITIALIZATION
  // ==========================================

  ngOnInit(): void {

    const idParam = this.route.snapshot.paramMap.get('id');

    // Create mode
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

    // Edit mode
    this.isEditMode.set(true);
    this.editingId = id;

    // Preserve original creation details
    this.originalCreatedBy = client.createdBy;
    this.originalCreatedDate = client.createdDate;

    // Load demographics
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

    // Load child records
    this.contacts.set([...(client.contacts ?? [])]);

    this.processes.set([...(client.processes ?? [])]);

    this.subprocesses.set([...(client.subprocesses ?? [])]);

    this.activities.set([...(client.activities ?? [])]);

    this.documents.set([...(client.documents ?? [])]);
  }

  // ==========================================
  // VALIDATION
  // ==========================================

  private validateStep(step: number): boolean {

    // Currently only demographics has required validation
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

  // ==========================================
  // WIZARD NAVIGATION
  // ==========================================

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

  // ==========================================
  // STEP 1 - UPDATE CLIENT DEMOGRAPHICS
  // ==========================================

  updateDemographics(): void {

    // Available only in edit mode
    if (!this.isEditMode() || this.isSubmitting()) {
      return;
    }

    if (!this.validateStep(0)) {
      this.currentStep.set(0);
      return;
    }

    this.isSubmitting.set(true);

    try {

      // Get existing client to preserve child data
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

      // Update demographics only
      const updatedClient: ClientRecord = {
        ...existingClient,

        // Demographics fields
        ...formValue,

        // Preserve client ID and creation details
        id: existingClient.id,
        createdBy: existingClient.createdBy,
        createdDate: existingClient.createdDate
      };

      // Save in existing demo data store
      this.store.save(updatedClient);

      this.showMessage(
        'success',
        'Client Updated',
        'Client demographics updated successfully.'
      );

      // Remain on Client Demographics step
      // No navigation occurs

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

  // ==========================================
  // FINAL SAVE - CREATE / UPDATE CLIENT
  // ==========================================

  async saveClient(): Promise<void> {

    if (this.isSubmitting()) {
      return;
    }

    // Always validate demographics before saving
    if (!this.validateStep(0)) {
      this.currentStep.set(0);
      return;
    }

    this.isSubmitting.set(true);

    try {

      const formValue =
        this.demographicsForm.getRawValue();

      // In edit mode, verify client still exists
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

        // Preserve any existing record fields
        ...(existingClient ?? {}),

        // Demographics
        ...formValue,

        // Existing ID for update; store handles new ID
        id: this.isEditMode() ? this.editingId : 0,

        // Creation audit fields
        createdBy: this.isEditMode()
          ? this.originalCreatedBy
          : 'Demo User',

        createdDate: this.isEditMode()
          ? this.originalCreatedDate
          : new Date().toISOString().slice(0, 10),

        // Child records
        contacts: this.contacts(),

        processes: this.processes(),

        subprocesses: this.subprocesses(),

        activities: this.activities(),

        documents: this.documents()
      };

      // Save client and all child records
      this.store.save(clientData);

      this.showMessage(
        'success',
        this.isEditMode() ? 'Client Updated' : 'Client Created',
        this.isEditMode()
          ? 'Client updated successfully.'
          : 'Client created successfully.'
      );

      // Navigate back to Client Management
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

  // ==========================================
  // CANCEL / BACK
  // ==========================================

  cancel(): void {

    if (this.isSubmitting()) {
      return;
    }

    void this.router.navigateByUrl(
      '/app/connect/setting/client-management'
    );
  }

  // ==========================================
  // TOAST NOTIFICATION
  // ==========================================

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
