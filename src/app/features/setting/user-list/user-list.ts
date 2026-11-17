
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TableModule } from 'primeng/table';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService, MessageService } from 'primeng/api';
import { UserDataStore, UserRecord } from '../user-data.store';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [
    TableModule,
    InputTextModule,
    ButtonModule,
    TagModule,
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

  readonly store = inject(UserDataStore);

  readonly searchFields = [
    'userId',
    'employeeId',
    'firstName',
    'lastName',
    'designation',
    'email',
    'phone',
    'reportingManager',
    'location',
    'role'
  ];

  addUser(): void {
    void this.router.navigateByUrl('/app/connect/setting/user-management/add');
  }

  editUser(user: UserRecord): void {
    void this.router.navigate([
      '/app/connect/setting/user-management',
      user.id,
      'edit'
    ]);
  }

  deleteUser(user: UserRecord): void {
    this.confirmationService.confirm({
      header: 'Delete User',
      message: `Are you sure you want to delete ${user.firstName} ${user.lastName}?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.store.delete(user.id);
        this.messageService.add({
          severity: 'success',
          summary: 'Deleted',
          detail: 'User deleted from demo data.',
          life: 3000
        });
      }
    });
  }
}
