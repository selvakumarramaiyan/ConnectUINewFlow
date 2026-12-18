import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ClientSelectionService } from '../../../core/services/client-selection.service';
import { SessionStateService } from '../../../core/services/session-state.service';
import { UserRole } from '../../../core/enums/user-role.enum';
import { ClientDocument } from '../../../core/interface/client/client.models';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ClientAssign } from '../../setting/client-assign/client-assign';
import { ClientDocuments } from '../../setting/clientlist-addupdate/client-documents/client-documents';
import { ClientlistAddupdate } from '../../setting/clientlist-addupdate/clientlist-addupdate';
import { ProductionList } from '../../connect/production/production-list/production-list';


type WorkspaceTab =
  | 'dashboard'
  | 'demographics'
  | 'production'
  | 'documents'
  | 'workforce'
  | 'issue-reporting'
  | 'billing'
  | 'reports';

type WorkspaceMode = 'add' | 'view' | 'edit';

interface WorkspaceMenu {
  id: WorkspaceTab;
  label: string;
  icon: string;
  description: string;
}

// Tabs available while creating a new client
const ADD_MODE_TABS: WorkspaceTab[] = ['demographics', 'documents', 'workforce'];

@Component({
  selector: 'app-workspace',
  standalone: true,
  imports: [
    ToastModule,
    ClientDocuments,
    ClientAssign,
    ClientlistAddupdate,
    ProductionList
],
  providers: [MessageService],
  templateUrl: './workspace.html',
  styleUrl: './workspace.scss'
})
export class Workspace {
  private readonly route = inject(ActivatedRoute);
  private readonly clientSelection = inject(ClientSelectionService);
  private readonly sessionState = inject(SessionStateService);
  private readonly router = inject(Router);

  // Selected Client (from header)
  readonly selectedClient = this.clientSelection.selectedClient;
  readonly clientId = this.clientSelection.selectedClientId;
  readonly clientName = this.clientSelection.selectedClientName;

  // Route Query Params (?mode=add|view|edit&id=123)
  private readonly queryParams = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap
  });

  // Mode from the route. If absent (opened from the header), behaves like edit.
  readonly mode = computed<WorkspaceMode>(() => {
    const m = this.queryParams().get('mode');
    return m === 'add' || m === 'view' || m === 'edit' ? m : 'edit';
  });

  readonly isAddMode = computed(() => this.mode() === 'add');
  readonly isRouted = computed(() => this.queryParams().has('mode'));

  readonly routeClientId = computed<number | null>(() => {
    const raw = this.queryParams().get('id');
    if (raw === null) return null;
    const id = Number(raw);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  });

  // Set after a new client is saved in add mode
  readonly createdClientId = signal<number | null>(null);
  readonly createdClientName = signal<string | null>(null);

  // Client id used by all child components (0 = not saved yet)
  readonly editingId = computed(() =>
    this.createdClientId() ?? this.routeClientId() ?? this.clientId() ?? 0
  );

  // Name shown in the header, banner and child components
  readonly clientLabel = computed(() => {
    const created = this.createdClientName();
    if (created) return created;
    if (this.isAddMode()) return 'New Client';

    // Name passed from the list through router state (re-evaluates on param change)
    this.queryParams();
    const stateClient = history.state?.client as
      | { clientName?: string }
      | undefined;

    return stateClient?.clientName ?? this.clientName() ?? '';
  });

  // Whether the workspace has anything to show
  readonly hasContext = computed(() =>
    this.isAddMode() || this.routeClientId() !== null || !!this.selectedClient()
  );

  // Used to recreate child components only when the loaded client changes
  readonly workspaceKey = computed(() =>
    this.isAddMode() ? 'add' : (this.routeClientId() ?? this.clientId() ?? 0)
  );

  // Preserve existing Client Management permissions
  readonly canAccessClientManagement = computed(() =>
    this.sessionState.userRole() === UserRole.SuperAdmin
  );

  // view => read-only; add/edit => editable (still requires permission)
  readonly readOnly = computed(() =>
    this.mode() === 'view' || !this.canAccessClientManagement()
  );

  // Workspace State
  readonly activeTab = signal<WorkspaceTab>('dashboard');
  readonly documents = signal<ClientDocument[]>([]);

  // Workspace Menu Configuration
  readonly menus: WorkspaceMenu[] = [
    {
      id: 'dashboard',
      label: 'My Dashboard',
      icon: 'pi pi-home',
      description: 'Overview of client operations and performance.'
    },
    {
      id: 'demographics',
      label: 'Client Info',
      icon: 'pi pi-building',
      description: 'View client information and business details.'
    },
    {
      id: 'production',
      label: 'Production',
      icon: 'pi pi-chart-bar',
      description: 'Manage production activities and daily tasks.'
    },
    {
      id: 'documents',
      label: 'Documents',
      icon: 'pi pi-file',
      description: 'Access client documents and operational files.'
    },
    {
      id: 'workforce',
      label: 'Work Force',
      icon: 'pi pi-users',
      description: 'View assigned employees and workforce details.'
    },
    {
      id: 'issue-reporting',
      label: 'Issue Reporting',
      icon: 'pi pi-flag',
      description: 'Report and track client-related issues.'
    },
    {
      id: 'billing',
      label: 'Billing',
      icon: 'pi pi-wallet',
      description: 'Manage client billing and invoice information.'
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: 'pi pi-chart-line',
      description: 'Access operational and performance reports.'
    }
  ];

  readonly activeMenu = computed(() =>
    this.menus.find(menu => menu.id === this.activeTab())
  );

  // Dashboard Summary
  readonly dashboardCards = [
    {
      label: 'Total Production',
      value: '—',
      icon: 'pi pi-chart-bar',
      color: 'text-purple-600',
      background: 'bg-purple-50'
    },
    {
      label: 'Active Work Force',
      value: '—',
      icon: 'pi pi-users',
      color: 'text-blue-600',
      background: 'bg-blue-50'
    },
    {
      label: 'Open Issues',
      value: '—',
      icon: 'pi pi-flag',
      color: 'text-orange-600',
      background: 'bg-orange-50'
    },
    {
      label: 'Total Documents',
      value: '—',
      icon: 'pi pi-file',
      color: 'text-green-600',
      background: 'bg-green-50'
    }
  ];

  constructor() {
    // Reset workspace when the mode or the loaded client changes
    effect(() => {
      this.workspaceKey();
      const add = this.isAddMode();

      untracked(() => {
        this.activeTab.set(add ? 'demographics' : 'dashboard');
        this.documents.set([]);
        this.createdClientId.set(null);
        this.createdClientName.set(null);
      });
    });
  }

  // Whether a tab can be opened in the current mode
  isTabEnabled(tab: WorkspaceTab): boolean {
    return !this.isAddMode() || ADD_MODE_TABS.includes(tab);
  }

  // Workspace Tab Navigation
  selectTab(tab: WorkspaceTab): void {
    if (!this.isTabEnabled(tab)) return;
    this.activeTab.set(tab);
  }

  // Call this when the Client Info form saves a new client
  onClientSaved(id: number, name?: string): void {
    this.createdClientId.set(id);
    this.createdClientName.set(name ?? null);
  }
  cancel(): void {
    void this.router.navigateByUrl('/app/connect/setting/client-management');
  }
}