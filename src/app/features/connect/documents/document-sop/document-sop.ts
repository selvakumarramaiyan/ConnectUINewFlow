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
import { SopActivity, SopDocument, SopOption, SopProcess, SopServerRecord, SopSubprocess } from '../../../../core/interface/client/client-document.models';
import { GlobalTable, GridActionEvent } from '../../../../shared/components/global-table/global-table';

@Component({
  selector: 'app-document-sop',
  standalone: true,
  imports: [GlobalTable, FormsModule, InputTextModule, ButtonModule, SelectModule],
  templateUrl: './document-sop.html',
  styleUrl: './document-sop.scss'
})
export class DocumentSop {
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

  private get sopEndpoint(): string {
    return `${environment.apiBaseUrl}/api/clients/${this.clientId()}/sops`;
  }

  @ViewChild('sopGrid')
  sopGrid?: GlobalTable<SopServerRecord>;

  readonly sopGridEndpoint = computed(() => `${this.sopEndpoint}/grid`);

  readonly sopGridParams = {
    includeInactive: false,
  };

  onSopAction(event: GridActionEvent<Record<string, any>>): void {
    const record = event.row as SopServerRecord;

    const sopId = record.sopId ?? record.id ?? 0;

    if (!Number.isSafeInteger(sopId) || sopId <= 0 || record.clientId !== this.clientId()) {
      this.showMessage('error', 'Invalid SOP', 'Unable to identify the SOP document.');
      return;
    }

    const doc: SopDocument = {
      id: sopId,
      clientName: record.clientName ?? this.clientName(),
      processName: record.processName ?? '-',
      subprocessName: record.subProcessName ?? '-',
      activityName: record.activityName ?? '-',
      fileName: record.sopName ?? record.fileName ?? '-',
      uploadedBy: record.uploadedBy ?? record.createdByName ?? record.userName ?? null,
      uploadedDate: record.uploadedDate ?? record.createdDate ?? '',
    };

    switch (event.method) {
      case 'viewSOP':
        this.viewSOP(doc);
        break;

      case 'deleteSOP':
        this.deleteSOP(doc);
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

  private documentListVersion = 0;

  readonly isDeletingSOP = signal(false);

  private readonly sopApiUrl = `${environment.apiBaseUrl}/api/Clients`;

  private sopRequestVersion = 0;

  private sopProcessVersion = 0;

  private sopSubprocessVersion = 0;

  readonly sopClientId = signal<number | null>(null);

  readonly sopProcessId = signal<number | null>(null);

  readonly sopSubprocessId = signal<number | null>(null);

  readonly sopActivityId = signal<number | null>(null);
  readonly sopDescription = signal('');
  readonly sopFiles = signal<File[]>([]);

  readonly isUploadingSOP = signal(false);

  readonly sopProcessOptions = signal<SopOption[]>([]);

  private readonly sopProcesses = signal<SopProcess[]>([]);

  readonly sopSubprocessOptions = signal<SopOption[]>([]);

  readonly sopActivityOptions = signal<SopOption[]>([]);

  readonly sopClientOptions = computed<SopOption[]>(() =>
    this.clientId() > 0 ? [{ label: this.clientName(), value: this.clientId() }] : [],
  );

  onSopClientChange(clientId: number | null): void {
    const version = ++this.sopRequestVersion;
    ++this.sopProcessVersion;
    ++this.sopSubprocessVersion;
    this.sopClientId.set(clientId);
    this.sopProcessId.set(null);
    this.sopSubprocessId.set(null);
    this.sopActivityId.set(null);
    this.sopProcesses.set([]);
    this.sopProcessOptions.set([]);
    this.sopSubprocessOptions.set([]);
    this.sopActivityOptions.set([]);
    if (!clientId || clientId !== this.clientId()) return;
    this.sopHttp
      .get<ApiResponse<SopProcess[]>>(`${this.sopApiUrl}/${clientId}/processes`, {
        params: { includeInactive: 'false' },
      })
      .pipe(takeUntilDestroyed(this.sopDestroyRef))
      .subscribe({
        next: (response) => {
          if (version !== this.sopRequestVersion) return;
          if (!response.success || !Array.isArray(response.data)) {
            this.sopError(response.message || 'Unable to load processes.');
            return;
          }
          this.sopProcesses.set(response.data);
          this.sopProcessOptions.set(
            response.data
              .filter((item) => item.active === 1)
              .map((item) => ({
                label: item.process,
                value: item.compiledId,
              })),
          );
        },
        error: (error: HttpErrorResponse) => {
          if (version === this.sopRequestVersion)
            this.sopError(error.error?.message || 'Unable to load processes.');
        },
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

    const selectedProcess = this.sopProcesses().find((item) => item.compiledId === processId);

    const parentId = selectedProcess?.psid;

    if (parentId == null || !Number.isSafeInteger(parentId) || parentId <= 0) {
      this.sopError('Invalid Process ID.');
      return;
    }

    this.sopHttp
      .get<ApiResponse<SopSubprocess[]>>(`${this.sopApiUrl}/${clientId}/subprocesses`, {
        params: {
          parentId: String(parentId),
          includeInactive: 'false',
        },
      })
      .pipe(takeUntilDestroyed(this.sopDestroyRef))
      .subscribe({
        next: (response) => {
          if (version !== this.sopProcessVersion || this.sopClientId() !== clientId) return;

          if (!response.success || !Array.isArray(response.data)) {
            this.sopError(response.message || 'Unable to load subprocesses.');
            return;
          }

          this.sopSubprocessOptions.set(
            response.data
              .filter((item) => item.active === 1)
              .map((item) => ({
                label: item.subProcess,
                value: item.compiledId,
              })),
          );
        },
        error: (error: HttpErrorResponse) => {
          if (version === this.sopProcessVersion) {
            this.sopError(error.error?.message || 'Unable to load subprocesses.');
          }
        },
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
    this.sopHttp
      .get<ApiResponse<SopActivity[]>>(`${this.sopApiUrl}/${clientId}/activities`, {
        params: {
          processId: String(processId),
          subProcessId: String(subprocessId),
          includeInactive: 'false',
        },
      })
      .pipe(takeUntilDestroyed(this.sopDestroyRef))
      .subscribe({
        next: (response) => {
          if (
            version !== this.sopSubprocessVersion ||
            this.sopProcessId() !== processId ||
            this.sopClientId() !== clientId
          )
            return;
          if (!response.success || !Array.isArray(response.data)) {
            this.sopError(response.message || 'Unable to load activities.');
            return;
          }
          this.sopActivityOptions.set(
            response.data
              .filter((item) => item.active === 1)
              .map((item) => ({
                label: item.activityName,
                value: item.aid,
              })),
          );
        },
        error: (error: HttpErrorResponse) => {
          if (version === this.sopSubprocessVersion)
            this.sopError(error.error?.message || 'Unable to load activities.');
        },
      });
  }

  onSopFileSelected(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const files = Array.from(inputElement.files ?? []);
    inputElement.value = '';
    if (!files.length) return;

    if (
      files.some(
        (file) =>
          !file.name.toLowerCase().endsWith('.pdf') ||
          (file.type && file.type !== 'application/pdf'),
      )
    ) {
      this.sopError('Only PDF files are allowed.');
      return;
    }
    const maximumRequestSize = 100 * 1024 * 1024;
    if (files.reduce((sum, file) => sum + file.size, 0) > maximumRequestSize) {
      this.sopError('Maximum total SOP upload size is 100 MB.');
      return;
    }
    this.sopFiles.set(files);
  }

  addSOP(): void {
    if (this.isUploadingSOP()) return;

    const clientId = this.sopClientId();
    const processId = this.sopProcessId();
    const subProcessId = this.sopSubprocessId();
    const activityId = this.sopActivityId();
    const files = this.sopFiles();

    // Validate required fields
    if (!clientId || clientId !== this.clientId()) {
      this.showMessage('warn', 'Client Required', 'Please select a client.');
      return;
    }

    if (!processId) {
      this.showMessage('warn', 'Process Required', 'Please select a process.');
      return;
    }
    const selectedProcess = this.sopProcesses().find((item) => item.compiledId === processId);

    const processPsid = selectedProcess?.psid;

    if (processPsid == null || !Number.isSafeInteger(processPsid) || processPsid <= 0) {
      this.showMessage('warn', 'Invalid Process', 'Please select a valid process.');
      return;
    }
    if (!subProcessId) {
      this.showMessage('warn', 'Subprocess Required', 'Please select a subprocess.');
      return;
    }

    if (!files.length) {
      this.showMessage('warn', 'SOP Required', 'Please select a SOP PDF.');
      return;
    }

    // Resolve selected dropdown names
    const processName =
      this.sopProcessOptions().find((item) => item.value === processId)?.label ?? '';

    const subProcessName =
      this.sopSubprocessOptions().find((item) => item.value === subProcessId)?.label ?? '';

    const activityName =
      this.sopActivityOptions().find((item) => item.value === activityId)?.label ?? '';

    // Prepare multipart/form-data payload
    const payload = new FormData();
    files.forEach(file => payload.append('Files', file, file.name));
    payload.append('ClientId', String(clientId));
    payload.append('ProcessId', String(processPsid));
    payload.append('SubProcessId', String(subProcessId));
    if (activityId !== null && activityId > 0) {
      payload.append('ActivityId', String(activityId));
    }
    payload.append('ProcessName', processName);
    payload.append('SubProcessName', subProcessName);
    payload.append('ActivityName', activityId ? activityName : '');
    payload.append('Description', this.sopDescription().trim());
    payload.append('Active', '1');

    const version = this.documentListVersion;
    this.isUploadingSOP.set(true);

    // Call Add SOP API
    this.sopHttp
      .post<ApiResponse<unknown>>(this.sopEndpoint, payload)
      .pipe(
        takeUntilDestroyed(this.sopDestroyRef),
        finalize(() => this.isUploadingSOP.set(false)),
      )
      .subscribe({
        next: (response) => {
          if (version !== this.documentListVersion || clientId !== this.clientId()) return;

          if (!response?.success) {
            this.sopError(response?.message || 'Unable to upload SOP.');
            return;
          }

          this.onSopProcessChange(null);
          this.sopDescription.set('');
          this.sopFiles.set([]);
          this.clearFileInput('sopFile');

          this.showMessage(
            'success',
            'SOP Added',
            response.message || 'SOP uploaded successfully.',
          );

          this.sopGrid?.page.set(1);
          this.sopGrid?.reload();
        },
        error: (error: HttpErrorResponse) => {
          this.sopError(this.httpError(error, 'Unable to upload SOP.'));
        },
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
        this.sopHttp
          .delete<ApiResponse<unknown>>(`${this.sopEndpoint}/${doc.id}`)
          .pipe(
            takeUntilDestroyed(this.sopDestroyRef),
            finalize(() => this.isDeletingSOP.set(false)),
          )
          .subscribe({
            next: (response) => {
              if (version !== this.documentListVersion || clientId !== this.clientId()) return;
              if (!response?.success) {
                this.sopError(response?.message || 'Unable to delete SOP.');
                return;
              }
              this.showMessage(
                'success',
                'SOP Deleted',
                response.message || 'SOP deleted successfully.',
              );
              const grid = this.sopGrid;

              if (grid) {
                if (grid.rows().length === 1 && grid.page() > 1) {
                  grid.page.set(grid.page() - 1);
                }

                grid.reload();
              }
            },
            error: (error: HttpErrorResponse) =>
              this.sopError(this.httpError(error, 'Unable to delete SOP.')),
          });
      },
    });
  }

  private sopError(detail: string): void {
    this.showMessage('error', 'SOP', detail);
  }

  private viewServerPdf(url: string, id: number, category: string): void {
    if (!Number.isSafeInteger(id) || id <= 0) return;
    const tab = window.open('', '_blank');
    this.sopHttp
      .get(url, { responseType: 'blob' })
      .pipe(takeUntilDestroyed(this.sopDestroyRef))
      .subscribe({
        next: (blob: Blob) => {
          if (!blob.size || !tab || tab.closed) {
            tab?.close();
            this.showMessage(
              'warn',
              'View Unavailable',
              !blob.size ? 'PDF is empty.' : 'Please allow pop-ups to view the PDF.',
            );
            return;
          }
          const fileUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
          tab.location.href = fileUrl;
          setTimeout(() => URL.revokeObjectURL(fileUrl), 60000);
        },
        error: (error: HttpErrorResponse) => {
          tab?.close();
          this.showMessage(
            'error',
            `${category} View Failed`,
            this.httpError(error, 'Unable to load PDF.'),
          );
        },
      });
  }

  private clearFileInput(id: string): void {
    const inputElement = document.getElementById(id) as HTMLInputElement | null;
    if (inputElement) inputElement.value = '';
  }

  constructor() {
    effect(() => {
      const id = this.clientId();
      untracked(() => {
        ++this.documentListVersion;
        if (id !== this.sopClientId()) this.onSopClientChange(id > 0 ? id : null);
        this.sopFiles.set([]);
      });
    });
  }
}
