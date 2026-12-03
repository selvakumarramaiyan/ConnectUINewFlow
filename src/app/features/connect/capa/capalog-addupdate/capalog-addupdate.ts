import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  DestroyRef,
  inject,
  signal
} from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { SelectModule } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { DatePickerModule } from 'primeng/datepicker';
import { CheckboxModule } from 'primeng/checkbox';
import { ButtonModule } from 'primeng/button';
import { ActivatedRoute, Router } from '@angular/router';

interface DropdownOption {
  label: string;
  value: string;
}

export interface CapaFormData {
  issueType: string;
  errorCategory: string;
  errorSubCategory: string;
  numberOfErrors: number | null;

  client: string;
  process: string;
  subprocess: string;
  activity: string;

  referenceId: string;
  issueDate: string | null;
  hasFinancialImpact: boolean;
  frequencyOfIssue: string;

  issueDescription: string;
  rootCause: string;
  correctiveAction: string;
  preventiveAction: string;
  comments: string;

  reportedBy: string;
  processor: string;
  issueCorrectedDate: string | null;
  numberOfEmployeesAffected: number | null;
  status: 'Open' | 'Closed';
}

@Component({
  selector: 'app-capalog-addupdate',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    SelectModule,
    InputTextModule,
    TextareaModule,
    DatePickerModule,
    CheckboxModule,
    ButtonModule
  ],
  templateUrl: './capalog-addupdate.html',
  styleUrl: './capalog-addupdate.scss'
})

export class CapalogAddupdate implements OnInit, OnChanges {

  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  isViewMode = false;
  capaId: number | null = null;

  @Input() isUpdate = false;
  @Input() isSaving = false;
  @Input() capaData: Partial<CapaFormData> | null = null;
  @Input() reportedByName = '';

  @Output() saveCapa = new EventEmitter<CapaFormData>();
  @Output() cancelCapa = new EventEmitter<void>();

  readonly submitted = signal(false);

  // Dropdown options - replace with API master data when integrated
  readonly issueTypeOptions: DropdownOption[] = [
    { label: 'Internal', value: 'Internal' },
    { label: 'External', value: 'External' }
  ];

  readonly errorCategoryOptions: DropdownOption[] = [
    { label: 'Process Error', value: 'Process Error' }
  ];

  readonly errorSubCategoryOptions: DropdownOption[] = [
    {
      label: 'Multiple Ways of Working',
      value: 'Multiple Ways of Working'
    }
  ];

  readonly clientOptions: DropdownOption[] = [
    { label: 'DEUTZ', value: 'DEUTZ' }
  ];

  readonly processOptions: DropdownOption[] = [
    { label: 'BPO Services', value: 'BPO Services' }
  ];

  readonly subprocessOptions: DropdownOption[] = [
    { label: 'BPO Services', value: 'BPO Services' }
  ];

  readonly activityOptions: DropdownOption[] = [
    {
      label: 'DPC Stock Transfer Order',
      value: 'DPC Stock Transfer Order'
    }
  ];

  readonly frequencyOptions: DropdownOption[] = [
    { label: 'First Occurrence', value: 'First Occurrence' },
    { label: 'Repeated', value: 'Repeated' }
  ];

  readonly processorOptions: DropdownOption[] = [
    { label: 'Adam Delano', value: 'Adam Delano' }
  ];

  readonly statusOptions: DropdownOption[] = [
    { label: 'Open', value: 'Open' },
    { label: 'Closed', value: 'Closed' }
  ];

  readonly capaForm = this.fb.group({
    issueType: ['', Validators.required],
    errorCategory: ['', Validators.required],
    errorSubCategory: ['', Validators.required],
    numberOfErrors: this.fb.control<number | null>(
      null,
      [Validators.required, Validators.min(1)]
    ),

    client: ['', Validators.required],
    process: ['', Validators.required],
    subprocess: ['', Validators.required],
    activity: ['', Validators.required],

    referenceId: [''],
    issueDate: this.fb.control<Date | null>(
      new Date(),
      Validators.required
    ),
    hasFinancialImpact: [false],
    frequencyOfIssue: [''],

    issueDescription: [''],
    rootCause: [''],
    correctiveAction: [''],
    preventiveAction: [''],
    comments: [''],

    reportedBy: ['', Validators.required],
    processor: ['', Validators.required],
    issueCorrectedDate: this.fb.control<Date | null>(null),
    numberOfEmployeesAffected: this.fb.control<number | null>(
      null,
      Validators.min(0)
    ),
    status: ['Open', Validators.required]
  });

  get isClosed(): boolean {
    return this.capaForm.controls.status.value === 'Closed';
  }


  ngOnInit(): void {
    // Existing Status validation
    this.capaForm.controls.status.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(status => {
        this.updateClosureValidation(status === 'Closed');
      });

    this.updateClosureValidation(this.isClosed);

    // Read navigation mode and CAPA ID
    const mode = this.route.snapshot.queryParamMap.get('mode') ?? 'add';
    const id = Number(this.route.snapshot.queryParamMap.get('id'));

    this.isViewMode = mode === 'view';
    this.isUpdate = mode === 'edit';
    this.capaId = Number.isSafeInteger(id) && id > 0 ? id : null;

    // Read selected row passed from CAPA Tracker
    const navigationData = history.state?.capaData as
      Partial<CapaFormData> | undefined;

    if (mode !== 'add' && navigationData) {
      this.patchCapaData(navigationData);
    }

    // View mode: disable all form controls
    if (this.isViewMode) {
      this.capaForm.disable({ emitEvent: false });
    }
  }

  backToCapaLog(): void {
    void this.router.navigate(
      ['/app/connect/capa-tracker'],
      { queryParams: { tab: 1 } }
    );
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['capaData'] && this.capaData) {
      this.patchCapaData(this.capaData);
    } else if (
      changes['reportedByName'] &&
      !this.isUpdate &&
      !this.capaData
    ) {
      this.capaForm.controls.reportedBy.setValue(
        this.reportedByName
      );
    }
  }

  // Require closure details only when Status is Closed
  private updateClosureValidation(closed: boolean): void {
    const fields = [
      this.capaForm.controls.frequencyOfIssue,
      this.capaForm.controls.issueDescription,
      this.capaForm.controls.rootCause,
      this.capaForm.controls.correctiveAction,
      this.capaForm.controls.preventiveAction,
      this.capaForm.controls.issueCorrectedDate
    ];

    for (const control of fields) {
      if (closed) {
        control.addValidators(Validators.required);
      } else {
        control.removeValidators(Validators.required);
      }

      control.updateValueAndValidity({ emitEvent: false });
    }
  }

  // Populate data when editing an existing CAPA
  private patchCapaData(data: Partial<CapaFormData>): void {
    this.capaForm.patchValue({
      ...data,
      issueDate: this.parseDate(data.issueDate),
      issueCorrectedDate: this.parseDate(data.issueCorrectedDate)
    }, { emitEvent: false });

    this.updateClosureValidation(this.isClosed);
    this.submitted.set(false);
    this.capaForm.markAsPristine();
    this.capaForm.markAsUntouched();
  }

  getFieldError(fieldName: string): boolean {
    const control = this.capaForm.get(fieldName);

    return !!control &&
      control.invalid &&
      (control.touched || this.submitted());
  }

  // Format date without UTC timezone shifting
  private formatDate(date: Date | null): string | null {
    if (!date || Number.isNaN(date.getTime())) return null;

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private parseDate(value: string | null | undefined): Date | null {
    if (!value) return null;

    const datePart = value.substring(0, 10);
    const date = new Date(`${datePart}T00:00:00`);

    return Number.isNaN(date.getTime()) ? null : date;
  }

  // Create / Update CAPA
  save(): void {
    if (this.isSaving) return;

    this.submitted.set(true);
    this.capaForm.markAllAsTouched();

    if (this.capaForm.invalid) return;

    const values = this.capaForm.getRawValue();

    const payload: CapaFormData = {
      issueType: values.issueType ?? '',
      errorCategory: values.errorCategory ?? '',
      errorSubCategory: values.errorSubCategory ?? '',
      numberOfErrors: values.numberOfErrors,

      client: values.client ?? '',
      process: values.process ?? '',
      subprocess: values.subprocess ?? '',
      activity: values.activity ?? '',

      referenceId: values.referenceId?.trim() ?? '',
      issueDate: this.formatDate(values.issueDate),
      hasFinancialImpact: values.hasFinancialImpact ?? false,
      frequencyOfIssue: values.frequencyOfIssue ?? '',

      issueDescription: values.issueDescription?.trim() ?? '',
      rootCause: values.rootCause?.trim() ?? '',
      correctiveAction: values.correctiveAction?.trim() ?? '',
      preventiveAction: values.preventiveAction?.trim() ?? '',
      comments: values.comments?.trim() ?? '',

      reportedBy: values.reportedBy ?? '',
      processor: values.processor ?? '',
      issueCorrectedDate: this.formatDate(values.issueCorrectedDate),
      numberOfEmployeesAffected: values.numberOfEmployeesAffected,
      status: values.status === 'Closed' ? 'Closed' : 'Open'
    };

    this.saveCapa.emit(payload);
  }

  // cancel(): void {
  //   this.cancelCapa.emit();
  // }

  cancel(): void {
    this.backToCapaLog();
  }
}
