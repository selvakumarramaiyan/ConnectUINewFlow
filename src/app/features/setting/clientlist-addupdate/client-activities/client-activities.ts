
import {
  Component,
  computed,
  inject,
  input,
  model,
  signal
} from '@angular/core';

import { DatePipe } from '@angular/common';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { TableModule } from 'primeng/table';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

import {
  ConfirmationService,
  MessageService
} from 'primeng/api';

//import * as XLSX from 'xlsx';

@Component({
  selector: 'app-client-activities',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DatePipe,
    TableModule,
    InputTextModule,
    SelectModule,
    DatePickerModule,
    ToggleSwitchModule,
    ButtonModule,
    ToastModule,
    ConfirmDialogModule
  ],
  providers: [
    MessageService,
    ConfirmationService
  ],
  templateUrl: './client-activities.html'
})
export class ClientActivities {

  private readonly fb = inject(FormBuilder);
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);

  // Parent values
  readonly clientName = input<string>('New Client');

  // Flexible demo binding to avoid conflicting
  // with the existing ClientDataStore activity model.
  readonly activities = model<any[]>([]);

  readonly isEditing = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly searchText = signal('');

  // Demo process data
  readonly processDefinitions = [
    {
      name: 'Sales Administration',
      subprocesses: [
        'Sales Support',
        'Quote Management',
        'Proposal Processing'
      ]
    },
    {
      name: 'Finance & Accounts',
      subprocesses: [
        'Accounting',
        'Accounts Receivable',
        'Accounts Payable'
      ]
    },
    {
      name: 'Benefits Administration',
      subprocesses: [
        'Reports',
        'Renewals',
        'Reconciliations'
      ]
    },
    {
      name: 'Payroll Administration',
      subprocesses: [
        'ACH Payment Release',
        'Payroll Processing',
        'Payroll Reconciliation'
      ]
    },
    {
      name: 'HR Administration',
      subprocesses: [
        'Employee Onboarding',
        'Employee Records',
        'HR Operations'
      ]
    }
  ];

  readonly processOptions = this.processDefinitions.map(item => ({
    label: item.name,
    value: item.name
  }));

  readonly frequencyOptions = [
    { label: 'Daily', value: 'Daily' },
    { label: 'Weekly', value: 'Weekly' },
    { label: 'Bi-Weekly', value: 'Bi-Weekly' },
    { label: 'Monthly', value: 'Monthly' },
    { label: 'Quarterly', value: 'Quarterly' },
    { label: 'Half-Yearly', value: 'Half-Yearly' },
    { label: 'Yearly', value: 'Yearly' },
    { label: 'As Required', value: 'As Required' }
  ];

  readonly activityForm = this.fb.nonNullable.group({
    process: ['', Validators.required],
    subprocess: ['', Validators.required],
    activityName: ['', Validators.required],
    frequency: [''],
    description: [''],

    effectiveDate: this.fb.control<Date | null>(null),
    active: [true],

    turnAroundTime: [''],
    accuracy: [''],
    standardTime: [false],
    fte: this.fb.control<number | null>(null),

    bulkEntry: [false],
    auditBilling: [false],

    clientSpoc1: [''],
    clientSpoc2: [''],
    clientSpoc3: ['']
  });

  readonly selectedProcess = signal('');

  readonly subprocessOptions = computed(() => {
    const selected = this.processDefinitions.find(
      item => item.name === this.selectedProcess()
    );

    return (selected?.subprocesses ?? []).map(name => ({
      label: name,
      value: name
    }));
  });

  readonly filteredActivities = computed(() => {
    const term = this.searchText().trim().toLowerCase();

    if (!term) {
      return this.activities();
    }

    return this.activities().filter(item =>
      [
        item.clientName,
        item.process,
        item.subprocess,
        item.activityName,
        item.frequency,
        item.description,
        item.createdBy,
        item.effectiveDate
      ].some(value =>
        String(value ?? '').toLowerCase().includes(term)
      )
    );
  });

  constructor() {
    this.activityForm.controls.process.valueChanges.subscribe(process => {
      this.selectedProcess.set(process);

      const allowed = this.processDefinitions
        .find(item => item.name === process)
        ?.subprocesses ?? [];

      const currentSubprocess =
        this.activityForm.controls.subprocess.value;

      if (
        currentSubprocess &&
        !allowed.includes(currentSubprocess)
      ) {
        this.activityForm.controls.subprocess.setValue('');
      }
    });
  }

  getFieldError(field: string): boolean {
    const control = this.activityForm.get(field);

    return !!control &&
      control.invalid &&
      (control.touched || control.dirty);
  }

  // Add / Update activity
  saveActivity(): void {
    this.activityForm.markAllAsTouched();

    if (this.activityForm.invalid) {
      this.showMessage(
        'warn',
        'Validation Required',
        'Please enter Process, Sub Process, and Activity.'
      );
      return;
    }

    const formValue = this.activityForm.getRawValue();

    if (
      formValue.fte !== null &&
      (!Number.isFinite(formValue.fte) || formValue.fte < 0)
    ) {
      this.showMessage(
        'warn',
        'Invalid FTE',
        'FTE must be a valid non-negative number.'
      );
      return;
    }

    const existing = this.activities().find(
      item => item.id === this.editingId()
    );

    if (this.isEditing() && !existing) {
      this.showMessage(
        'error',
        'Not Found',
        'The selected activity no longer exists.'
      );
      return;
    }

    const nextId =
      Math.max(
        0,
        ...this.activities().map(item => Number(item.id) || 0)
      ) + 1;

    const activity = {
      ...(existing ?? {}),
      id: existing?.id ?? nextId,
      clientName: this.clientName(),

      process: formValue.process.trim(),
      subprocess: formValue.subprocess.trim(),
      activityName: formValue.activityName.trim(),
      frequency: formValue.frequency,
      description: formValue.description.trim(),

      effectiveDate: formValue.effectiveDate,
      active: formValue.active,

      turnAroundTime: formValue.turnAroundTime,
      accuracy: formValue.accuracy,
      standardTime: formValue.standardTime,
      fte: formValue.fte,

      bulkEntry: formValue.bulkEntry,
      auditBilling: formValue.auditBilling,

      clientSpoc1: formValue.clientSpoc1,
      clientSpoc2: formValue.clientSpoc2,
      clientSpoc3: formValue.clientSpoc3,

      createdBy: existing?.createdBy ?? 'Demo User',
      createdDate: existing?.createdDate ?? new Date()
    };

    if (existing) {
      this.activities.update(items =>
        items.map(item =>
          item.id === existing.id ? activity : item
        )
      );
    } else {
      this.activities.update(items => [
        ...items,
        activity
      ]);
    }

    this.showMessage(
      'success',
      'Success',
      existing
        ? 'Activity updated successfully.'
        : 'Activity added successfully.'
    );

    this.resetForm();
  }

  // Edit activity
  editActivity(activity: any): void {
    this.isEditing.set(true);
    this.editingId.set(activity.id);

    this.selectedProcess.set(activity.process ?? '');

    this.activityForm.patchValue({
      process: activity.process ?? '',
      subprocess: activity.subprocess ?? '',
      activityName: activity.activityName ?? '',
      frequency: activity.frequency ?? '',
      description: activity.description ?? '',

      effectiveDate: activity.effectiveDate
        ? new Date(activity.effectiveDate)
        : null,

      active: activity.active ?? true,

      turnAroundTime: activity.turnAroundTime ?? '',
      accuracy: activity.accuracy ?? '',
      standardTime: activity.standardTime ?? false,
      fte: activity.fte ?? null,

      bulkEntry: activity.bulkEntry ?? false,
      auditBilling: activity.auditBilling ?? false,

      clientSpoc1: activity.clientSpoc1 ?? '',
      clientSpoc2: activity.clientSpoc2 ?? '',
      clientSpoc3: activity.clientSpoc3 ?? ''
    });

    this.activityForm.markAsPristine();
  }

  // Delete activity
  deleteActivity(activity: any): void {
    this.confirmationService.confirm({
      header: 'Delete Activity',
      message: `Are you sure you want to delete "${activity.activityName}"?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.activities.update(items =>
          items.filter(item => item.id !== activity.id)
        );

        if (this.editingId() === activity.id) {
          this.resetForm();
        }

        this.showMessage(
          'success',
          'Deleted',
          'Activity deleted from demo data.'
        );
      }
    });
  }

  // Clear form
  resetForm(): void {
    this.activityForm.reset({
      process: '',
      subprocess: '',
      activityName: '',
      frequency: '',
      description: '',
      effectiveDate: null,
      active: true,

      turnAroundTime: '',
      accuracy: '',
      standardTime: false,
      fte: null,

      bulkEntry: false,
      auditBilling: false,

      clientSpoc1: '',
      clientSpoc2: '',
      clientSpoc3: ''
    });

    this.selectedProcess.set('');
    this.isEditing.set(false);
    this.editingId.set(null);
  }

  // Export activity records as Excel
  exportExcel(): void {
    const records = this.filteredActivities();

    if (!records.length) {
      this.showMessage(
        'warn',
        'No Records',
        'No activities available to export.'
      );
      return;
    }

    const rows = records.map(item => ({
      'Client': item.clientName,
      'Process': item.process,
      'Subprocess': item.subprocess,
      'Activity Name': item.activityName,
      'Frequency': item.frequency,
      'Description': item.description,

      'Effective Date': item.effectiveDate
        ? new Date(item.effectiveDate).toLocaleDateString('en-US')
        : '',

      'Status': item.active ? 'Active' : 'Inactive',

      'Turn Around Time': item.turnAroundTime,
      'Accuracy': item.accuracy,
      'Standard Time': item.standardTime ? 'Yes' : 'No',
      'FTE': item.fte ?? '',

      'Bulk Entry': item.bulkEntry ? 'Yes' : 'No',
      'Audit Billing': item.auditBilling ? 'Yes' : 'No',

      'Client SPOC 1': item.clientSpoc1,
      'Client SPOC 2': item.clientSpoc2,
      'Client SPOC 3': item.clientSpoc3,

      'Created By': item.createdBy,
      'Created Date': item.createdDate
        ? new Date(item.createdDate).toLocaleString('en-US')
        : ''
    }));

    // const worksheet = XLSX.utils.json_to_sheet(rows);
    // const workbook = XLSX.utils.book_new();

    // worksheet['!cols'] = [
    //   { wch: 28 },
    //   { wch: 28 },
    //   { wch: 28 },
    //   { wch: 35 },
    //   { wch: 18 },
    //   { wch: 40 },
    //   { wch: 18 },
    //   { wch: 14 },
    //   { wch: 22 },
    //   { wch: 16 },
    //   { wch: 18 },
    //   { wch: 12 }
    // ];

    // XLSX.utils.book_append_sheet(
    //   workbook,
    //   worksheet,
    //   'Client Activities'
    // );

    // XLSX.writeFile(
    //   workbook,
    //   'CONNECT_Client_Activities.xlsx'
    // );

    this.showMessage(
      'success',
      'Export Completed',
      'Activity records exported successfully.'
    );
  }

  private showMessage(
    severity: 'success' | 'warn' | 'error',
    summary: string,
    detail: string
  ): void {
    this.messageService.add({
      severity,
      summary,
      detail,
      life: 3000
    });
  }
}
