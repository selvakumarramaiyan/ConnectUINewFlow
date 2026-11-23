
import { Component, DestroyRef, Input, OnChanges, OnInit, SimpleChanges, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom, forkJoin } from 'rxjs';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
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
  industry: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  phoneNo: string | null;
  logos: string | null;
  startDate: string | null;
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
    SelectModule,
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
    clientName: ['', Validators.required],
    industry: [''],
    address: ['', Validators.required],
    city: ['', Validators.required],
    state: ['', Validators.required],
    zip: ['', Validators.required],
    phone: [''],
    clientType: ['', Validators.required],
    effectiveDate: ['', Validators.required],
    active: [true]
  });

  ngOnInit(): void {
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
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          if (response.success && Array.isArray(response.data)) {
            this.setClientTypes(response.data);
          } else {
            this.showMessage('error', 'Load Failed', response.message || 'Unable to load client types.');
          }
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.showMessage('error', 'Load Failed', error.error?.message || 'Unable to load client types.');
          this.isLoading.set(false);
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
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ client, types }) => {
          if (types.success && Array.isArray(types.data)) {
            this.setClientTypes(types.data);
          } else {
            this.showMessage('warn', 'Client Types', types.message || 'Unable to load client types.');
          }

          if (!client.success || !client.data) {
            this.showMessage('error', 'Load Failed', client.message || 'Unable to load client details.');
            this.isLoading.set(false);
            return;
          }

          const data = client.data;

          this.demographicsForm.patchValue({
            clientName: data.clientName ?? '',
            industry: data.industry ?? '',
            address: data.address ?? '',
            city: data.city ?? '',
            state: data.state ?? '',
            zip: data.zip ?? '',
            phone: data.phoneNo ?? '',
            clientType: data.typeOfClient ?? '',
            effectiveDate: data.startDate?.slice(0, 10) ?? '',
            active: data.active === true || data.active === 1
          }, { emitEvent: false });

          this.ensureSelectedClientType();
          this.demographicsForm.markAsPristine();
          this.applyReadOnly();
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.showMessage('error', 'Load Failed', error.error?.message || 'Unable to load client details.');
          this.isLoading.set(false);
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
      this.showMessage(
        'warn',
        'Update Pending',
        'Client update API is not configured.'
      );
      return false;
    }

    const values = this.demographicsForm.getRawValue();

    const payload = {
      clientId: 0,
      clientName: values.clientName.trim(),
      industry: values.industry.trim() || null,
      address: values.address.trim(),
      city: values.city.trim(),
      state: values.state.trim(),
      zip: values.zip.trim(),
      phoneNo: values.phone.trim() || null,
      logos: null,
      startDate: values.effectiveDate || null,
      typeOfClient: values.clientType
    };

    this.isSaving.set(true);

    try {
      const response = await firstValueFrom(
        this.http.post<ApiResponse<unknown>>(this.clientsEndpoint, payload)
          .pipe(takeUntilDestroyed(this.destroyRef))
      );

      if (!response.success) {
        this.showMessage(
          'error',
          'Save Failed',
          response.message || 'Unable to create client.'
        );
        return false;
      }

      this.demographicsForm.markAsPristine();

      this.showMessage(
        'success',
        'Client Created',
        response.message || 'Client created successfully.'
      );

      return true;
    } catch (error) {
      const httpError = error as HttpErrorResponse;

      this.showMessage(
        'error',
        'Save Failed',
        httpError.error?.message || 'Unable to create client.'
      );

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
