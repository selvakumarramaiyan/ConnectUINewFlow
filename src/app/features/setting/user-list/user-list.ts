import { Component, ViewChild, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService, MessageService } from 'primeng/api';
import { environment } from '../../../../environments/environment';
import { GlobalTable, GridActionEvent } from '../../../shared/components/global-table/global-table';

export interface UserRecord {
  user_ID: number;
  username: string;
  first_Name: string | null;
  last_Name: string | null;
  title: string | null;
  email: string | null;
  phone: string | null;
  reporting_manager: string | null;
  is_Manager: string | null;
  role_Id: number;
  roleName: string | null;
  active: boolean;
  location: string | null;
  [key: string]: any;
}

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [
    GlobalTable,
    ButtonModule,
    ToastModule,
    ConfirmDialogModule
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './user-list.html',
  styleUrl: './user-list.scss'
})

export class UserList {
  private readonly router = inject(Router);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);

  @ViewChild(GlobalTable) grid?: GlobalTable<UserRecord>;

  readonly endpoint = `${environment.apiBaseUrl.replace(/\/+$/, '')}/api/users`;

  addUser(): void {
    void this.router.navigateByUrl('/app/connect/setting/user-management/add');
  }

  // Handle API-defined action names
 onAction(event: GridActionEvent<Record<string, any>>): void {
  const user = event.row as UserRecord;

  switch (event.method) {
    case 'viewUser':
      this.viewUser(user);
      break;

    case 'editUser':
      this.editUser(user);
      break;

    case 'deleteUser':
      this.deleteUser(user);
      break;

    case 'resetPassword':
      this.resetPassword(user);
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

  viewUser(user: UserRecord): void {
    // Connect this to your user-details route when available
    this.messageService.add({
      severity: 'info',
      summary: 'View User',
      detail: `Selected user: ${user.username} (ID: ${user.user_ID})`,
      life: 3000
    });
  }

  editUser(user: UserRecord): void {
    void this.router.navigate([
      '/app/connect/setting/user-management',
      user.user_ID,
      'edit'
    ]);
  }

  deleteUser(user: UserRecord): void {
    this.confirmationService.confirm({
      header: 'Delete User',
      message: `Are you sure you want to delete ${user.first_Name ?? ''} ${user.last_Name ?? ''}?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        // Delete API endpoint has not been provided yet
        this.messageService.add({
          severity: 'warn',
          summary: 'Delete API Pending',
          detail: 'The delete endpoint must be integrated before this user can be deleted.',
          life: 3000
        });
      }
    });
  }

  resetPassword(user: UserRecord): void {
    this.messageService.add({
      severity: 'info',
      summary: 'Reset Password',
      detail: `Password reset action selected for ${user.username}.`,
      life: 3000
    });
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
