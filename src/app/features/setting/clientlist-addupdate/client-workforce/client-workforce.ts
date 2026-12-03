
import { Component, computed, input, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';

interface DropdownOption {
  label: string;
  value: number;
}

export interface WorkforceAssignment {
  id: number;
  userId: number;
  userName: string;
  processId: number;
  processName: string;
  reportingManagerId: number;
  reportingManagerName: string;
}

@Component({
  selector: 'app-client-workforce',
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    InputTextModule,
    SelectModule,
    ConfirmDialogModule,
    ToastModule, ButtonModule
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './client-workforce.html'
})
export class ClientWorkforce {
  // Inputs
  readonly clientId = input<number>(0);
  readonly clientName = input<string>('');
  readonly readOnly = input<boolean>(false);

  // Sample Dropdown Data
  readonly userOptions = signal<DropdownOption[]>([
    { label: 'John Smith', value: 101 },
    { label: 'David Wilson', value: 102 },
    { label: 'Michael Johnson', value: 103 },
    { label: 'Sarah Thomas', value: 104 },
    { label: 'Robert James', value: 105 }
  ]);

  readonly processOptions = signal<DropdownOption[]>([
    { label: 'Claims Processing', value: 201 },
    { label: 'Benefits Administration', value: 202 },
    { label: 'Payroll Processing', value: 203 },
    { label: 'Employee Onboarding', value: 204 }
  ]);

  readonly managerOptions = signal<DropdownOption[]>([
    { label: 'James Anderson', value: 301 },
    { label: 'William Brown', value: 302 },
    { label: 'Emily Davis', value: 303 }
  ]);

  // Form State
  readonly selectedUser = signal<number | null>(null);
  readonly selectedProcess = signal<number | null>(null);
  readonly selectedManager = signal<number | null>(null);
  readonly searchText = signal('');

  // Sample Table Data

  // Sample Workforce Table Data
  readonly assignments = signal<WorkforceAssignment[]>([
    {
      id: 1,
      userId: 101,
      userName: 'John Smith',
      processId: 201,
      processName: 'Claims Processing',
      reportingManagerId: 301,
      reportingManagerName: 'James Anderson'
    },
    {
      id: 2,
      userId: 102,
      userName: 'David Wilson',
      processId: 202,
      processName: 'Benefits Administration',
      reportingManagerId: 302,
      reportingManagerName: 'William Brown'
    }
  ]);


  // Filter Table
  readonly filteredAssignments = computed(() => {
    const search = this.searchText().trim().toLowerCase();

    if (!search) return this.assignments();

    return this.assignments().filter(item =>
      [
        item.userName,
        item.processName,
        item.reportingManagerName
      ].some(value => value.toLowerCase().includes(search))
    );
  });

  constructor(
    private readonly confirmationService: ConfirmationService,
    private readonly messageService: MessageService
  ) { }

  // Add Workforce Assignment
  addAssignment(): void {
    if (this.readOnly()) return;

    const userId = this.selectedUser();
    const processId = this.selectedProcess();
    const managerId = this.selectedManager();

    if (userId === null || processId === null || managerId === null) {
      this.showMessage('warn', 'Validation Required', 'Please select User, Process and Reporting Manager.');
      return;
    }

    const exists = this.assignments().some(item =>
      item.userId === userId &&
      item.processId === processId &&
      item.reportingManagerId === managerId
    );

    if (exists) {
      this.showMessage('warn', 'Duplicate Assignment', 'This workforce assignment already exists.');
      return;
    }

    const user = this.userOptions().find(item => item.value === userId);
    const process = this.processOptions().find(item => item.value === processId);
    const manager = this.managerOptions().find(item => item.value === managerId);

    if (!user || !process || !manager) return;

    const nextId = Math.max(0, ...this.assignments().map(item => item.id)) + 1;

    const assignment: WorkforceAssignment = {
      id: nextId,
      userId,
      userName: user.label,
      processId,
      processName: process.label,
      reportingManagerId: managerId,
      reportingManagerName: manager.label
    };

    this.assignments.update(items => [assignment, ...items]);
    this.clearForm();
    this.showMessage('success', 'Success', 'Workforce assignment added successfully.');
  }

  // Delete Workforce Assignment
  deleteAssignment(row: WorkforceAssignment): void {
    if (this.readOnly()) return;

    this.confirmationService.confirm({
      header: 'Delete Assignment',
      message: `Are you sure you want to delete the assignment for "${row.userName}"?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'connect-dialog-delete',
      rejectButtonStyleClass: 'connect-dialog-cancel',
      accept: () => {
        this.assignments.update(items => items.filter(item => item.id !== row.id));
        this.showMessage('success', 'Deleted', 'Workforce assignment deleted successfully.');
      }
    });
  }

  // Reset Form
  clearForm(): void {
    this.selectedUser.set(null);
    this.selectedProcess.set(null);
    this.selectedManager.set(null);
  }

  // Notification Helper
  private showMessage(
    severity: 'success' | 'warn' | 'error',
    summary: string,
    detail: string
  ): void {
    this.messageService.add({ severity, summary, detail, life: 2000 });
  }
}
