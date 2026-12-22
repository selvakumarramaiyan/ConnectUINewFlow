import { Component, DestroyRef, ViewChild, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ConfirmationService, MessageService } from 'primeng/api';
import { DocumentApiRecord, DocumentRow } from '../../../../core/interface/client/client-document.models';
import { GlobalTable, GridActionEvent } from '../../../../shared/components/global-table/global-table';
import { ClientDocumentApiService, DocumentKind } from '../../../../core/services/client-document-api.service';

@Component({
  selector: 'app-document-msa',
  standalone: true,
  imports: [GlobalTable, FormsModule, InputTextModule, ButtonModule, SelectModule],
  templateUrl: './document-msa.html',
  styleUrl: './document-msa.scss'
})

export class DocumentMsa {
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly documentApi = inject(ClientDocumentApiService);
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

  private get msaEndpoint(): string {
    return this.documentApi.endpoint(this.clientId(), 'msas');
  }

  @ViewChild('msaGrid')
  msaGrid?: GlobalTable<DocumentApiRecord>;
  readonly msaGridEndpoint = computed(
    () => this.documentApi.gridEndpoint(this.clientId(), 'msas'),
  );
  readonly msaGridParams = {
    includeInactive: false,
  };

  // Grid actions
  onMsaAction(event: GridActionEvent<Record<string, any>>): void {
    const record = event.row as DocumentApiRecord;

    if (!record.msaId || record.msaId <= 0) {
      this.showMessage('error', 'Invalid MSA', 'Unable to identify the MSA document.');
      return;
    }

    const row = this.mapDocumentRow(record, 'MSA');

    switch (event.method) {
      case 'viewMSA':
        this.viewMSA(row);
        break;

      case 'deleteMSA':
        this.deleteMSA(row);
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
  readonly isLoadingMSAs = signal(false);
  readonly isSavingMSA = signal(false);
  readonly isDeletingMSA = signal(false);
  readonly msaRecords = signal<DocumentRow[]>([]);
  readonly msaFiles = signal<File[]>([]);
  readonly msaSearch = signal('');

  private mapDocumentRow(record: DocumentApiRecord, category: 'MSA' | 'OTHER'): DocumentRow {
    return {
      id: category === 'MSA' ? (record.msaId ?? 0) : (record.odsId ?? record.otherDocId ?? 0),
      clientName: record.clientName ?? this.clientName(),
      fileName:
        category === 'MSA'
          ? (record.msaName ?? record.fileName ?? record.originalFileName ?? '-')
          : (record.otherDocsName ??
            record.odsName ??
            record.otherDocName ??
            record.fileName ??
            record.originalFileName ??
            '-'),
      createdBy: record.createdByName ?? record.userName ?? record.createdBy ?? '-',
      createdDate: record.createdDate ?? '',
    };
  }

  // MSA CRUD
  addMSA(): void {
    const files = this.msaFiles();
    const clientId = this.clientId();
    if (this.isSavingMSA() || clientId <= 0) return;
    if (!files.length) {
      this.showMessage('warn', 'MSA Required', 'Please select an MSA PDF.');
      return;
    }
    const payload = new FormData();
    payload.append('clientId', String(clientId));
    files.forEach((file) => payload.append('files', file, file.name));
    const version = this.documentListVersion;
    this.isSavingMSA.set(true);
    this.documentApi.addDocument(clientId, 'msas', payload)
      .pipe(
        takeUntilDestroyed(this.sopDestroyRef),
        finalize(() => this.isSavingMSA.set(false)),
      )
      .subscribe({
        next: (response) => {
          if (clientId !== this.clientId() || version !== this.documentListVersion) return;
          if (!response?.success) {
            this.showMessage(
              'error',
              'MSA Upload Failed',
              response?.message || 'Unable to upload MSA.',
            );
            return;
          }
          this.msaFiles.set([]);
          this.clearFileInput('msaFile');
          this.showMessage(
            'success',
            'MSA Added',
            response.message || 'MSA uploaded successfully.',
          );
          this.msaGrid?.page.set(1);
          this.msaGrid?.reload();
        },
        error: (error: HttpErrorResponse) =>
          this.showMessage(
            'error',
            'MSA Upload Failed',
            this.httpError(error, 'Unable to upload MSA.'),
          ),
      });
  }

  viewMSA(row: DocumentRow): void {
    this.viewServerPdf(row.id, 'msas', 'MSA');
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
        this.documentApi.deleteDocument(this.clientId(), 'msas', row.id)
          .pipe(
            takeUntilDestroyed(this.sopDestroyRef),
            finalize(() => this.isDeletingMSA.set(false)),
          )
          .subscribe({
            next: (response) => {
              if (version !== this.documentListVersion || clientId !== this.clientId()) return;
              if (!response?.success) {
                this.showMessage(
                  'error',
                  'Delete Failed',
                  response?.message || 'Unable to delete MSA.',
                );
                return;
              }
              this.showMessage(
                'success',
                'MSA Deleted',
                response.message || 'MSA deleted successfully.',
              );
              const grid = this.msaGrid;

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
                this.httpError(error, 'Unable to delete MSA.'),
              ),
          });
      },
    });
  }

  // PDF helpers
  private viewServerPdf(id: number, kind: DocumentKind, category: string): void {
    if (!Number.isSafeInteger(id) || id <= 0) return;
    const tab = window.open('', '_blank');
    this.documentApi.getPdf(this.clientId(), kind, id)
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

  // File selection and validation
  // PDF file selection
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
    this.msaFiles.set(files);
  }

  constructor() {
    effect(() => {
      this.clientId();
      untracked(() => {
        ++this.documentListVersion;
        this.msaFiles.set([]);
      });
    });
  }
}
