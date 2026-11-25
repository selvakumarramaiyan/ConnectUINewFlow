import { Component, DestroyRef, effect, computed, inject, input, model, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { ExcelExportService } from '../../../../core/downloads/excel-export.service';
import { TableModule } from 'primeng/table';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { CheckboxModule } from 'primeng/checkbox';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import {
  ConfirmationService,
  MessageService
} from 'primeng/api';

type DocumentCategory = 'SOW' | 'MSA' | 'OTHER';
export interface ClientDocumentRecord {
  id: number;
  category: DocumentCategory;
  clientId: number;
  clientName: string;
  processName: string;
  fileName: string;
  file?: File;
  fte: number | null;
  hourlyRate: number | null;
  flatFee: number | null;
  createdBy: string;
  createdDate: string;
}
interface DocumentApiRecord {
  msaId?: number;
  odsId?: number;
  otherDocId?: number;
  clientId?: number;
  clientName?: string | null;
  msaName?: string | null;
  odsName?: string | null;
  otherDocName?: string | null;
  fileName?: string | null;
  originalFileName?: string | null;
  createdBy?: string | null;
  createdByName?: string | null;
  userName?: string | null;
  createdDate?: string | null;
  otherDocsName?: string | null;
}
interface DocumentRow {
  id: number;
  clientName: string;
  fileName: string;
  createdBy: string;
  createdDate: string;
}

// ----------------------- SOW API MODELS -----------------------
interface SowApiResponse<T> {
  data: T;
  success: boolean;
  message: string;
  statusCode: number;
  errors: string[];
}
interface SowProcess {
  compiledId: number;
  process: string;
  active: number;
}
interface SowRecord {
  sowId: number;
  clientId: number;
  processId?: number;
  processIdCompiled?: number;
  processName?: string | null;
  process?: string | null;
  fileName?: string | null;
  sowName?: string | null;
  fte?: string | number | null;
  hrly?: string | number | null;
  flatFee?: string | number | null;
  createdBy?: string | null;
  createdByName?: string | null;
  userName?: string | null;
  createdDate?: string | null;
}
interface SowSaveResult {
  sowIds?: number[];
  isCreated?: boolean;
  sowId?: number;
}
interface SowRow {
  id: number;
  clientId: number;
  clientName: string;
  processId: number;
  processName: string;
  fileName: string;
  fte: string | null;
  hourlyRate: string | null;
  flatFee: string | null;
  createdByName: string | null;
  createdDate: string;
}

// ----------------------- SOP API MODELS -----------------------
interface SopApiResponse<T> {
  data: T;
  success: boolean;
  message: string;
  statusCode: number;
  errors: string[];
}
interface SopOption {
  label: string;
  value: number;
}
interface SopProcess {
  compiledId: number;
  process: string;
  active: number;
}
interface SopSubprocess {
  compiledId: number;
  parentId: number;
  subProcess: string;
  active: number;
}
interface SopActivity {
  aid: number;
  processId: number;
  subProcessId: number;
  activityName: string;
  active: number;
}
interface SopDocument {
  id: number;
  clientName: string;
  processName: string;
  subprocessName: string;
  activityName: string;
  fileName: string;
  uploadedBy: string | null;
  uploadedDate: string;
}
interface SopServerRecord {
  sopId?: number;
  id?: number;
  clientId?: number;
  clientName?: string | null;
  processName?: string | null;
  subProcessName?: string | null;
  activityName?: string | null;
  sopName?: string | null;
  fileName?: string | null;
  uploadedBy?: string | null;
  createdByName?: string | null;
  userName?: string | null;
  uploadedDate?: string | null;
  createdDate?: string | null;
}

// ----------------------- COMPONENT CONFIGURATION -----------------------
@Component({
  selector: 'app-client-documents',
  standalone: true,
  imports: [
    FormsModule,
    DatePipe,
    TableModule,
    InputTextModule,
    ButtonModule,
    SelectModule,
    CheckboxModule,
    ToastModule,
    ConfirmDialogModule
  ],
  providers: [
    MessageService,
    ConfirmationService
  ],
  templateUrl: './client-documents.html'
})

export class ClientDocuments {
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly sopHttp = inject(HttpClient);
  private readonly sopDestroyRef = inject(DestroyRef);
  private readonly sopExcelExport = inject(ExcelExportService);
  private readonly sowEndpoint = `${environment.apiBaseUrl.replace(/\/+$/, '')}/api/clients/sows`;
  private readonly msaEndpoint = `${environment.apiBaseUrl.replace(/\/+$/, '')}/api/clients/msas`;
  private readonly otherEndpoint = `${environment.apiBaseUrl.replace(/\/+$/, '')}/api/clients/otherdocs`;
  private readonly sopEndpoint = `${environment.apiBaseUrl.replace(/\/+$/, '')}/api/clients/sops`;
  private documentListVersion = 0;
  readonly isLoadingMSAs = signal(false);
  readonly isSavingMSA = signal(false);
  readonly isDeletingMSA = signal(false);
  readonly isLoadingOthers = signal(false);
  readonly isSavingOther = signal(false);
  readonly isDeletingOther = signal(false);
  readonly isLoadingSOPs = signal(false);
  readonly isDeletingSOP = signal(false);
  readonly msaRecords = signal<DocumentRow[]>([]);
  readonly otherRecords = signal<DocumentRow[]>([]);
  private sowListVersion = 0;
  private readonly sopApiUrl = `${environment.apiBaseUrl.replace(/\/+$/, '')}/api/Clients`;
  private sopRequestVersion = 0;
  private sopProcessVersion = 0;
  private sopSubprocessVersion = 0;

  // ----------------------- COMPONENT INPUTS AND OUTPUTS -----------------------
  readonly clientId = input<number>(0);
  readonly clientName = input<string>('');
  // Used only if the child handles navigation itself.
  readonly previous = output<void>();
  readonly finish = output<void>();
  // Parent and child use the same signal data.
  // any[] is temporary to support your existing
  // ClientDocument[] store model without another file.
  readonly documents = model<any[]>([]);

  // ----------------------- SOP STATE AND FILTERS -----------------------
  readonly sopClientId = signal<number | null>(null);
  readonly sopProcessId = signal<number | null>(null);
  readonly sopSubprocessId = signal<number | null>(null);
  readonly sopActivityId = signal<number | null>(null);
  readonly sopFile = signal<File | null>(null);
  readonly sopSearch = signal('');
  readonly isUploadingSOP = signal(false);
  readonly sopProcessOptions = signal<SopOption[]>([]);
  readonly sopSubprocessOptions = signal<SopOption[]>([]);
  readonly sopActivityOptions = signal<SopOption[]>([]);
  readonly sopDocuments = signal<SopDocument[]>([]);
  readonly sopClientOptions = computed<SopOption[]>(() =>
    this.clientId() > 0 ? [{ label: this.clientName(), value: this.clientId() }] : []
  );
  readonly filteredSopDocuments = computed(() => {
    const query = this.sopSearch().trim().toLowerCase();
    if (!query) return this.sopDocuments();
    return this.sopDocuments().filter(doc => [
      doc.clientName, doc.processName, doc.subprocessName,
      doc.activityName, doc.fileName, doc.uploadedBy, doc.uploadedDate
    ].some(value => String(value ?? '').toLowerCase().includes(query)));
  });

  constructor() {
    effect(() => {
      const id = this.clientId();
      untracked(() => {
        if (id !== this.sopClientId()) this.onSopClientChange(id > 0 ? id : null);
        this.reloadSowForClient(id);
        this.reloadDocumentsForClient(id);
      });
    });
  }

  // ----------------------- SOW FORM AND TABLE STATE -----------------------
  readonly processOptions = signal<SopOption[]>([]);
  readonly selectedProcess = signal<number | null>(null);
  readonly editingSowId = signal<number | null>(null);
  readonly isLoadingSows = signal(false);
  readonly isSavingSow = signal(false);
  readonly isDeletingSow = signal(false);
  readonly sowRecords = signal<SowRow[]>([]);
  readonly billFTE = signal(false);
  readonly billHourly = signal(false);
  readonly billFlatFee = signal(false);
  readonly fteValue = signal<number | null>(null);
  readonly hourlyRate = signal<number | null>(null);
  readonly flatFee = signal<number | null>(null);

  // ----------------------- SELECTED DOCUMENT FILES -----------------------
  readonly sowFile = signal<File | null>(null);
  readonly msaFile = signal<File | null>(null);
  readonly otherFile = signal<File | null>(null);

  // ----------------------- SEARCH AND FILTER STATE -----------------------
  readonly sowSearch = signal('');
  readonly msaSearch = signal('');
  readonly otherSearch = signal('');
  // Computed document lists.
  readonly sowDocuments = computed(() => {
    const keyword = this.sowSearch().trim().toLowerCase();
    const rows = this.sowRecords();
    if (!keyword) return rows;
    return rows.filter(item => [
      item.clientName, item.processName, item.fileName, item.fte,
      item.hourlyRate, item.flatFee, item.createdByName, item.createdDate
    ].some(value => String(value ?? '').toLowerCase().includes(keyword)));
  });
  readonly msaDocuments = computed(() => this.filterServerDocuments(this.msaRecords(), this.msaSearch()));
  readonly otherDocuments = computed(() => this.filterServerDocuments(this.otherRecords(), this.otherSearch()));

  // ----------------------- SHARED DOCUMENT HELPERS -----------------------
  private filterServerDocuments(records: DocumentRow[], search: string): DocumentRow[] {
    const term = search.trim().toLowerCase();
    if (!term) return records;
    return records.filter(row => [row.clientName, row.fileName, row.createdBy, row.createdDate]
      .some(value => String(value ?? '').toLowerCase().includes(term)));
  }

  // Select and validate uploaded file.
  onFileSelected(
    event: Event,
    category: DocumentCategory
  ): void {
    const inputElement = event.target as HTMLInputElement;
    const file = inputElement.files?.[0];
    if (!file) {
      return;
    }
    const lastDot = file.name.lastIndexOf('.');
    const extension = lastDot >= 0
      ? file.name.slice(lastDot).toLowerCase()
      : '';
    if (extension !== '.pdf') {
      this.showMessage(
        'warn',
        'Invalid File',
        'Select a PDF document.'
      );
      inputElement.value = '';
      return;
    }
    const maximumFileSize = 20 * 1024 * 1024;
    if (file.size > maximumFileSize) {
      this.showMessage(
        'warn',
        'File Too Large',
        'Maximum file size is 20 MB.'
      );
      inputElement.value = '';
      return;
    }
    switch (category) {
      case 'SOW':
        this.sowFile.set(file);
        break;
      case 'MSA':
        this.msaFile.set(file);
        break;
      case 'OTHER':
        this.otherFile.set(file);
        break;
    }
    // Allow selecting the same file again.
    inputElement.value = '';
  }

  // ----------------------- SOW API OPERATIONS -----------------------
  private reloadSowForClient(clientId: number): void {
    const version = ++this.sowListVersion;
    this.sowRecords.set([]);
    this.processOptions.set([]);
    this.cancelSowEdit();
    if (!Number.isSafeInteger(clientId) || clientId <= 0) return;
    this.loadSowProcesses(clientId, version);
    this.loadSows(clientId, version);
  }

  private loadSowProcesses(clientId: number, version: number): void {
    this.sopHttp.get<SowApiResponse<SowProcess[]>>(
      `${environment.apiBaseUrl.replace(/\/+$/, '')}/api/Clients/${clientId}/processes`,
      { params: { includeInactive: 'false' } }
    ).pipe(takeUntilDestroyed(this.sopDestroyRef)).subscribe({
      next: response => {
        if (version !== this.sowListVersion) return;
        if (!response.success || !Array.isArray(response.data)) {
          this.showMessage('error', 'Process Load Failed', response.message || 'Unable to load client processes.');
          return;
        }
        this.processOptions.set(response.data.filter(item => item.active === 1).map(item => ({
          label: item.process,
          value: item.compiledId
        })));
      },
      error: (error: HttpErrorResponse) => {
        if (version === this.sowListVersion) this.showMessage('error', 'Process Load Failed', this.httpError(error, 'Unable to load processes.'));
      }
    });
  }

  // SOW: Retrieve list from server
  private loadSows(clientId = this.clientId(), version = this.sowListVersion): void {
    if (clientId <= 0) return;
    this.isLoadingSows.set(true);
    this.sopHttp.get<SowApiResponse<SowRecord[]>>(
      `${environment.apiBaseUrl.replace(/\/+$/, '')}/api/clients/${clientId}/sows`,
      { params: new HttpParams().set('includeInactive', 'false') }
    ).pipe(
      takeUntilDestroyed(this.sopDestroyRef),
      finalize(() => { if (version === this.sowListVersion) this.isLoadingSows.set(false); })
    ).subscribe({
      next: response => {
        if (version !== this.sowListVersion) return;
        if (response.success && Array.isArray(response.data)) {
          this.sowRecords.set(response.data.map(item => this.mapSowRow(item)));
        } else {
          this.showMessage('error', 'SOW Load Failed', response.message || 'Unable to load SOW records.');
        }
      },
      error: (error: HttpErrorResponse) => {
        if (version === this.sowListVersion) this.showMessage('error', 'SOW Load Failed', this.httpError(error, 'Unable to load SOW records.'));
      }
    });
  }

  private mapSowRow(record: SowRecord): SowRow {
    const processId = record.processId ?? record.processIdCompiled ?? 0;
    const processName = record.processName ?? record.process ??
      this.processOptions().find(item => item.value === processId)?.label ?? '-';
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
      createdDate: record.createdDate ?? ''
    };
  }

  // SOW: Create or update using multipart/form-data
  addSOW(): void {
    if (this.isSavingSow() || this.isDeletingSow() || this.clientId() <= 0) return;
    const processId = this.selectedProcess();
    const isUpdate = this.editingSowId() !== null;
    if (!processId || !this.processOptions().some(item => item.value === processId)) {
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
    const file = this.sowFile();
    if (!isUpdate && !file) {
      this.showMessage('warn', 'SOW Required', 'Please select a SOW PDF.');
      return;
    }
    const formData = new FormData();
    formData.append('clientId', String(this.clientId()));
    formData.append('processId', String(processId));
    formData.append('fte', this.billFTE() ? String(this.fteValue()) : '');
    formData.append('hrly', this.billHourly() ? String(this.hourlyRate()) : '');
    formData.append('flatFee', this.billFlatFee() ? String(this.flatFee()) : '');
    if (file) formData.append(isUpdate ? 'file' : 'files', file, file.name);
    const sowId = this.editingSowId();
    const endpoint = isUpdate ? `${this.sowEndpoint}/${sowId}` : this.sowEndpoint;
    const request = isUpdate
      ? this.sopHttp.put<SowApiResponse<SowSaveResult>>(endpoint, formData)
      : this.sopHttp.post<SowApiResponse<SowSaveResult>>(endpoint, formData);
    const clientId = this.clientId();
    const version = this.sowListVersion;
    this.isSavingSow.set(true);
    request.pipe(
      takeUntilDestroyed(this.sopDestroyRef),
      finalize(() => this.isSavingSow.set(false))
    ).subscribe({
      next: response => {
        if (version !== this.sowListVersion || clientId !== this.clientId()) return;
        if (!response?.success) {
          this.showMessage('error', 'Save Failed', response?.message || 'Unable to save SOW.');
          return;
        }
        this.showMessage('success', isUpdate ? 'SOW Updated' : 'SOW Added', response.message || 'SOW saved successfully.');
        this.cancelSowEdit();
        this.loadSows(clientId, version);
      },
      error: (error: HttpErrorResponse) => this.showMessage('error', 'Save Failed', this.httpError(error, 'Unable to save SOW.'))
    });
  }

  // SOW: Get by ID before edit
  editSOW(row: SowRow): void {
    if (this.isSavingSow() || this.isLoadingSows() || this.isDeletingSow()) return;
    const version = this.sowListVersion;
    this.sopHttp.get<SowApiResponse<SowRecord>>(`${this.sowEndpoint}/${row.id}`)
      .pipe(takeUntilDestroyed(this.sopDestroyRef)).subscribe({
        next: response => {
          if (version !== this.sowListVersion) return;
          if (!response.success || !response.data || response.data.clientId !== this.clientId()) {
            this.showMessage('error', 'Load Failed', response.message || 'Unable to load SOW details.');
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
          this.sowFile.set(null);
        },
        error: (error: HttpErrorResponse) => this.showMessage('error', 'Load Failed', this.httpError(error, 'Unable to load SOW details.'))
      });
  }

  cancelSowEdit(): void {
    this.editingSowId.set(null);
    this.resetSOWForm();
  }

  // SOW - View PDF in New Tab
  viewSOW(row: SowRow): void {
    if (!Number.isSafeInteger(row.id) || row.id <= 0) return;
    const pdfWindow = window.open('', '_blank');
    this.sopHttp.get(`${this.sowEndpoint}/${row.id}/file`, {
      responseType: 'blob'
    }).pipe(
      takeUntilDestroyed(this.sopDestroyRef)
    ).subscribe({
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
          error.status === 404
            ? 'SOW PDF was not found.'
            : 'Unable to load SOW PDF.'
        );
      }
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
        this.sopHttp.delete<SowApiResponse<unknown>>(`${this.sowEndpoint}/${row.id}`, {
          params: { clientId: String(clientId) }
        }).pipe(
          takeUntilDestroyed(this.sopDestroyRef),
          finalize(() => this.isDeletingSow.set(false))
        ).subscribe({
          next: response => {
            if (version !== this.sowListVersion) return;
            if (!response?.success) {
              this.showMessage('error', 'Delete Failed', response?.message || 'Unable to delete SOW.');
              return;
            }
            if (this.editingSowId() === row.id) this.cancelSowEdit();
            this.showMessage('success', 'SOW Deleted', response.message || 'SOW deleted successfully.');
            this.loadSows(clientId, version);
          },
          error: (error: HttpErrorResponse) => this.showMessage('error', 'Delete Failed', this.httpError(error, 'Unable to delete SOW.'))
        });
      }
    });
  }

  async exportSOWExcel(): Promise<void> {
    const rows = this.sowDocuments();
    if (!rows.length) {
      this.showMessage('warn', 'No Data', 'No SOW records available to export.');
      return;
    }
    try {
      await this.sopExcelExport.export({
        fileName: `CONNECT_Client_SOW_${this.clientId()}.xlsx`,
        sheetName: 'SOW',
        columns: [
          { header: 'Client', key: 'clientName', width: 30 },
          { header: 'Process', key: 'processName', width: 30 },
          { header: 'FTE', key: 'fte', width: 15 },
          { header: 'Hourly Rate', key: 'hourlyRate', width: 20 },
          { header: 'Flat Fee', key: 'flatFee', width: 20 },
          { header: 'SOW', key: 'fileName', width: 40 },
          { header: 'Created By', key: 'createdByName', width: 25 },
          { header: 'Created Date', key: 'createdDate', width: 25 }
        ],
        data: rows
      });
    } catch (error) {
      console.error('SOW Excel export failed:', error);
      this.showMessage('error', 'Export Failed', 'Unable to export SOW list.');
    }
  }

  private httpError(error: HttpErrorResponse, fallback: string): string {
    return typeof error.error?.message === 'string' ? error.error.message : fallback;
  }

  // ----------------------- MSA AND OTHER DOCUMENT APIs -----------------------
  private reloadDocumentsForClient(clientId: number): void {
    const version = ++this.documentListVersion;
    this.msaRecords.set([]);
    this.otherRecords.set([]);
    this.sopDocuments.set([]);
    this.msaFile.set(null);
    this.otherFile.set(null);
    this.sopFile.set(null);
    if (!Number.isSafeInteger(clientId) || clientId <= 0) return;
    this.loadMSAs(clientId, version);
    this.loadOtherDocuments(clientId, version);
    this.loadSOPs(clientId, version);
  }

  private mapDocumentRow(record: DocumentApiRecord, category: 'MSA' | 'OTHER'): DocumentRow {
    return {
      id: category === 'MSA' ? (record.msaId ?? 0) : (record.odsId ?? record.otherDocId ?? 0),
      clientName: record.clientName ?? this.clientName(),
      fileName: category === 'MSA'
        ? (record.msaName ?? record.fileName ?? record.originalFileName ?? '-')
        : (record.otherDocsName ?? record.odsName ?? record.otherDocName ?? record.fileName ?? record.originalFileName ?? '-'),
      createdBy: record.createdByName ?? record.userName ?? record.createdBy ?? '-',
      createdDate: record.createdDate ?? ''
    };
  }

  private loadMSAs(clientId = this.clientId(), version = this.documentListVersion): void {
    if (clientId <= 0) return;
    this.isLoadingMSAs.set(true);
    this.sopHttp.get<SowApiResponse<DocumentApiRecord[]>>(`${this.sopApiUrl}/${clientId}/msas`, {
      params: { includeInactive: 'false' }
    }).pipe(
      takeUntilDestroyed(this.sopDestroyRef),
      finalize(() => { if (version === this.documentListVersion) this.isLoadingMSAs.set(false); })
    ).subscribe({
      next: response => {
        if (version !== this.documentListVersion || clientId !== this.clientId()) return;
        if (response.success && Array.isArray(response.data)) {
          this.msaRecords.set(response.data.map(item => this.mapDocumentRow(item, 'MSA')));
        } else {
          this.showMessage('error', 'MSA Load Failed', response.message || 'Unable to load MSA documents.');
        }
      },
      error: (error: HttpErrorResponse) => {
        if (version === this.documentListVersion) this.showMessage('error', 'MSA Load Failed', this.httpError(error, 'Unable to load MSA documents.'));
      }
    });
  }

  addMSA(): void {
    const file = this.msaFile();
    const clientId = this.clientId();
    if (this.isSavingMSA() || clientId <= 0) return;
    if (!file) {
      this.showMessage('warn', 'MSA Required', 'Please select an MSA PDF.');
      return;
    }
    const payload = new FormData();
    payload.append('clientId', String(clientId));
    payload.append('files', file, file.name);
    const version = this.documentListVersion;
    this.isSavingMSA.set(true);
    this.sopHttp.post<SowApiResponse<unknown>>(this.msaEndpoint, payload).pipe(
      takeUntilDestroyed(this.sopDestroyRef),
      finalize(() => this.isSavingMSA.set(false))
    ).subscribe({
      next: response => {
        if (clientId !== this.clientId() || version !== this.documentListVersion) return;
        if (!response?.success) {
          this.showMessage('error', 'MSA Upload Failed', response?.message || 'Unable to upload MSA.');
          return;
        }
        this.msaFile.set(null);
        this.clearFileInput('msaFile');
        this.showMessage('success', 'MSA Added', response.message || 'MSA uploaded successfully.');
        this.loadMSAs(clientId, version);
      },
      error: (error: HttpErrorResponse) => this.showMessage('error', 'MSA Upload Failed', this.httpError(error, 'Unable to upload MSA.'))
    });
  }

  viewMSA(row: DocumentRow): void {
    this.viewServerPdf(`${this.msaEndpoint}/${row.id}/file`, row.id, 'MSA');
  }

  deleteMSA(row: DocumentRow): void {
    if (this.isDeletingMSA() || this.isSavingMSA() || row.id <= 0) return;
    this.confirmationService.confirm({
      header: 'Delete MSA',
      message: `Are you sure you want to delete "${row.fileName}"?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'connect-dialog-delete',
      rejectButtonStyleClass: 'connect-dialog-cancel',
      accept: () => {
        const clientId = this.clientId();
        const version = this.documentListVersion;
        this.isDeletingMSA.set(true);
        this.sopHttp.delete<SowApiResponse<unknown>>(`${this.msaEndpoint}/${row.id}`, {
          params: { clientId: String(clientId) }
        }).pipe(
          takeUntilDestroyed(this.sopDestroyRef),
          finalize(() => this.isDeletingMSA.set(false))
        ).subscribe({
          next: response => {
            if (version !== this.documentListVersion || clientId !== this.clientId()) return;
            if (!response?.success) {
              this.showMessage('error', 'Delete Failed', response?.message || 'Unable to delete MSA.');
              return;
            }
            this.showMessage('success', 'MSA Deleted', response.message || 'MSA deleted successfully.');
            this.loadMSAs(clientId, version);
          },
          error: (error: HttpErrorResponse) => this.showMessage('error', 'Delete Failed', this.httpError(error, 'Unable to delete MSA.'))
        });
      }
    });
  }

  // ----------------------- OTHER DOCUMENT OPERATIONS -----------------------
  private loadOtherDocuments(clientId = this.clientId(), version = this.documentListVersion): void {
    if (clientId <= 0) return;
    this.isLoadingOthers.set(true);
    this.sopHttp.get<SowApiResponse<DocumentApiRecord[]>>(`${this.sopApiUrl}/${clientId}/otherdocs`, {
      params: { includeInactive: 'false' }
    }).pipe(
      takeUntilDestroyed(this.sopDestroyRef),
      finalize(() => { if (version === this.documentListVersion) this.isLoadingOthers.set(false); })
    ).subscribe({
      next: response => {
        if (version !== this.documentListVersion || clientId !== this.clientId()) return;
        if (response.success && Array.isArray(response.data)) {
          this.otherRecords.set(response.data.map(item => this.mapDocumentRow(item, 'OTHER')));
        } else {
          this.showMessage('error', 'Other Documents Load Failed', response.message || 'Unable to load documents.');
        }
      },
      error: (error: HttpErrorResponse) => {
        if (version === this.documentListVersion) this.showMessage('error', 'Other Documents Load Failed', this.httpError(error, 'Unable to load documents.'));
      }
    });
  }

  addOtherDocument(): void {
    const file = this.otherFile();
    const clientId = this.clientId();
    if (this.isSavingOther() || clientId <= 0) return;
    if (!file) {
      this.showMessage('warn', 'Document Required', 'Please select a PDF document.');
      return;
    }
    const payload = new FormData();
    payload.append('clientId', String(clientId));
    payload.append('files', file, file.name);
    const version = this.documentListVersion;
    this.isSavingOther.set(true);
    this.sopHttp.post<SowApiResponse<unknown>>(this.otherEndpoint, payload).pipe(
      takeUntilDestroyed(this.sopDestroyRef),
      finalize(() => this.isSavingOther.set(false))
    ).subscribe({
      next: response => {
        if (version !== this.documentListVersion || clientId !== this.clientId()) return;
        if (!response?.success) {
          this.showMessage('error', 'Upload Failed', response?.message || 'Unable to upload document.');
          return;
        }
        this.otherFile.set(null);
        this.clearFileInput('otherFile');
        this.showMessage('success', 'Document Added', response.message || 'Document uploaded successfully.');
        this.loadOtherDocuments(clientId, version);
      },
      error: (error: HttpErrorResponse) => this.showMessage('error', 'Upload Failed', this.httpError(error, 'Unable to upload document.'))
    });
  }

  viewOtherDocument(row: DocumentRow): void {
    this.viewServerPdf(`${this.otherEndpoint}/${row.id}/file`, row.id, 'Document');
  }

  deleteOtherDocument(row: DocumentRow): void {
    if (this.isDeletingOther() || this.isSavingOther() || row.id <= 0) return;
    this.confirmationService.confirm({
      header: 'Delete Document',
      message: `Are you sure you want to delete "${row.fileName}"?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'connect-dialog-delete',
      rejectButtonStyleClass: 'connect-dialog-cancel',
      accept: () => {
        const clientId = this.clientId();
        const version = this.documentListVersion;
        this.isDeletingOther.set(true);
        this.sopHttp.delete<SowApiResponse<unknown>>(`${this.otherEndpoint}/${row.id}`, {
          params: { clientId: String(clientId) }
        }).pipe(
          takeUntilDestroyed(this.sopDestroyRef),
          finalize(() => this.isDeletingOther.set(false))
        ).subscribe({
          next: response => {
            if (version !== this.documentListVersion || clientId !== this.clientId()) return;
            if (!response?.success) {
              this.showMessage('error', 'Delete Failed', response?.message || 'Unable to delete document.');
              return;
            }
            this.showMessage('success', 'Document Deleted', response.message || 'Document deleted successfully.');
            this.loadOtherDocuments(clientId, version);
          },
          error: (error: HttpErrorResponse) => this.showMessage('error', 'Delete Failed', this.httpError(error, 'Unable to delete document.'))
        });
      }
    });
  }

  // ----------------------- SHARED PDF AND FILE HELPERS -----------------------
  private viewServerPdf(url: string, id: number, category: string): void {
    if (!Number.isSafeInteger(id) || id <= 0) return;
    const tab = window.open('', '_blank');
    this.sopHttp.get(url, { responseType: 'blob' }).pipe(
      takeUntilDestroyed(this.sopDestroyRef)
    ).subscribe({
      next: (blob: Blob) => {
        if (!blob.size || !tab || tab.closed) {
          tab?.close();
          this.showMessage('warn', 'View Unavailable', !blob.size ? 'PDF is empty.' : 'Please allow pop-ups to view the PDF.');
          return;
        }
        const fileUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
        tab.location.href = fileUrl;
        setTimeout(() => URL.revokeObjectURL(fileUrl), 60000);
      },
      error: (error: HttpErrorResponse) => {
        tab?.close();
        this.showMessage('error', `${category} View Failed`, this.httpError(error, 'Unable to load PDF.'));
      }
    });
  }

  private clearFileInput(id: string): void {
    const inputElement = document.getElementById(id) as HTMLInputElement | null;
    if (inputElement) inputElement.value = '';
  }

  // Validate billing amounts.
  private isValidAmount(
    value: number | null,
    greaterThanZero = false
  ): boolean {
    if (value === null || value === undefined) {
      return false;
    }
    const amount = Number(value);
    if (!Number.isFinite(amount)) {
      return false;
    }
    return greaterThanZero
      ? amount > 0
      : amount >= 0;
  }

  // Reset SOW form.
  private resetSOWForm(): void {
    this.selectedProcess.set(null);
    this.billFTE.set(false);
    this.billHourly.set(false);
    this.billFlatFee.set(false);
    this.fteValue.set(null);
    this.hourlyRate.set(null);
    this.flatFee.set(null);
    this.sowFile.set(null);
  }

  // ----------------------- MSA AND OTHER DOCUMENT EXCEL EXPORT -----------------------
  async exportExcel(category: DocumentCategory): Promise<void> {
    const records = category === 'MSA' ? this.msaDocuments() : category === 'OTHER' ? this.otherDocuments() : [];
    if (!records.length) {
      this.showMessage('warn', 'No Records', 'No documents available to export.');
      return;
    }
    try {
      await this.sopExcelExport.export({
        fileName: `CONNECT_Client_${category}_Documents_${this.clientId()}.xlsx`,
        sheetName: category === 'MSA' ? 'MSA' : 'Other Documents',
        columns: [
          { header: 'Client', key: 'clientName', width: 30 },
          { header: category === 'MSA' ? 'MSA' : 'Other Docs', key: 'fileName', width: 45 },
          { header: 'Created By', key: 'createdBy', width: 25 },
          { header: 'Created Date', key: 'createdDate', width: 25 }
        ],
        data: records
      });
    } catch (error) {
      console.error(`${category} Excel export failed:`, error);
      this.showMessage('error', 'Export Failed', 'Unable to export document list.');
    }
  }

  // ----------------------- SOP CASCADING DROPDOWNS -----------------------
  onSopClientChange(clientId: number | null): void {
    const version = ++this.sopRequestVersion;
    ++this.sopProcessVersion;
    ++this.sopSubprocessVersion;
    this.sopClientId.set(clientId);
    this.sopProcessId.set(null);
    this.sopSubprocessId.set(null);
    this.sopActivityId.set(null);
    this.sopProcessOptions.set([]);
    this.sopSubprocessOptions.set([]);
    this.sopActivityOptions.set([]);
    if (!clientId || clientId !== this.clientId()) return;
    this.sopHttp.get<SopApiResponse<SopProcess[]>>(`${this.sopApiUrl}/${clientId}/processes`, {
      params: { includeInactive: 'false' }
    }).pipe(takeUntilDestroyed(this.sopDestroyRef)).subscribe({
      next: response => {
        if (version !== this.sopRequestVersion) return;
        if (!response.success || !Array.isArray(response.data)) {
          this.sopError(response.message || 'Unable to load processes.');
          return;
        }
        this.sopProcessOptions.set(response.data.filter(item => item.active === 1).map(item => ({
          label: item.process,
          value: item.compiledId
        })));
      },
      error: (error: HttpErrorResponse) => {
        if (version === this.sopRequestVersion) this.sopError(error.error?.message || 'Unable to load processes.');
      }
    });
  }

  onSopProcessChange(processId: number | null): void {
    const version = ++this.sopProcessVersion;
    ++this.sopSubprocessVersion;
    this.sopProcessId.set(processId);
    this.sopSubprocessId.set(null);
    this.sopActivityId.set(null);
    this.sopSubprocessOptions.set([]);
    this.sopActivityOptions.set([]);
    const clientId = this.sopClientId();
    if (!clientId || !processId) return;
    this.sopHttp.get<SopApiResponse<SopSubprocess[]>>(`${this.sopApiUrl}/${clientId}/subprocesses`, {
      params: { parentId: String(processId), includeInactive: 'false' }
    }).pipe(takeUntilDestroyed(this.sopDestroyRef)).subscribe({
      next: response => {
        if (version !== this.sopProcessVersion || this.sopClientId() !== clientId) return;
        if (!response.success || !Array.isArray(response.data)) {
          this.sopError(response.message || 'Unable to load subprocesses.');
          return;
        }
        this.sopSubprocessOptions.set(response.data.filter(item => item.active === 1).map(item => ({
          label: item.subProcess,
          value: item.compiledId
        })));
      },
      error: (error: HttpErrorResponse) => {
        if (version === this.sopProcessVersion) this.sopError(error.error?.message || 'Unable to load subprocesses.');
      }
    });
  }

  onSopSubprocessChange(subprocessId: number | null): void {
    const version = ++this.sopSubprocessVersion;
    this.sopSubprocessId.set(subprocessId);
    this.sopActivityId.set(null);
    this.sopActivityOptions.set([]);
    const clientId = this.sopClientId();
    const processId = this.sopProcessId();
    if (!clientId || !processId || !subprocessId) return;
    this.sopHttp.get<SopApiResponse<SopActivity[]>>(`${this.sopApiUrl}/${clientId}/activities`, {
      params: {
        processId: String(processId),
        subProcessId: String(subprocessId),
        includeInactive: 'false'
      }
    }).pipe(takeUntilDestroyed(this.sopDestroyRef)).subscribe({
      next: response => {
        if (version !== this.sopSubprocessVersion || this.sopProcessId() !== processId || this.sopClientId() !== clientId) return;
        if (!response.success || !Array.isArray(response.data)) {
          this.sopError(response.message || 'Unable to load activities.');
          return;
        }
        this.sopActivityOptions.set(response.data.filter(item => item.active === 1).map(item => ({
          label: item.activityName,
          value: item.aid
        })));
      },
      error: (error: HttpErrorResponse) => {
        if (version === this.sopSubprocessVersion) this.sopError(error.error?.message || 'Unable to load activities.');
      }
    });
  }

  // ----------------------- SOP API OPERATIONS -----------------------
  private loadSOPs(clientId = this.clientId(), version = this.documentListVersion): void {
    if (clientId <= 0) return;
    this.isLoadingSOPs.set(true);
    this.sopHttp.get<SopApiResponse<SopServerRecord[]>>(`${this.sopApiUrl}/${clientId}/sops`, {
      params: { includeInactive: 'false' }
    }).pipe(
      takeUntilDestroyed(this.sopDestroyRef),
      finalize(() => { if (version === this.documentListVersion) this.isLoadingSOPs.set(false); })
    ).subscribe({
      next: response => {
        if (version !== this.documentListVersion || clientId !== this.clientId()) return;
        if (!response.success || !Array.isArray(response.data)) {
          this.sopError(response.message || 'Unable to load SOPs.');
          return;
        }
        this.sopDocuments.set(response.data.map(row => ({
          id: row.sopId ?? row.id ?? 0,
          clientName: row.clientName ?? this.clientName(),
          processName: row.processName ?? '-',
          subprocessName: row.subProcessName ?? '-',
          activityName: row.activityName ?? '-',
          fileName: row.sopName ?? row.fileName ?? '-',
          uploadedBy: row.uploadedBy ?? row.createdByName ?? row.userName ?? null,
          uploadedDate: row.uploadedDate ?? row.createdDate ?? ''
        })));
      },
      error: (error: HttpErrorResponse) => {
        if (version === this.documentListVersion) this.sopError(this.httpError(error, 'Unable to load SOPs.'));
      }
    });
  }

  onSopFileSelected(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const file = inputElement.files?.[0] ?? null;
    if (!file) {
      this.sopFile.set(null);
      return;
    }
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      this.sopFile.set(null);
      inputElement.value = '';
      this.sopError('Please select a PDF file.');
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      this.sopFile.set(null);
      inputElement.value = '';
      this.sopError('Maximum SOP request size is 100 MB.');
      return;
    }
    this.sopFile.set(file);
  }

  // SOP - Upload PDF
  addSOP(): void {
    if (this.isUploadingSOP()) return;

    const clientId = this.sopClientId();
    const processId = this.sopProcessId();
    const subProcessId = this.sopSubprocessId();
    const activityId = this.sopActivityId();
    const file = this.sopFile();

    // Validate required fields
    if (!clientId || clientId !== this.clientId()) {
      this.showMessage('warn', 'Client Required', 'Please select a client.');
      return;
    }

    if (!processId) {
      this.showMessage('warn', 'Process Required', 'Please select a process.');
      return;
    }

    if (!subProcessId) {
      this.showMessage('warn', 'Subprocess Required', 'Please select a subprocess.');
      return;
    }

    if (!activityId) {
      this.showMessage('warn', 'Activity Required', 'Please select an activity.');
      return;
    }

    if (!file) {
      this.showMessage('warn', 'SOP Required', 'Please select a SOP PDF.');
      return;
    }

    // Resolve selected dropdown names
    const processName = this.sopProcessOptions()
      .find(item => item.value === processId)?.label ?? '';

    const subProcessName = this.sopSubprocessOptions()
      .find(item => item.value === subProcessId)?.label ?? '';

    const activityName = this.sopActivityOptions()
      .find(item => item.value === activityId)?.label ?? '';

    // Prepare multipart/form-data payload
    const payload = new FormData();
    payload.append('Files', file, file.name);
    payload.append('ClientId', String(clientId));
    payload.append('ProcessId', String(processId));
    payload.append('SubProcessId', String(subProcessId));
    payload.append('ActivityId', String(activityId));
    payload.append('ProcessName', processName);
    payload.append('SubProcessName', subProcessName);
    payload.append('ActivityName', activityName);
    payload.append('Active', '1');

    const version = this.documentListVersion;
    this.isUploadingSOP.set(true);

    // Call Add SOP API
    this.sopHttp.post<SopApiResponse<unknown>>(this.sopEndpoint, payload).pipe(
      takeUntilDestroyed(this.sopDestroyRef),
      finalize(() => this.isUploadingSOP.set(false))
    ).subscribe({
      next: response => {
        if (version !== this.documentListVersion || clientId !== this.clientId()) return;

        if (!response?.success) {
          this.sopError(response?.message || 'Unable to upload SOP.');
          return;
        }

        this.sopFile.set(null);
        this.clearFileInput('sopFile');

        this.showMessage(
          'success',
          'SOP Added',
          response.message || 'SOP uploaded successfully.'
        );

        this.loadSOPs(clientId, version);
      },
      error: (error: HttpErrorResponse) => {
        this.sopError(this.httpError(error, 'Unable to upload SOP.'));
      }
    });
  }

  viewSOP(doc: SopDocument): void {
    this.viewServerPdf(`${this.sopEndpoint}/${doc.id}/file`, doc.id, 'SOP');
  }

  deleteSOP(doc: SopDocument): void {
    if (this.isDeletingSOP() || this.isUploadingSOP() || doc.id <= 0) return;
    this.confirmationService.confirm({
      header: 'Delete SOP',
      message: `Are you sure you want to delete "${doc.fileName}"?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'connect-dialog-delete',
      rejectButtonStyleClass: 'connect-dialog-cancel',
      accept: () => {
        const clientId = this.clientId();
        const version = this.documentListVersion;
        this.isDeletingSOP.set(true);
        this.sopHttp.delete<SopApiResponse<unknown>>(`${this.sopEndpoint}/${doc.id}`, {
          params: { clientId: String(clientId) }
        }).pipe(
          takeUntilDestroyed(this.sopDestroyRef),
          finalize(() => this.isDeletingSOP.set(false))
        ).subscribe({
          next: response => {
            if (version !== this.documentListVersion || clientId !== this.clientId()) return;
            if (!response?.success) {
              this.sopError(response?.message || 'Unable to delete SOP.');
              return;
            }
            this.showMessage('success', 'SOP Deleted', response.message || 'SOP deleted successfully.');
            this.loadSOPs(clientId, version);
          },
          error: (error: HttpErrorResponse) => this.sopError(this.httpError(error, 'Unable to delete SOP.'))
        });
      }
    });
  }

  async exportSOPExcel(): Promise<void> {
    const docs = this.filteredSopDocuments();
    if (!docs.length) {
      this.showMessage('warn', 'No Records', 'No SOP documents available to export.');
      return;
    }
    try {
      await this.sopExcelExport.export({
        fileName: `CONNECT_Client_SOP_${this.clientId()}.xlsx`,
        sheetName: 'SOP',
        columns: [
          { header: 'Client', key: 'clientName', width: 30 },
          { header: 'Process', key: 'processName', width: 30 },
          { header: 'Subprocess', key: 'subprocessName', width: 30 },
          { header: 'Activity', key: 'activityName', width: 35 },
          { header: 'SOP Name', key: 'fileName', width: 45 },
          { header: 'Uploaded By', key: 'uploadedBy', width: 25 },
          { header: 'Uploaded Date', key: 'uploadedDate', width: 25 }
        ],
        data: docs
      });
    } catch (error) {
      console.error('SOP Excel export failed:', error);
      this.sopError('Unable to export SOP list.');
    }
  }

  private sopError(detail: string): void {
    this.showMessage('error', 'SOP', detail);
  }

  // ----------------------- STEPPER NAVIGATION -----------------------
  goPrevious(): void {
    this.previous.emit();
  }

  completeStep(): void {
    this.finish.emit();
  }

  // ----------------------- NOTIFICATIONS -----------------------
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
