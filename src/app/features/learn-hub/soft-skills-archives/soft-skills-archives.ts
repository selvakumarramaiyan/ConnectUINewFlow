import { Component, DestroyRef, ViewChild, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { Table, TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService, MessageService } from 'primeng/api';
import { SoftSkillsArchive } from '../../../core/interface/soft-skills-archives.models';
import { SoftSkillsService } from '../../../core/services/soft-skills.service';
import { ExcelExportService } from '../../../core/downloads/excel-export.service';
import { GlobalTable, GridActionEvent } from '../../../shared/components/global-table/global-table';

@Component({
  selector: 'app-soft-skills-archives',
  standalone: true,
 imports: [
  GlobalTable,
  ButtonModule,
  ToastModule,
  ConfirmDialogModule
],
  providers: [ConfirmationService, MessageService],
  templateUrl: './soft-skills-archives.html',
  styleUrl: './soft-skills-archives.scss'
})

export class SoftSkillsArchives {
  private readonly api = inject(SoftSkillsService);
  private readonly messages = inject(MessageService);
  private readonly confirmations = inject(ConfirmationService);
  private readonly destroyRef = inject(DestroyRef);

// ==================== GLOBAL TABLE ====================

@ViewChild('archiveGrid')
archiveGrid?: GlobalTable<SoftSkillsArchive>;

readonly gridEndpoint = this.api.getArchivesGridEndpoint();

  readonly isDeleting = signal(false);
  readonly busyFileId = signal<number | null>(null);
  private readonly router = inject(Router);

  // Change this constant if your application uses a different route.
  private readonly listRoute = '/app/learn-hub/soft-skills/archives';

  // ==================== GLOBAL TABLE ACTIONS ====================

onAction(event: GridActionEvent<Record<string, any>>): void {
  const row = event.row as SoftSkillsArchive;

  switch (event.method) {
    case 'viewArchiveFile':
      if (row.hasFile) {
        this.viewPdf(row);
      }
      break;

    case 'editArchive':
      void this.router.navigate(
        [`${this.listRoute}/add-update`],
        {
          queryParams: {
            mode: 'edit',
            downId: row.downId
          }
        }
      );
      break;

    case 'deleteArchive':
      this.deleteArchive(row);
      break;

    case 'downloadArchiveFile':
      if (row.hasFile) {
        this.downloadPdf(row);
      }
      break;
  }
}

  addArchive(): void {
    void this.router.navigate([`${this.listRoute}/add-update`], { queryParams: { mode: 'add' } });
  }

  deleteArchive(row: SoftSkillsArchive): void {
    if (this.isDeleting()) return;
    this.confirmations.confirm({
      header: 'Delete Confirmation',
      message: `Delete archive "${row.subjectName || row.fileName}"?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.isDeleting.set(true);
        this.api.deleteArchive(row.downId).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.isDeleting.set(false))).subscribe({
          next: response => {
            const message = this.api.archiveErrorMessage(response, 'Unable to delete archive.');
            if (message) { this.messages.add({ severity: 'error', summary: 'Delete Failed', detail: message }); return; }
            this.messages.add({ severity: 'success', summary: 'Deleted', detail: 'Archive deleted successfully.' });
            this.archiveGrid?.refresh();
          },
          error: error => this.notifyError('Delete Failed', error)
        });
      }
    });
  }

  viewPdf(row: SoftSkillsArchive): void {
    if (this.busyFileId() !== null) return;
    const tab = window.open('', '_blank'); // Open synchronously to avoid popup blocking.
    if (!tab) { this.messages.add({ severity: 'warn', summary: 'Popup Blocked', detail: 'Allow popups to view this PDF.' }); return; }
    this.busyFileId.set(row.downId);
    this.api.getArchiveFile(row.downId).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.busyFileId.set(null))).subscribe({
      next: blob => {
        if (!blob.size) { tab.close(); this.messages.add({ severity: 'warn', summary: 'No PDF', detail: 'This archive has no PDF file.' }); return; }
        const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
        tab.location.href = url;
        // Keep the object URL alive for browser PDF viewers; revoke when leaving the page.
        this.destroyRef.onDestroy(() => URL.revokeObjectURL(url));
      },
      error: error => { tab.close(); this.notifyError('Unable to view PDF', error); }
    });
  }

  downloadPdf(row: SoftSkillsArchive): void {
    if (this.busyFileId() !== null) return;
    this.busyFileId.set(row.downId);
    this.api.getArchiveFile(row.downId, true).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.busyFileId.set(null))).subscribe({
      next: blob => {
        if (!blob.size) { this.messages.add({ severity: 'warn', summary: 'No PDF', detail: 'This archive has no downloadable PDF.' }); return; }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = row.fileName?.toLowerCase().endsWith('.pdf') ? row.fileName : `${row.fileName || 'archive'}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      error: error => this.notifyError('Unable to download PDF', error)
    });
  }

  private notifyError(summary: string, error: unknown): void {
    const detail = error instanceof HttpErrorResponse
      ? (typeof error.error?.message === 'string' ? error.error.message : error.message)
      : error instanceof Error ? error.message : 'Please try again.';
    this.messages.add({ severity: 'error', summary, detail, life: 5000 });
  }



}


