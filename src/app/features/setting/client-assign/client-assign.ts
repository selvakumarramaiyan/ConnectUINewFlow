import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, catchError, map, of, finalize } from 'rxjs';
import { TableModule } from 'primeng/table';
import { SelectModule } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService, MessageService } from 'primeng/api';
import { environment } from '../../../../environments/environment';
import { ButtonModule } from 'primeng/button';

interface SelectOption {
  label: string;
  value: string | number;
}

interface ClientAssignment {
  id: number;
  clientId: string | number;
  clientName: string;
  processId: string | number;
  processName: string;
  reportingManagerId: string | number;
  reportingManagerName: string;
}

@Component({
  selector: 'app-client-assign',
  standalone: true,
  imports: [FormsModule, TableModule, SelectModule, InputTextModule, ToastModule, ConfirmDialogModule, ButtonModule],
  providers: [MessageService, ConfirmationService],
  templateUrl: './client-assign.html',
  styleUrl: './client-assign.scss'
})
export class ClientAssign {
  // Dependencies
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly messages = inject(MessageService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly baseUrl = environment.apiBaseUrl;
  private nextAssignmentId = 3;

  // Dropdowns and form
  readonly clientOptions = signal<SelectOption[]>([]);
  readonly processOptions = signal<SelectOption[]>([]);
  readonly managerOptions = signal<SelectOption[]>([]);
  readonly selectedClient = signal<string | number | null>(null);
  readonly selectedProcess = signal<string | number | null>(null);
  readonly selectedReportingManager = signal<string | number | null>(null);
  readonly isLoading = signal(false);

  // Table (local until Client Assign persistence API is available)
  
readonly assignments = signal<ClientAssignment[]>([
  {
    id: 1,
    clientId: 101,
    clientName: 'ABC Healthcare',
    processId: 201,
    processName: 'Claims Processing',
    reportingManagerId: 501,
    reportingManagerName: 'John Smith'
  },
  {
    id: 2,
    clientId: 102,
    clientName: 'XYZ Insurance',
    processId: 202,
    processName: 'Benefits Administration',
    reportingManagerId: 502,
    reportingManagerName: 'David Wilson'
  }
]);

  readonly searchText = signal('');
  readonly filteredAssignments = computed(() => {
    const keyword = this.searchText().trim().toLowerCase();
    if (!keyword) return this.assignments();
    return this.assignments().filter(item => [
      item.clientName, item.processName, item.reportingManagerName
    ].some(value => value.toLowerCase().includes(keyword)));
  });

  constructor() {
    this.loadDropdowns();
  }

  // Dropdown API integration
  private loadDropdowns(): void {
    this.isLoading.set(true);
    forkJoin({
      // Update Clients endpoint/response mapping if your Client List API differs.
      clients: this.fetchOptions(`${this.baseUrl}/api/Clients`, ['clientId', 'id'], ['clientName', 'name']),
      processes: this.fetchOptions(`${this.baseUrl}/api/process?includeInactive=false`, ['id', 'processId'], ['processName', 'process']),
      managers: this.fetchOptions(`${this.baseUrl}/api/users/managers`, ['userId', 'id'], ['fullName', 'userName'])
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isLoading.set(false))
    ).subscribe(({ clients, processes, managers }) => {
      this.clientOptions.set(clients);
      this.processOptions.set(processes);
      this.managerOptions.set(managers);
    });
  }

  private fetchOptions(url: string, idKeys: string[], labelKeys: string[]) {
    return this.http.get<unknown>(url).pipe(
      map(response => this.toOptions(response, idKeys, labelKeys)),
      catchError((error: HttpErrorResponse) => {
        console.error('Unable to load dropdown:', url, error);
        this.messages.add({ severity: 'error', summary: 'Load Failed', detail: `Unable to load options for ${url.split('/').pop()}.` });
        return of([] as SelectOption[]);
      })
    );
  }

  private toOptions(response: unknown, idKeys: string[], labelKeys: string[]): SelectOption[] {
    if (response === null || typeof response !== 'object') return [];
    const root = response as Record<string, unknown>;
    const data = root['data'] ?? response;
    let records: unknown = data;
    if (!Array.isArray(records) && records !== null && typeof records === 'object') {
      const page = records as Record<string, unknown>;
      records = page['items'] ?? page['records'] ?? page['results'] ?? [];
    }
    if (!Array.isArray(records)) return [];

    return records.flatMap((value: unknown): SelectOption[] => {
      if (value === null || typeof value !== 'object') return [];
      const item = value as Record<string, unknown>;
      const id = idKeys.map(key => item[key]).find(v => v !== null && v !== undefined && v !== '');
      const label = labelKeys.map(key => item[key]).find(v => v !== null && v !== undefined && String(v).trim() !== '');
      if ((typeof id !== 'string' && typeof id !== 'number') || label === undefined) return [];
      return [{ label: String(label), value: id }];
    });
  }

  // Add local assignment
  addAssignment(): void {
    const clientId = this.selectedClient();
    const processId = this.selectedProcess();
    const managerId = this.selectedReportingManager();
    if (clientId === null || processId === null || managerId === null) {
      this.messages.add({ severity: 'warn', summary: 'Validation Required', detail: 'Select Client, Process and Reporting Manager.' });
      return;
    }

    const client = this.clientOptions().find(item => item.value === clientId);
    const process = this.processOptions().find(item => item.value === processId);
    const manager = this.managerOptions().find(item => item.value === managerId);
    if (!client || !process || !manager) {
      this.messages.add({ severity: 'warn', summary: 'Invalid Selection', detail: 'Select valid options from all three dropdowns.' });
      return;
    }

    const exists = this.assignments().some(item =>
      String(item.clientId) === String(clientId) && String(item.processId) === String(processId) &&
      String(item.reportingManagerId) === String(managerId)
    );
    if (exists) {
      this.messages.add({ severity: 'warn', summary: 'Duplicate Assignment', detail: 'This assignment is already in the list.' });
      return;
    }

    this.assignments.update(rows => [{
      id: this.nextAssignmentId++,
      clientId, clientName: client.label,
      processId, processName: process.label,
      reportingManagerId: managerId, reportingManagerName: manager.label
    }, ...rows]);
    this.selectedClient.set(null);
    this.selectedProcess.set(null);
    this.selectedReportingManager.set(null);
    this.messages.add({ severity: 'success', summary: 'Assignment Added', detail: 'Assignment added to this page.' });
  }

  // Remove local assignment
  deleteAssignment(row: ClientAssignment): void {
    this.confirmation.confirm({
      header: 'Delete Assignment',
      message: `Are you sure you want to delete the assignment for "${row.clientName}"?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'connect-dialog-delete',
      rejectButtonStyleClass: 'connect-dialog-cancel',
      accept: () => {
        this.assignments.update(items => items.filter(item => item.id !== row.id));
        this.messages.add({ severity: 'success', summary: 'Deleted', detail: 'Assignment removed from this page.' });
      }
    });
  }
}
