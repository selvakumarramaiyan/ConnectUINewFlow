import { Component, DestroyRef, ViewChild, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ApiResponse } from '../../../../core/auth/models/api-response.model';
import { SopOption, SowProcess, SowRecord, SowRow, SowSaveResult } from '../../../../core/interface/client/client-document.models';
import { GlobalTable, GridActionEvent } from '../../../../shared/components/global-table/global-table';

@Component({
  selector: 'app-document-sow',
  standalone: true,
  imports: [GlobalTable, FormsModule, InputTextModule, ButtonModule, SelectModule],
  templateUrl: './document-sow.html',
  styleUrl: './document-sow.scss'
})
export class DocumentSow {
  private readonly messageService = inject(MessageService);

  private readonly confirmationService = inject(ConfirmationService);

  private readonly sopHttp = inject(HttpClient);

  private readonly sopDestroyRef = inject(DestroyRef);

  readonly clientId = input<number>(0);

  readonly clientName = input<string>('');

  readonly readOnly = input<boolean>(false);

  private httpError(error: HttpErrorResponse, fallback: string): string {
    return typeof error.error?.message === 'string' ? error.error.message : fallback;
  }

  private showMessage(
    severity: 'success' | 'warn' | 'error',
    summary: string,
    detail: string,
  ): void {
    this.messageService.add({
      severity,
      summary,
      detail,
      life: 1000,
    });
  }

  private get sowEndpoint(): string {
    return `${environment.apiBaseUrl}/api/clients/${this.clientId()}/sows`;
  }

  @ViewChild('sowGrid')
  sowGrid?: GlobalTable<SowRecord>;

  readonly sowGridEndpoint = computed(() => `${this.sowEndpoint}/grid`);

  readonly sowGridParams = {
    includeInactive: false,
  };

  onSowAction(event: GridActionEvent<Record<string, any>>): void {
    const record = event.row as SowRecord;

    if (
      !Number.isSafeInteger(record.sowId) ||
      record.sowId <= 0 ||
      record.clientId !== this.clientId()
    ) {
      this.showMessage('error', 'Invalid SOW', 'Unable to identify the SOW document.');
      return;
    }

    const row = this.mapSowRow(record);

    switch (event.method) {
      case 'editSOW':
        this.editSOW(row);
        break;

      case 'viewSOW':
        this.viewSOW(row);
        break;

      case 'deleteSOW':
        this.deleteSOW(row);
        break;

      default:
        this.showMessage(
          'warn',
          'Action Not Configured',
          `No handler configured for ${event.method}.`,
        );
        break;
    }
  }

  private sowListVersion = 0;

  readonly processOptions = signal<SopOption[]>([]);

  readonly selectedProcess = signal<number | null>(null);

  readonly editingSowId = signal<number | null>(null);

  readonly isSavingSow = signal(false);

  readonly isDeletingSow = signal(false);

  readonly billFTE = signal(false);

  readonly billHourly = signal(false);

  readonly billFlatFee = signal(false);

  readonly fteValue = signal<number | null>(null);

  readonly hourlyRate = signal<number | null>(null);

  readonly flatFee = signal<number | null>(null);

  readonly sowFiles = signal<File[]>([]);

  private reloadSowForClient(clientId: number): void {
    const version = ++this.sowListVersion;
    this.processOptions.set([]);
    this.cancelSowEdit();
    if (!Number.isSafeInteger(clientId) || clientId <= 0) return;
    this.loadSowProcesses(clientId, version);
  }

  private loadSowProcesses(clientId: number, version: number): void {
    this.sopHttp
      .get<ApiResponse<SowProcess[]>>(
        `${environment.apiBaseUrl}/api/Clients/${clientId}/processes`,
        { params: { includeInactive: 'false' } },
      )
      .pipe(takeUntilDestroyed(this.sopDestroyRef))
      .subscribe({
        next: (response) => {
          if (version !== this.sowListVersion) return;
          if (!response.success || !Array.isArray(response.data)) {
            this.showMessage(
              'error',
              'Process Load Failed',
              response.message || 'Unable to load client processes.',
            );
            return;
          }
          this.processOptions.set(
            response.data
              .filter((item) => item.active === 1)
              .map((item) => ({
                label: item.process,
                value: item.compiledId,
              })),
          );
        },
        error: (error: HttpErrorResponse) => {
          if (version === this.sowListVersion)
            this.showMessage(
              'error',
              'Process Load Failed',
              this.httpError(error, 'Unable to load processes.'),
            );
        },
      });
  }

  private mapSowRow(record: SowRecord): SowRow {
    const processId = record.processId ?? record.processIdCompiled ?? 0;
    const processName =
      record.processName ??
      record.process ??
      this.processOptions().find((item) => item.value === processId)?.label ??
      '-';
    return {
      id: record.sowId,
      clientId: record.clientId,
      clientName: this.clientName(),
      processId,
      processName,
      fileName: record.fileName ?? record.sowName ?? `SOW_${record.sowId}.pdf`,
      fte: record.fte == null ? null : String(record.fte),
      hourlyRate: record.hrly == null ? null : String(record.hrly),
      flatFee: record.flatFee == null ? null : String(record.flatFee),
      createdByName: record.createdByName ?? null,
      createdDate: record.createdDate ?? '',
    };
  }

  addSOW(): void {
    if (this.isSavingSow() || this.isDeletingSow() || this.clientId() <= 0) return;
    const processId = this.selectedProcess();
    const isUpdate = this.editingSowId() !== null;
    if (!processId || !this.processOptions().some((item) => item.value === processId)) {
      this.showMessage('warn', 'Process Required', 'Please select a client process.');
      return;
    }
    if (!this.billFTE() && !this.billHourly() && !this.billFlatFee()) {
      this.showMessage('warn', 'Bill Type Required', 'Please select at least one bill type.');
      return;
    }
    if (this.billFTE() && !this.isValidAmount(this.fteValue(), true)) {
      this.showMessage('warn', 'Invalid FTE', 'Enter an FTE value greater than zero.');
      return;
    }
    if (this.billHourly() && !this.isValidAmount(this.hourlyRate())) {
      this.showMessage('warn', 'Invalid Hourly Rate', 'Enter a valid hourly rate.');
      return;
    }
    if (this.billFlatFee() && !this.isValidAmount(this.flatFee())) {
      this.showMessage('warn', 'Invalid Flat Fee', 'Enter a valid flat fee.');
      return;
    }
    const files = this.sowFiles();
    if (!isUpdate && !files.length) {
      this.showMessage('warn', 'SOW Required', 'Please select a SOW PDF.');
      return;
    }
    const formData = new FormData();
    formData.append('clientId', String(this.clientId()));
    formData.append('processId', String(processId));
    formData.append('fte', this.billFTE() ? String(this.fteValue()) : '');
    formData.append('hrly', this.billHourly() ? String(this.hourlyRate()) : '');
    formData.append('flatFee', this.billFlatFee() ? String(this.flatFee()) : '');
    if (isUpdate) {
      if (files[0]) formData.append('file', files[0], files[0].name);
    } else {
      files.forEach((file) => formData.append('files', file, file.name));
    }
    const sowId = this.editingSowId();
    const endpoint = isUpdate ? `${this.sowEndpoint}/${sowId}` : this.sowEndpoint;
    const request = isUpdate
      ? this.sopHttp.put<ApiResponse<SowSaveResult>>(endpoint, formData)
      : this.sopHttp.post<ApiResponse<SowSaveResult>>(endpoint, formData);
    const clientId = this.clientId();
    const version = this.sowListVersion;
    this.isSavingSow.set(true);
    request
      .pipe(
        takeUntilDestroyed(this.sopDestroyRef),
        finalize(() => this.isSavingSow.set(false)),
      )
      .subscribe({
        next: (response) => {
          if (version !== this.sowListVersion || clientId !== this.clientId()) return;
          if (!response?.success) {
            this.showMessage('error', 'Save Failed', response?.message || 'Unable to save SOW.');
            return;
          }
          this.showMessage(
            'success',
            isUpdate ? 'SOW Updated' : 'SOW Added',
            response.message || 'SOW saved successfully.',
          );
          this.cancelSowEdit();
          this.sowGrid?.page.set(1);
          this.sowGrid?.reload();
        },
        error: (error: HttpErrorResponse) =>
          this.showMessage('error', 'Save Failed', this.httpError(error, 'Unable to save SOW.')),
      });
  }

  editSOW(row: SowRow): void {
    if (this.isSavingSow() || this.isDeletingSow()) return;
    const version = this.sowListVersion;
    this.sopHttp
      .get<ApiResponse<SowRecord>>(`${this.sowEndpoint}/${row.id}`)
      .pipe(takeUntilDestroyed(this.sopDestroyRef))
      .subscribe({
        next: (response) => {
          if (version !== this.sowListVersion) return;
          if (!response.success || !response.data || response.data.clientId !== this.clientId()) {
            this.showMessage(
              'error',
              'Load Failed',
              response.message || 'Unable to load SOW details.',
            );
            return;
          }
          const item = response.data;
          const processId = item.processId ?? item.processIdCompiled ?? row.processId;
          const fte = item.fte == null || item.fte === '' ? null : Number(item.fte);
          const hrly = item.hrly == null || item.hrly === '' ? null : Number(item.hrly);
          const flatFee = item.flatFee == null || item.flatFee === '' ? null : Number(item.flatFee);
          this.editingSowId.set(row.id);
          this.selectedProcess.set(processId);
          this.billFTE.set(fte !== null);
          this.billHourly.set(hrly !== null);
          this.billFlatFee.set(flatFee !== null);
          this.fteValue.set(fte);
          this.hourlyRate.set(hrly);
          this.flatFee.set(flatFee);
          this.sowFiles.set([]);
        },
        error: (error: HttpErrorResponse) =>
          this.showMessage(
            'error',
            'Load Failed',
            this.httpError(error, 'Unable to load SOW details.'),
          ),
      });
  }

  cancelSowEdit(): void {
    this.editingSowId.set(null);
    this.resetSOWForm();
  }

  viewSOW(row: SowRow): void {
    if (!Number.isSafeInteger(row.id) || row.id <= 0) return;
    const pdfWindow = window.open('', '_blank');
    this.sopHttp
      .get(`${this.sowEndpoint}/${row.id}/file`, {
        responseType: 'blob',
      })
      .pipe(takeUntilDestroyed(this.sopDestroyRef))
      .subscribe({
        next: (blob: Blob) => {
          if (!blob.size) {
            pdfWindow?.close();
            this.showMessage('warn', 'PDF Unavailable', 'SOW PDF is empty.');
            return;
          }
          const pdfUrl = URL.createObjectURL(blob);
          if (pdfWindow && !pdfWindow.closed) {
            pdfWindow.location.href = pdfUrl;
          } else {
            this.showMessage('warn', 'Popup Blocked', 'Please allow pop-ups to view the PDF.');
            URL.revokeObjectURL(pdfUrl);
            return;
          }
          setTimeout(() => URL.revokeObjectURL(pdfUrl), 60000);
        },
        error: (error: HttpErrorResponse) => {
          pdfWindow?.close();
          this.showMessage(
            'error',
            'View Failed',
            error.status === 404 ? 'SOW PDF was not found.' : 'Unable to load SOW PDF.',
          );
        },
      });
  }

  deleteSOW(row: SowRow): void {
    if (this.isDeletingSow() || this.isSavingSow()) return;
    this.confirmationService.confirm({
      header: 'Delete SOW',
      message: `Are you sure you want to delete "${row.fileName}"?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'connect-dialog-delete',
      rejectButtonStyleClass: 'connect-dialog-cancel',
      accept: () => {
        const clientId = this.clientId();
        const version = this.sowListVersion;
        this.isDeletingSow.set(true);
        this.sopHttp
          .delete<ApiResponse<unknown>>(`${this.sowEndpoint}/${row.id}`)
          .pipe(
            takeUntilDestroyed(this.sopDestroyRef),
            finalize(() => this.isDeletingSow.set(false)),
          )
          .subscribe({
            next: (response) => {
              if (version !== this.sowListVersion) return;
              if (!response?.success) {
                this.showMessage(
                  'error',
                  'Delete Failed',
                  response?.message || 'Unable to delete SOW.',
                );
                return;
              }
              if (this.editingSowId() === row.id) this.cancelSowEdit();
              this.showMessage(
                'success',
                'SOW Deleted',
                response.message || 'SOW deleted successfully.',
              );
              const grid = this.sowGrid;

              if (grid) {
                if (grid.rows().length === 1 && grid.page() > 1) {
                  grid.page.set(grid.page() - 1);
                }

                grid.reload();
              }
            },
            error: (error: HttpErrorResponse) =>
              this.showMessage(
                'error',
                'Delete Failed',
                this.httpError(error, 'Unable to delete SOW.'),
              ),
          });
      },
    });
  }

  private clearFileInput(id: string): void {
    const inputElement = document.getElementById(id) as HTMLInputElement | null;
    if (inputElement) inputElement.value = '';
  }

  private isValidAmount(value: number | null, greaterThanZero = false): boolean {
    if (value === null || value === undefined) {
      return false;
    }
    const amount = Number(value);
    if (!Number.isFinite(amount)) {
      return false;
    }
    return greaterThanZero ? amount > 0 : amount >= 0;
  }

  private resetSOWForm(): void {
    this.selectedProcess.set(null);
    this.billFTE.set(false);
    this.billHourly.set(false);
    this.billFlatFee.set(false);
    this.fteValue.set(null);
    this.hourlyRate.set(null);
    this.flatFee.set(null);
    this.sowFiles.set([]);
  }

  // File selection and validation
  onFileSelected(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const files = Array.from(inputElement.files ?? []);
    inputElement.value = '';
    if (!files.length) return;
    if (files.some(file => !file.name.toLowerCase().endsWith('.pdf') || (file.type && file.type !== 'application/pdf'))) {
      this.showMessage('warn', 'Invalid File', 'Only PDF documents are allowed.');
      return;
    }
    if (files.some(file => file.size > 20 * 1024 * 1024)) {
      this.showMessage('warn', 'File Too Large', 'Maximum file size is 20 MB per PDF.');
      return;
    }
    if (this.editingSowId() !== null && files.length > 1) {
      this.showMessage('warn', 'Single PDF Required', 'SOW edit supports one replacement PDF only.');
      return;
    }
    this.sowFiles.set(files);
  }

  constructor() {
    effect(() => {
      const id = this.clientId();
      untracked(() => this.reloadSowForClient(id));
    });
  }
}
