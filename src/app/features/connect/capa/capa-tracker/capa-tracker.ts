import { Component, DestroyRef, ViewChild, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService, MessageService } from 'primeng/api';
import { environment } from '../../../../../environments/environment';
import { GlobalTable, GridActionEvent, DropdownResolver } from '../../../../shared/components/global-table/global-table';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { TooltipModule } from 'primeng/tooltip';

export interface CapaRecord {
  capaId: number;
  [key: string]: any;
}

@Component({
  selector: 'app-capa-tracker',
  standalone: true,
  imports: [
    GlobalTable,
    ButtonModule,
    ToastModule,
    ConfirmDialogModule,
    TooltipModule
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './capa-tracker.html',
  styleUrl: './capa-tracker.scss',
})

export class CapaTracker {
  private readonly router = inject(Router);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  readonly isDeleting = signal(false);

  @ViewChild(GlobalTable) grid?: GlobalTable<CapaRecord>;

  readonly endpoint = `${environment.apiBaseUrl}/api/CAPALog/grid`;

  readonly dropdownResolvers: Record<string, DropdownResolver> = {
    getCAPAStatusList: () => this.getStatusList()
  };

  getStatusList() {
    return [
      { value: '', label: 'All Statuses' },
      { value: 'Open', label: 'Open' },
      { value: 'Waiting for Clarification', label: 'Waiting for Clarification' },
      { value: 'Closed', label: 'Closed' }
    ];
  }

  onAction(event: GridActionEvent<Record<string, any>>): void {
    const row = event.row as CapaRecord;

    switch (event.method) {
      case 'viewCapa':
        this.viewCapa(row);
        break;

      case 'editCapa':
        this.editCapa(row);
        break;

      // case 'deleteUser':
      //   this.deleteUser(user);
      //   break;

      default:
        this.messageService.add({
          severity: 'warn',
          summary: 'Action Not Configured',
          detail: `No handler is configured for ${event.method}.`,
          life: 2000
        });
    }
  }

  // CAPA Add
  addCapa(): void {
    void this.router.navigate(
      ['/app/connect/capa-tracker/add-update'],
      { queryParams: { mode: 'add' } }
    );
  }

  // CAPA Edit
  editCapa(row: CapaRecord): void {
    const id = this.getCapaId(row);
    if (id === null) return;

    void this.router.navigate(
      ['/app/connect/capa-tracker/add-update'],
      {
        queryParams: { mode: 'edit', id },
        state: { capaData: { ...row } }
      }
    );
  }

  // CAPA View
  viewCapa(row: CapaRecord): void {
    const id = this.getCapaId(row);
    if (id === null) return;

    void this.router.navigate(
      ['/app/connect/capa-tracker/add-update'],
      {
        queryParams: { mode: 'view', id },
        state: { capaData: { ...row } }
      }
    );
  }

  // Adjust the ID property to match your CAPA grid API response
  private getCapaId(row: CapaRecord): number | null {
    const id = Number(row['capaId'] ?? row['id']);

    if (!Number.isSafeInteger(id) || id <= 0) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Invalid CAPA',
        detail: 'CAPA record ID is unavailable.'
      });
      return null;
    }

    return id;
  }

  async exportExcel(): Promise<void> {
    try {
      await this.grid?.exportExcel();
    } catch (error) {
      console.error('Excel export failed:', error);

      this.messageService.add({
        severity: 'error',
        summary: 'Export Failed',
        detail: 'Unable to export users to Excel.',
        life: 2000
      });
    }
  }
}
