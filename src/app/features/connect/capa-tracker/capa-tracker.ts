import { Component, DestroyRef, ViewChild, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService, MessageService } from 'primeng/api';
import { environment } from '../../../../environments/environment';
import { GlobalTable, GridActionEvent , DropdownResolver } from '../../../shared/components/global-table/global-table';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { TooltipModule } from 'primeng/tooltip';


export interface CapaRecord {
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
  
    readonly endpoint = `${environment.apiBaseUrl.replace(/\/+$/, '')}/api/CAPALog/grid`;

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
        const user = event.row as CapaRecord;
    
        switch (event.method) {
          // case 'viewUser':
          //   //this.viewUser(user);
          //   break;
    
          // case 'editUser':
          //  // this.editUser(user);
          //   break;
    
          // case 'deleteUser':
          //   this.deleteUser(user);
          //   break;
    
          // case 'deactivateUser':
          //   this.deleteUser(user);
          //   break;
    
          // case 'resetPassword':
          //   this.resetPassword(user);
          //   break;
    
          default:
            this.messageService.add({
              severity: 'warn',
              summary: 'Action Not Configured',
              detail: `No handler is configured for ${event.method}.`,
              life: 3000
            });
        }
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
        life: 3000
      });
    }
  }
}
