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
import { DocumentApiRecord, DocumentRow } from '../../../../core/interface/client/client-document.models';
import { GlobalTable, GridActionEvent } from '../../../../shared/components/global-table/global-table';

@Component({
  selector: 'app-document-other',
  standalone: true,
  imports: [GlobalTable, FormsModule, InputTextModule, ButtonModule, SelectModule],
  templateUrl: './document-other.html',
  styleUrl: './document-other.scss'
})
export class DocumentOther {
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

  private get otherEndpoint(): string {
    return `${environment.apiBaseUrl}/api/clients/${this.clientId()}/otherdocs`;
  }

  @ViewChild('otherGrid')
  otherGrid?: GlobalTable<DocumentApiRecord>;

  readonly otherGridEndpoint = computed(() => `${this.otherEndpoint}/grid`);

  readonly otherGridParams = {
    includeInactive: false,
  };

  onOtherDocumentAction(event: GridActionEvent<Record<string, any>>): void {
    const record = event.row as DocumentApiRecord;

    const documentId = record.odsId ?? record.otherDocId ?? 0;

    if (
      !Number.isSafeInteger(documentId) ||
      documentId <= 0 ||
      record.clientId !== this.clientId()
    ) {
      this.showMessage('error', 'Invalid Document', 'Unable to identify the selected document.');
      return;
    }

    const row = this.mapDocumentRow(record, 'OTHER');

    switch (event.method) {
      case 'viewOtherDocument':
        this.viewOtherDocument(row);
        break;

      case 'deleteOtherDocument':
        this.deleteOtherDocument(row);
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

  readonly isSavingOther = signal(false);

  readonly isDeletingOther = signal(false);

  readonly otherFiles = signal<File[]>([]);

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

  addOtherDocument(): void {
    const files = this.otherFiles();
    const clientId = this.clientId();
    if (this.isSavingOther() || clientId <= 0) return;
    if (!files.length) {
      this.showMessage('warn', 'Document Required', 'Please select a PDF document.');
      return;
    }
    const payload = new FormData();
    payload.append('clientId', String(clientId));
    files.forEach((file) => payload.append('files', file, file.name));
    const version = this.documentListVersion;
    this.isSavingOther.set(true);
    this.sopHttp
      .post<ApiResponse<unknown>>(this.otherEndpoint, payload)
      .pipe(
        takeUntilDestroyed(this.sopDestroyRef),
        finalize(() => this.isSavingOther.set(false)),
      )
      .subscribe({
        next: (response) => {
          if (version !== this.documentListVersion || clientId !== this.clientId()) return;
          if (!response?.success) {
            this.showMessage(
              'error',
              'Upload Failed',
              response?.message || 'Unable to upload document.',
            );
            return;
          }
          this.otherFiles.set([]);
          this.clearFileInput('otherFile');
          this.showMessage(
            'success',
            'Document Added',
            response.message || 'Document uploaded successfully.',
          );
          this.otherGrid?.page.set(1);
          this.otherGrid?.reload();
        },
        error: (error: HttpErrorResponse) =>
          this.showMessage(
            'error',
            'Upload Failed',
            this.httpError(error, 'Unable to upload document.'),
          ),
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
        this.sopHttp
          .delete<ApiResponse<unknown>>(`${this.otherEndpoint}/${row.id}`)
          .pipe(
            takeUntilDestroyed(this.sopDestroyRef),
            finalize(() => this.isDeletingOther.set(false)),
          )
          .subscribe({
            next: (response) => {
              if (version !== this.documentListVersion || clientId !== this.clientId()) return;
              if (!response?.success) {
                this.showMessage(
                  'error',
                  'Delete Failed',
                  response?.message || 'Unable to delete document.',
                );
                return;
              }
              this.showMessage(
                'success',
                'Document Deleted',
                response.message || 'Document deleted successfully.',
              );
              const grid = this.otherGrid;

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
                this.httpError(error, 'Unable to delete document.'),
              ),
          });
      },
    });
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
    this.otherFiles.set(files);
  }

  constructor() {
    effect(() => {
      this.clientId();
      untracked(() => {
        ++this.documentListVersion;
        this.otherFiles.set([]);
      });
    });
  }
}
