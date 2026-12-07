import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, finalize } from 'rxjs';
import { TableModule } from 'primeng/table';
import { SelectModule } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ButtonModule } from 'primeng/button';
import { ConfirmationService, MessageService } from 'primeng/api';

import { ClientAssignService } from '../../../core/services/client-assign.service';
import { ClientAssignOption, ClientAssignment, SaveClientAssignmentRequest } from '../../../core/interface/client-assign.models';

@Component({
  selector: 'app-client-assign',
  standalone: true,
  imports: [
    FormsModule, TableModule, SelectModule, InputTextModule,
    ToastModule, ConfirmDialogModule, ButtonModule
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './client-assign.html',
  styleUrl: './client-assign.scss'
})

export class ClientAssign {
  private readonly api = inject(ClientAssignService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly messages = inject(MessageService);
  private readonly confirmation = inject(ConfirmationService);

  // ==================== Parent Inputs ====================
  readonly userId = input<number>(0);
  readonly readOnly = input<boolean>(false);

  // ==================== Dropdown State ====================
  readonly clientOptions = signal<ClientAssignOption[]>([]);
  readonly processOptions = signal<ClientAssignOption[]>([]);
  readonly managerOptions = signal<ClientAssignOption[]>([]);
  readonly selectedClient = signal<number | null>(null);
  readonly selectedProcess = signal<number | null>(null);
  readonly selectedReportingManager = signal<number | null>(null);

  // ==================== Component State ====================
  readonly isLoading = signal(false);
  readonly isLoadingOptions = signal(false);
  readonly isLoadingDetails = signal(false);
  readonly isSaving = signal(false);
  readonly isDeleting = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly assignments = signal<ClientAssignment[]>([]);
  readonly searchText = signal('');
  private dropdownVersion = 0;
  private listVersion = 0;
  readonly isEditMode = computed(() => this.editingId() !== null);
  readonly isClientDisabled = computed(() =>
    this.isEditMode() ||
    this.readOnly() ||
    this.isSaving() ||
    this.isLoadingOptions()
  );
  readonly filteredAssignments = computed(() => {
    const keyword = this.searchText().trim().toLowerCase();
    if (!keyword) return this.assignments();
    return this.assignments().filter(item =>
      [
        item.clientName,
        item.processName,
        item.reportingManagerName
      ].some(value => String(value ?? '').toLowerCase().includes(keyword))
    );
  });

  constructor() {
    effect(() => {
      const userId = this.userId();
      untracked(() => {
        this.cancelEdit();
        this.assignments.set([]);
        this.clientOptions.set([]);
        if (Number.isSafeInteger(userId) && userId > 0) {
          this.loadClients(userId);
          this.loadAssignments();
        } else {
          ++this.listVersion;
        }
      });
    });
  }

  // ==================== Client Dropdown ====================
  private loadClients(userId: number): void {
    if (!Number.isSafeInteger(userId) || userId <= 0) {
      this.clientOptions.set([]);
      return;
    }
    this.isLoading.set(true);
    this.api.getClients(userId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false))
      )
      .subscribe({
        next: options => {
          if (this.userId() !== userId) return;
          this.clientOptions.set(options);
        },
        error: error => this.showError('Unable to load assigned clients', error)
      });
  }

  // ==================== Cascading Dropdowns ====================
  onClientChange(clientId: number | null): void {
    const version = ++this.dropdownVersion;
    const userId = this.userId();

    this.selectedClient.set(clientId);
    this.selectedProcess.set(null);
    this.selectedReportingManager.set(null);
    this.processOptions.set([]);
    this.managerOptions.set([]);
    if (!clientId) {
      this.isLoadingOptions.set(false);
      return;
    }
    this.isLoadingOptions.set(true);
    forkJoin({
      processes: this.api.getProcesses(clientId),
      managers: this.api.getReportingManagers(clientId)
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        if (version === this.dropdownVersion) this.isLoadingOptions.set(false);
      })
    ).subscribe({
      next: ({ processes, managers }) => {
        if (version !== this.dropdownVersion || userId !== this.userId()) return;
        this.processOptions.set(processes);
        this.managerOptions.set(managers);
      },
      error: error => {
        if (version === this.dropdownVersion && userId === this.userId()) {
          this.showError('Unable to load processes or reporting managers', error);
        }
      }
    });
  }

  // ==================== Assignment List ====================
  loadAssignments(): void {
    const userId = this.userId();
    if (userId <= 0) return;
    const version = ++this.listVersion;
    this.isLoading.set(true);
    this.api.getAssignments()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          if (version === this.listVersion) this.isLoading.set(false);
        })
      )
      .subscribe({
        next: rows => {
          if (version !== this.listVersion || userId !== this.userId()) return;
          this.assignments.set(rows);
        },
        error: error => {
          if (version === this.listVersion) {
            this.showError('Unable to load client assignments', error);
          }
        }
      });
  }

  // ==================== Edit Assignment ====================
  editAssignment(row: ClientAssignment): void {
    if (this.readOnly() || this.isSaving() || this.isLoadingDetails() || this.isLoadingOptions()) return;
    if (!Number.isSafeInteger(row.id) || row.id <= 0) return;
    const userId = this.userId();
    this.isLoadingDetails.set(true);
    this.api.getById(row.id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isLoadingDetails.set(false))
    ).subscribe({
      next: assignment => {
        if (userId !== this.userId()) return;
        if (assignment.userId !== userId) {
          this.showMessage('error', 'Access Denied', 'Assignment belongs to another user.');
          return;
        }
        if (assignment.clientId <= 0) {
          this.showMessage('warn', 'Invalid Client', 'Client ID is missing.');
          return;
        }
        const version = ++this.dropdownVersion;
        this.editingId.set(assignment.id);
        this.selectedClient.set(assignment.clientId);
        this.selectedProcess.set(null);
        this.selectedReportingManager.set(null);
        this.processOptions.set([]);
        this.managerOptions.set([]);
        this.isLoadingOptions.set(true);
        forkJoin({
          processes: this.api.getProcesses(assignment.clientId),
          managers: this.api.getReportingManagers(assignment.clientId),
          clients: this.api.getClients(userId)
        }).pipe(
          takeUntilDestroyed(this.destroyRef),
          finalize(() => {
            if (version === this.dropdownVersion) this.isLoadingOptions.set(false);
          })
        ).subscribe({
          next: ({ processes, managers, clients }) => {
            if (version !== this.dropdownVersion || userId !== this.userId()) return;
            this.clientOptions.set(clients);
            this.processOptions.set(processes);
            this.managerOptions.set(managers);

            const client = clients.find(option =>
              Number(option.value) === assignment.clientId
            );

            const process = processes.find(option =>
              Number(option.value) === assignment.processId
            );
            const manager = managers.find(option =>
              Number(option.value) === assignment.managerUserId
            );

            this.selectedClient.set(client ? Number(client.value) : null);
            this.selectedProcess.set(process ? Number(process.value) : null);
            this.selectedReportingManager.set(manager ? Number(manager.value) : null);

            if (!client) {
              this.showMessage(
                'warn',
                'Client',
                'The assigned Client is not available in the dropdown.'
              );
            }
            if (!manager) {
              this.showMessage(
                'warn',
                'Reporting Manager',
                'The assigned Reporting Manager is not available in the dropdown.'
              );
            }
          },
          error: error => {
            if (version === this.dropdownVersion) {
              this.showError('Unable to load assignment dropdowns', error);
            }
          }
        });
      },
      error: error => this.showError('Unable to load assignment details', error)
    });
  }

  // ==================== Create / Update ====================
  addAssignment(): void {
    if (this.readOnly() || this.isSaving() || this.isLoadingOptions()) return;
    const userId = this.userId();
    const clientId = this.selectedClient();
    const processId = this.selectedProcess();
    const managerId = this.selectedReportingManager();
    if (userId <= 0) {
      this.showMessage('warn', 'User Required', 'Save the user before assigning clients.');
      return;
    }
    if (!clientId || !processId || !managerId) {
      this.showMessage('warn', 'Validation Required', 'Select Client, Process and Reporting Manager.');
      return;
    }
    if (!this.clientOptions().some(option => option.value === clientId) ||
      !this.processOptions().some(option => option.value === processId) ||
      !this.managerOptions().some(option => option.value === managerId)) {
      this.showMessage('warn', 'Invalid Selection', 'Please select valid dropdown values.');
      return;
    }
    const duplicate = this.assignments().some(row =>
      row.id !== this.editingId() &&
      row.clientId === clientId &&
      row.processId === processId &&
      row.managerUserId === managerId
    );
    if (duplicate) {
      this.showMessage('warn', 'Duplicate Assignment', 'This assignment already exists.');
      return;
    }
    const request: SaveClientAssignmentRequest = {
      id: this.editingId() ?? 0,
      userId,
      clientId,
      processId,
      managerUserId: managerId
    };
    const isUpdate = this.isEditMode();
    this.isSaving.set(true);
    this.api.save(request)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false))
      )
      .subscribe({
        next: response => {
          if (response?.success === false) {
            this.showMessage('error', 'Save Failed', response.message || 'Unable to save assignment.');
            return;
          }
          this.showMessage(
            'success',
            isUpdate ? 'Assignment Updated' : 'Assignment Added',
            response?.message || 'Client assignment saved successfully.'
          );
          this.cancelEdit();
          this.loadAssignments();
        },
        error: error => this.showError('Unable to save assignment', error)
      });
  }

  // ==================== Delete Assignment ====================
  deleteAssignment(row: ClientAssignment): void {
    if (this.readOnly() || this.isDeleting() || this.isSaving() || row.id <= 0) return;
    this.confirmation.confirm({
      header: 'Delete Assignment',
      message: `Are you sure you want to delete the assignment for "${row.clientName}"?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'connect-dialog-delete',
      rejectButtonStyleClass: 'connect-dialog-cancel',
      accept: () => {
        if (this.isDeleting()) return;
        this.isDeleting.set(true);
        this.api.delete(row.id)
          .pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.isDeleting.set(false))
          )
          .subscribe({
            next: response => {
              if (response?.success === false) {
                this.showMessage('error', 'Delete Failed', response.message || 'Unable to delete assignment.');
                return;
              }
              this.showMessage('success', 'Deleted', response?.message || 'Assignment deleted successfully.');
              if (this.editingId() === row.id) this.cancelEdit();
              this.loadAssignments();
            },
            error: error => this.showError('Unable to delete assignment', error)
          });
      }
    });
  }

  // ==================== Reset Form ====================
  cancelEdit(): void {
    ++this.dropdownVersion;
    this.editingId.set(null);
    this.selectedClient.set(null);
    this.selectedProcess.set(null);
    this.selectedReportingManager.set(null);
    this.processOptions.set([]);
    this.managerOptions.set([]);
    this.isLoadingOptions.set(false);
  }

  // ==================== Notification Helpers ====================
  private showError(summary: string, error: unknown): void {
    const detail = error instanceof HttpErrorResponse
      ? (typeof error.error?.message === 'string' ? error.error.message : error.message)
      : error instanceof Error ? error.message : 'Please try again.';
    this.showMessage('error', summary, detail);
  }

  private showMessage(
    severity: 'success' | 'warn' | 'error',
    summary: string,
    detail: string
  ): void {
    this.messages.add({ severity, summary, detail, life: 3000 });
  }
}
