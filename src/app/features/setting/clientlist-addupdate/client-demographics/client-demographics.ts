
import { Component, DestroyRef, Input, OnChanges, OnInit, SimpleChanges, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, firstValueFrom, forkJoin } from 'rxjs';
import { InputTextModule } from 'primeng/inputtext';
import { InputMaskModule } from 'primeng/inputmask';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { MessageService } from 'primeng/api';
import { environment } from '../../../../../environments/environment';

interface ClientTypeMaster {
  miscellaneousId: number;
  masterCode: string;
  masterName: string;
  isActive: boolean;
}

interface ClientTypeOption {
  label: string;
  value: string;
}

interface ClientDetails {
  clientId: number;
  clientName: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  phoneNo: string | null;
  startDate: string | null;
  endDate: string | null;
  typeOfClient: string | null;
  active: number | boolean;
}

interface ApiResponse<T> {
  data: T;
  success: boolean;
  message: string;
  statusCode: number;
  errors: string[];
}

@Component({
  selector: 'app-client-demographics',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    InputTextModule,
    InputMaskModule,
    SelectModule,
    DatePickerModule,
    ToggleSwitchModule
  ],
  templateUrl: './client-demographics.html'
})
export class ClientDemographics implements OnInit, OnChanges {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly messages = inject(MessageService);

  @Input() clientId = 0;
  @Input() readOnly = false;

  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly clientTypeOptions = signal<ClientTypeOption[]>([]);

  private readonly baseUrl = environment.apiBaseUrl.replace(/\/+$/, '');
  private readonly clientsEndpoint = `${this.baseUrl}/api/Clients`;
  private readonly miscellaneousEndpoint = `${this.baseUrl}/api/miscellaneous`;

  readonly demographicsForm = this.fb.nonNullable.group({
    clientName: ['', [Validators.required, Validators.pattern(/\S/)]],
    address: ['', [Validators.required, Validators.pattern(/\S/)]],
    city: ['', [Validators.required, Validators.pattern(/\S/)]],
    state: ['', [Validators.required, Validators.pattern(/\S/)]],
    zip: ['', [Validators.required, Validators.pattern(/^\d{5}(-\d{4})?$/)]],
    phone: ['', [Validators.pattern(/^\d{10}$/)]],
    clientType: ['', Validators.required],
    effectiveDate: this.fb.control<Date | null>(null, Validators.required),
    active: [true],
    terminationDate: this.fb.control<Date | null>(null)
  });

  ngOnInit(): void {
    this.demographicsForm.controls.active.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(active => this.updateTerminationValidation(active));

    this.updateTerminationValidation(this.demographicsForm.controls.active.value);
    this.applyReadOnly();

    if (this.clientId > 0) {
      this.loadClient();
    } else {
      this.loadClientTypes();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['readOnly']) {
      this.applyReadOnly();
    }
  }

  private applyReadOnly(): void {
    if (this.readOnly) {
      this.demographicsForm.disable({ emitEvent: false });
    } else {
      this.demographicsForm.enable({ emitEvent: false });
    }
  }

  private updateTerminationValidation(active: boolean): void {
    const control = this.demographicsForm.controls.terminationDate;

    if (active) {
      control.clearValidators();
      control.setValue(null, { emitEvent: false });
      control.markAsUntouched();
    } else {
      control.setValidators(Validators.required);
    }

    control.updateValueAndValidity({ emitEvent: false });
  }

  private getClientTypeParams(): HttpParams {
    return new HttpParams()
      .set('masterType', 'Type_of_Client')
      .set('includeInactive', 'false');
  }

  private loadClientTypes(): void {
    this.isLoading.set(true);

    this.http.get<ApiResponse<ClientTypeMaster[]>>(
      this.miscellaneousEndpoint,
      { params: this.getClientTypeParams() }
    )
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false))
      )
      .subscribe({
        next: response => {
          if (response.success && Array.isArray(response.data)) {
            this.setClientTypes(response.data);
          } else {
            this.showMessage('error', 'Load Failed', response.message || 'Unable to load client types.');
          }
        },
        error: (error: HttpErrorResponse) => {
          this.showMessage('error', 'Load Failed', error.error?.message || 'Unable to load client types.');
        }
      });
  }

  private setClientTypes(data: ClientTypeMaster[]): void {
    const options = data
      .filter(item => item.isActive && !!item.masterName?.trim())
      .map(item => ({
        label: item.masterName.trim(),
        value: item.masterName.trim()
      }));

    this.clientTypeOptions.set(options);
    this.ensureSelectedClientType();
  }

  private ensureSelectedClientType(): void {
    const selected = this.demographicsForm.controls.clientType.value;

    if (!selected || this.clientTypeOptions().some(option => option.value === selected)) return;

    this.clientTypeOptions.update(options => [
      ...options,
      { label: selected, value: selected }
    ]);
  }

  private parseDate(value: string | null | undefined): Date | null {
    if (!value) return null;

    const datePart = value.slice(0, 10);
    const [year, month, day] = datePart.split('-').map(Number);
    if (!year || !month || !day) return null;

    const date = new Date(year, month - 1, day);

    return date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
      ? date
      : null;
  }

  private formatDate(value: Date | null): string | null {
    if (!value) return null;

    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  loadClient(): void {
    if (this.clientId <= 0) return;

    this.isLoading.set(true);

    forkJoin({
      client: this.http.get<ApiResponse<ClientDetails>>(
        `${this.clientsEndpoint}/${this.clientId}`
      ),
      types: this.http.get<ApiResponse<ClientTypeMaster[]>>(
        this.miscellaneousEndpoint,
        { params: this.getClientTypeParams() }
      )
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false))
      )
      .subscribe({
        next: ({ client, types }) => {
          if (types.success && Array.isArray(types.data)) {
            this.setClientTypes(types.data);
          } else {
            this.showMessage('warn', 'Client Types', types.message || 'Unable to load client types.');
          }

          if (!client.success || !client.data) {
            this.showMessage('error', 'Load Failed', client.message || 'Unable to load client details.');
            return;
          }

          const data = client.data;
          const active = data.active === true || data.active === 1;

          this.demographicsForm.patchValue({
            clientName: data.clientName ?? '',
            address: data.address ?? '',
            city: data.city ?? '',
            state: data.state ?? '',
            zip: data.zip ?? '',
            phone: data.phoneNo ?? '',
            clientType: data.typeOfClient ?? '',
            effectiveDate: this.parseDate(data.startDate),
            active,
            terminationDate: active ? null : this.parseDate(data.endDate)
          }, { emitEvent: false });

          this.updateTerminationValidation(active);
          this.ensureSelectedClientType();
          this.demographicsForm.markAsPristine();
          this.applyReadOnly();
        },
        error: (error: HttpErrorResponse) => {
          this.showMessage('error', 'Load Failed', error.error?.message || 'Unable to load client details.');
        }
      });
  }

  async saveClient(): Promise<boolean> {
    if (this.readOnly || this.isSaving() || this.isLoading()) return false;

    this.demographicsForm.markAllAsTouched();

    if (this.demographicsForm.invalid) {
      this.showMessage(
        'warn',
        'Validation Required',
        'Please complete all required client demographics fields.'
      );
      return false;
    }

    if (this.clientId > 0) {
      this.showMessage('warn', 'Update Pending', 'Client update API is not configured.');
      return false;
    }

    const values = this.demographicsForm.getRawValue();

    const payload = {
      clientId: 0,
      clientName: values.clientName.trim(),
      industry: null,
      address: values.address.trim(),
      city: values.city.trim(),
      state: values.state.trim(),
      zip: values.zip.trim(),
      phoneNo: values.phone.trim() || null,
      logos: null,
      startDate: this.formatDate(values.effectiveDate),
      typeOfClient: values.clientType
    };

    this.isSaving.set(true);

    try {
      const response = await firstValueFrom(
        this.http.post<ApiResponse<unknown>>(this.clientsEndpoint, payload)
          .pipe(takeUntilDestroyed(this.destroyRef))
      );

      if (!response.success) {
        this.showMessage('error', 'Save Failed', response.message || 'Unable to create client.');
        return false;
      }

      this.demographicsForm.markAsPristine();
      this.showMessage('success', 'Client Created', response.message || 'Client created successfully.');
      return true;
    } catch (error) {
      const httpError = error as HttpErrorResponse;
      this.showMessage('error', 'Save Failed', httpError.error?.message || 'Unable to create client.');
      return false;
    } finally {
      this.isSaving.set(false);
    }
  }

  getFieldError(field: string): boolean {
    const control = this.demographicsForm.get(field);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  private showMessage(
    severity: 'success' | 'warn' | 'error',
    summary: string,
    detail: string
  ): void {
    this.messages.add({ severity, summary, detail, life: 3000 });
  }
}
