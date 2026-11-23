import {
  Component,
  DestroyRef,
  ViewChild,
  inject,
  signal
} from '@angular/core';

import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService, MessageService } from 'primeng/api';

import { environment } from '../../../../environments/environment';

import {
  GlobalTable,
  GridActionEvent
} from '../../../shared/components/global-table/global-table';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

export interface ClientRecord {
  id?: number;
  clientId?: number;
  clientID?: number;
  clientName?: string | null;
  clientType?: string | null;
  effectiveDate?: string | null;
  createdBy?: string | null;
  createdDate?: string | null;
  active?: boolean | number | null;
  [key: string]: any;
}

@Component({
  selector: 'app-client-list',
  standalone: true,
  imports: [
    GlobalTable,
    ButtonModule,
    ToastModule,
    ConfirmDialogModule
  ],
  providers: [
    ConfirmationService,
    MessageService
  ],
  templateUrl: './client-list.html',
  styleUrl: './client-list.scss'
})

export class ClientList {
  private readonly router = inject(Router);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  readonly isDeleting = signal(false);

  @ViewChild(GlobalTable)
  grid?: GlobalTable<ClientRecord>;

  readonly endpoint =
    `${environment.apiBaseUrl.replace(/\/+$/, '')}/api/Clients`;

  // Add Client
  addClient(): void {
    void this.router.navigateByUrl(
      '/app/connect/setting/client-management/add'
    );
  }

  // Handle actions returned by GlobalTable API
  onAction(event: GridActionEvent<Record<string, any>>): void {
    const client = event.row as ClientRecord;

    switch (event.method) {

      case 'viewClient':
        this.viewClient(client);
        break;

      case 'editClient':
        this.editClient(client);
        break;

      case 'deleteClient':
      case 'deactivateClient':
        this.deleteClient(client);
        break;

      case 'restoreClient':
        this.restoreClient(client);
        break;

      default:
        this.messageService.add({
          severity: 'warn',
          summary: 'Action Not Configured',
          detail: `No handler is configured for ${event.method}.`,
          life: 3000
        });
    }
  }

  private getClientId(client: ClientRecord): number | null {
    const id = client.clientId ?? client.clientID ?? client.id;

    return id !== undefined && Number.isSafeInteger(id) && id > 0
      ? id
      : null;
  }

  // View Client
  viewClient(client: ClientRecord): void {
    const id = this.getClientId(client);

    if (id === null) {
      this.showError('Client ID is missing.');
      return;
    }

    void this.router.navigate(
      ['/app/connect/setting/client-management', id, 'edit'],
      {
        queryParams: { mode: 'view' },
        state: { client }
      }
    );
  }

  // Edit Client
  editClient(client: ClientRecord): void {
    const id = this.getClientId(client);

    if (id === null) {
      this.showError('Client ID is missing.');
      return;
    }

    void this.router.navigate(
      ['/app/connect/setting/client-management', id, 'edit'],
      {
        state: { client }
      }
    );
  }

  // Delete / Deactivate Client
  deleteClient(client: ClientRecord): void {
    if (this.isDeleting()) return;

    const clientId = this.getClientId(client);

    if (clientId === null) {
      this.showError('Client ID is missing.');
      return;
    }

    this.confirmationService.confirm({
      header: 'Delete Client',
      message: `Are you sure you want to delete ${client.clientName ?? 'this client'}?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'connect-dialog-delete',
      rejectButtonStyleClass: 'connect-dialog-cancel',

      accept: () => {
        if (this.isDeleting()) return;

        this.isDeleting.set(true);

        this.http.delete<{
          success?: boolean;
          message?: string;
        } | null>(
          `${this.endpoint}/${encodeURIComponent(String(clientId))}`
        )
          .pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.isDeleting.set(false))
          )
          .subscribe({
            next: response => {
              // Supports 204 No Content and standard API response
              if (response?.success === false) {
                this.messageService.add({
                  severity: 'error',
                  summary: 'Delete Failed',
                  detail: response.message || 'Unable to delete client.',
                  life: 3000
                });
                return;
              }

              this.messageService.add({
                severity: 'success',
                summary: 'Client Deleted',
                detail: response?.message || 'Client deleted successfully.',
                life: 3000
              });

              // Refresh GlobalTable using the API
              this.grid?.reload();
            },

            error: (error: HttpErrorResponse) => {
              this.messageService.add({
                severity: 'error',
                summary: 'Delete Failed',
                detail: error.error?.message ||
                  'Unable to delete client. Please try again.',
                life: 3000
              });
            }
          });
      }
    });
  }

  // Restore Client
  restoreClient(client: ClientRecord): void {
    const id = this.getClientId(client);

    if (id === null) {
      this.showError('Client ID is missing.');
      return;
    }

    // Connect the restore endpoint when available.
    this.messageService.add({
      severity: 'info',
      summary: 'Restore Not Configured',
      detail: 'Client restore API integration is pending.',
      life: 3000
    });
  }

  // Export currently loaded API page
  async exportExcel(): Promise<void> {
    try {
      await this.grid?.exportExcel();
    } catch (error) {
      console.error('Client Excel export failed:', error);

      this.showError('Unable to export clients to Excel.');
    }
  }

  private showError(detail: string): void {
    this.messageService.add({
      severity: 'error',
      summary: 'Error',
      detail,
      life: 3000
    });
  }
}
