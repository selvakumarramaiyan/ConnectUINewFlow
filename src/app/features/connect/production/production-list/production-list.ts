import { Component, computed, DestroyRef, ElementRef, inject, input, OnInit, signal, ViewChild } from '@angular/core';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { DropdownOption, DropdownResolver, GlobalTable, GridActionEvent } from '../../../../shared/components/global-table/global-table';
import { ProductionGridItem, ProductionProcessOption, } from '../../../../core/interface/production.models';
import { ProductionService } from '../../../../core/services/production.service';
import { FormsModule } from '@angular/forms';
import { DatePickerModule } from 'primeng/datepicker';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { CapaApiService } from '../../../../core/services/capa.service';
import { finalize, map, Observable, of, Subscription, switchMap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { ClientAssignService } from '../../../../core/services/client-assign.service';

@Component({
  selector: 'app-production-list',
  standalone: true,
  imports: [
    GlobalTable,
    FormsModule,
    ButtonModule,
    ToastModule,
    ConfirmDialogModule,
    TooltipModule,
    SelectModule,
    InputTextModule,
    DatePickerModule,
    InputNumberModule,
    TextareaModule,
    DatePipe
  ],
  providers: [
    MessageService,
    ConfirmationService
  ],
  templateUrl: './production-list.html',
  styleUrl: './production-list.scss',
})

export class ProductionList implements OnInit {
  // Dependencies
  private readonly productionService = inject(ProductionService);
  private readonly capaService = inject(CapaApiService);
  private readonly clientAssignService = inject(ClientAssignService);
  

  private readonly destroyRef = inject(DestroyRef);
  private readonly messageService = inject(MessageService);
private readonly confirmationService = inject(ConfirmationService);

  // Reuse your existing capaService injection

  // Dropdown Loading
  readonly isProcessLoading = signal(false);
  readonly isSubProcessLoading = signal(false);
  readonly isActivityLoading = signal(false);

  // Process State
  readonly isProcessLocked = signal(false);

  // Timer State
  readonly isTimerStarted = signal(false);
  readonly isPaused = signal(false);
  readonly isSaving = signal(false);
  readonly elapsedSeconds = signal(0);

  readonly processTime = computed(() => {
    const total = this.elapsedSeconds();

    return [
      Math.floor(total / 3600),
      Math.floor((total % 3600) / 60),
      total % 60
    ].map(value => String(value).padStart(2, '0')).join(':');
  });

  private timerId: ReturnType<typeof setInterval> | null = null;
  private accumulatedMilliseconds = 0;
  private runningSince: number | null = null;

  private subProcessRequest?: Subscription;
  private activityRequest?: Subscription;

  // ==================== Audit Section ====================

  readonly isAuditVisible = signal(false);
  readonly isAuditExpanded = signal(true);

  readonly selectedProductionId = signal<number | null>(null);

  readonly isAuditSaving = signal(false);
  readonly isAuditPaused = signal(false);
  readonly isAuditTimerStarted = signal(false);

  @ViewChild('auditSection')
  private auditSection?: ElementRef<HTMLElement>;

  // Dropdowns - API integration later
  errorOptions: DropdownOption[] = [];
  auditStatusOptions: DropdownOption[] = [];

  // Audit Form
  auditForm = this.getInitialAuditForm();

  private getInitialAuditForm() {
    return {
      error: null as string | number | null,
      errorCount: null as number | null,
      issueDescription: '',
      auditStatus: null as string | number | null,
      startTime: null as Date | null
    };
  }

  // Global Table
  @ViewChild(GlobalTable) grid?: GlobalTable<ProductionGridItem>;

  ngOnInit(): void {
    this.loadProcesses();

    this.destroyRef.onDestroy(() => {
      this.clearTimer();
      this.clearAuditTimer();
    });
  }

  loadProcesses(): void {
    const clientId = this.clientId();

    if (clientId <= 0) return;

    this.isProcessLoading.set(true);

    this.capaService.getProcesses(clientId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isProcessLoading.set(false))
      )
      .subscribe({
        next: options => {
          this.processOptions = options;
        },
        error: () => {
          this.showDropdownError('Process');
        }
      });
  }

  onProcessChange(processId: number | null): void {
    if (!processId || this.isProcessLocked()) return;

    const selectedProcess = this.processOptions.find(
      item => Number(item.value) === Number(processId)
    );

    if (!selectedProcess?.psid) {
      this.form.process = null;
      this.showDropdownError('Subprocess');
      return;
    }

    this.form.process = processId;

    this.form.subProcess = null;
    this.form.activityId = null;

    this.subProcessOptions = [];
    this.activityOptions = [];

    // Lock selected Process
    this.isProcessLocked.set(true);

    // Capture Start Time and start timer
    this.startTimer();

    // Load Subprocess using Process PSID
    this.loadSubProcesses(selectedProcess.psid);
  }

  loadSubProcesses(psid: number): void {
    this.subProcessRequest?.unsubscribe();
    this.activityRequest?.unsubscribe();

    this.subProcessOptions = [];
    this.activityOptions = [];

    this.isSubProcessLoading.set(true);

    this.subProcessRequest = this.capaService
      .getSubprocesses(this.clientId(), psid)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSubProcessLoading.set(false))
      )
      .subscribe({
        next: options => {
          this.subProcessOptions = options;
        },
        error: () => {
          this.showDropdownError('Subprocess');
        }
      });
  }

  onSubProcessChange(subProcessId: number | null): void {
    this.activityRequest?.unsubscribe();

    this.form.subProcess = subProcessId;
    this.form.activityId = null;
    this.activityOptions = [];

    if (!subProcessId || !this.form.process) return;

    // SPLI does not have Activity dropdown
    if (this.clientId() === 6) return;

    this.loadActivities(
      Number(this.form.process),
      subProcessId
    );
  }

  loadActivities(processId: number, subProcessId: number): void {
    this.activityRequest?.unsubscribe();

    this.isActivityLoading.set(true);

    this.activityRequest = this.capaService
      .getActivities(this.clientId(), processId, subProcessId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isActivityLoading.set(false))
      )
      .subscribe({
        next: options => {
          this.activityOptions = options;
        },
        error: () => {
          this.showDropdownError('Activity');
        }
      });
  }

  private showDropdownError(field: string): void {
    this.messageService.add({
      severity: 'error',
      summary: 'Loading Failed',
      detail: `Unable to load ${field} options.`,
      life: 3000
    });
  }

  private startTimer(): void {
    if (this.isTimerStarted()) return;

    this.clearTimer();

    this.form.startTime = new Date();

    this.accumulatedMilliseconds = 0;
    this.runningSince = performance.now();

    this.elapsedSeconds.set(0);
    this.isTimerStarted.set(true);
    this.isPaused.set(false);

    this.runTimer();
  }

  private runTimer(): void {
    this.clearTimer();

    this.timerId = setInterval(() => {
      this.updateTimer();
    }, 1000);
  }

  private updateTimer(): void {
    const runningMilliseconds = this.runningSince !== null
      ? performance.now() - this.runningSince
      : 0;

    const totalMilliseconds =
      this.accumulatedMilliseconds + runningMilliseconds;

    this.elapsedSeconds.set(
      Math.floor(totalMilliseconds / 1000)
    );
  }

  togglePause(): void {
    if (!this.isTimerStarted()) return;

    if (this.isPaused()) {
      // Resume
      this.runningSince = performance.now();

      this.isPaused.set(false);

      this.runTimer();
    } else {
      // Pause
      if (this.runningSince !== null) {
        this.accumulatedMilliseconds +=
          performance.now() - this.runningSince;
      }

      this.runningSince = null;

      this.clearTimer();
      this.updateTimer();

      this.isPaused.set(true);
    }
  }

  private clearTimer(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  toggleAudit(): void {
    this.isAuditExpanded.update(value => !value);
  }

  // ==================== Grid Actions ====================

  onAction(event: GridActionEvent<Record<string, any>>): void {
    const row = event.row as ProductionGridItem;

    switch (event.method) {
      case 'auditProduction':
        this.auditProduction(row);
        break;

      case 'editProduction':
        // API integration later
        break;

      case 'deleteProduction':
        // API integration later
        break;

      case 'assignProduction':
        // API integration later
        break;

      case 'resumeProduction':
        // API integration later
        break;

      default:
        this.messageService.add({
          severity: 'warn',
          summary: 'Action Not Configured',
          detail: `No handler is configured for ${event.method}.`,
          life: 2000
        });
    }
  }

  auditProduction(row: ProductionGridItem): void {
    const productionId = Number(row.productionId);

    if (!Number.isSafeInteger(productionId) || productionId <= 0) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Invalid Production',
        detail: 'Production Reference ID is unavailable.'
      });

      return;
    }

    if (row.canAudit === false) return;

    // Prevent interruption of an active Production entry
    if (this.isTimerStarted()) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Production In Progress',
        detail: 'Complete or reset the current production before starting an audit.'
      });

      return;
    }

    // Prevent replacing an active Audit
    if (this.isAuditVisible()) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Audit In Progress',
        detail: 'Complete or cancel the current audit first.'
      });

      return;
    }

    this.resetAuditTimer();

    this.selectedProductionId.set(productionId);
    this.auditForm = this.getInitialAuditForm();

    // Enable Audit Section
    this.isAuditVisible.set(true);
    this.isAuditExpanded.set(true);
    this.isFormExpanded.set(true);

    // GET Production By ID will be integrated here later.

    // Start Audit Timer
    this.startAuditTimer();

    // Scroll to Audit Section after rendering
    requestAnimationFrame(() => {
      this.auditSection?.nativeElement.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    });
  }

  // ==================== Audit Timer ====================

  readonly auditElapsedSeconds = signal(0);

  private auditTimerId: ReturnType<typeof setInterval> | null = null;

  private auditAccumulatedMilliseconds = 0;
  private auditRunningSince: number | null = null;

  readonly auditTime = computed(() => {
    const total = this.auditElapsedSeconds();

    return [
      Math.floor(total / 3600),
      Math.floor((total % 3600) / 60),
      total % 60
    ].map(value => String(value).padStart(2, '0')).join(':');
  });

  private startAuditTimer(): void {
    if (this.isAuditTimerStarted()) return;

    this.clearAuditTimer();

    this.auditForm.startTime = new Date();

    this.auditAccumulatedMilliseconds = 0;
    this.auditRunningSince = performance.now();

    this.auditElapsedSeconds.set(0);
    this.isAuditTimerStarted.set(true);
    this.isAuditPaused.set(false);

    this.runAuditTimer();
  }

  private runAuditTimer(): void {
    this.clearAuditTimer();

    this.auditTimerId = setInterval(() => {
      this.updateAuditTimer();
    }, 1000);
  }

  private updateAuditTimer(): void {
    const runningMilliseconds = this.auditRunningSince !== null
      ? performance.now() - this.auditRunningSince
      : 0;

    const totalMilliseconds =
      this.auditAccumulatedMilliseconds + runningMilliseconds;

    this.auditElapsedSeconds.set(
      Math.floor(totalMilliseconds / 1000)
    );
  }

  toggleAuditPause(): void {
    if (!this.isAuditTimerStarted()) return;

    if (this.isAuditPaused()) {

      // Resume Audit
      this.auditRunningSince = performance.now();

      this.isAuditPaused.set(false);

      this.runAuditTimer();

    } else {

      // Pause Audit
      if (this.auditRunningSince !== null) {
        this.auditAccumulatedMilliseconds +=
          performance.now() - this.auditRunningSince;
      }

      this.auditRunningSince = null;

      this.clearAuditTimer();
      this.updateAuditTimer();

      this.isAuditPaused.set(true);
    }
  }

  private clearAuditTimer(): void {
    if (this.auditTimerId !== null) {
      clearInterval(this.auditTimerId);
      this.auditTimerId = null;
    }
  }

  private resetAuditTimer(): void {
    this.clearAuditTimer();

    this.auditAccumulatedMilliseconds = 0;
    this.auditRunningSince = null;

    this.auditElapsedSeconds.set(0);
    this.isAuditTimerStarted.set(false);
    this.isAuditPaused.set(false);

    this.auditForm.startTime = null;
  }

  // ==================== Audit Actions ====================

  cancelAudit(): void {
    this.confirmationService.confirm({
      header: 'Cancel Audit',
      message: 'Are you sure you want to cancel the current audit?',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Yes',
      rejectLabel: 'No',
      accept: () => {
        this.resetAuditTimer();

        this.auditForm = this.getInitialAuditForm();

        this.selectedProductionId.set(null);
        this.isAuditVisible.set(false);
        this.isAuditExpanded.set(true);
      }
    });
  }

  saveAudit(): void {
    // Save Audit API integration will be handled later.
  }

  // Section State
  readonly isFormExpanded = signal(true);
  readonly isListExpanded = signal(true);

  // Client Details - Temporary
readonly editId = input.required<number>();
readonly ClientName = input<string>('');

readonly clientId = computed(() => this.editId());
readonly clientName = computed(() => this.ClientName());

  // Grid Configuration
  readonly endpoint = this.productionService.gridUrl;

  readonly gridParams = {
    clientId: this.clientId(),
    fromDate: '2026-09-01',
    toDate: '2026-09-04'
  };

  readonly filterDependencies = computed((): Record<string, string[]> => {
    if (this.clientId() === 75) {
      return {};
    }

    return {
      process: ['subProcess']
    };
  });

  readonly dropdownResolvers: Record<string, DropdownResolver> = {

    getProductionProcesses: () =>
      this.getProductionProcesses(),

    getProductionSubProcesses: filters =>
      this.getProductionSubProcesses(filters),
  };

  getProductionProcesses(): Observable<DropdownOption[]> {
    const clientId = this.clientId();

    if (clientId <= 0) return of([]);

    return this.clientAssignService.getAssignments('client', clientId).pipe(
      map(assignments => {
        const processes = new Map<number, DropdownOption>();

        for (const item of assignments) {
          if (item.processId > 0 && !processes.has(item.processId)) {
            processes.set(item.processId, {
              label: item.processName,
              value: String(item.processId)
            });
          }
        }

        return Array.from(processes.values());
      })
    );
  }

  getProductionSubProcesses(
    filters: Readonly<Record<string, unknown>>
  ): Observable<DropdownOption[]> {

    const clientId = this.clientId();
    const processId = Number(filters['process']);

    if (
      clientId <= 0 ||
      !Number.isSafeInteger(processId) ||
      processId <= 0
    ) {
      return of([]);
    }

    return this.capaService.getProcesses(clientId).pipe(
      switchMap(processes => {

        const selectedProcess = processes.find(
          (process: { value: any; }) => Number(process.value) === processId
        );

        const psid = Number(selectedProcess?.psid);

        if (!Number.isSafeInteger(psid) || psid <= 0) {
          return of([]);
        }

        return this.capaService.getSubprocesses(clientId, psid);
      }),
      map((options: any[]) => options.map(option => ({
        label: option.label,
        value: String(option.value)
      })))
    );
  }

  // Dropdown Options - API Integration Later
  processOptions: ProductionProcessOption[] = [];

  subProcessOptions: DropdownOption[] = [];
  activityOptions: DropdownOption[] = [];
  agencyOptions: DropdownOption[] = [];
  statusOptions: DropdownOption[] = [];

  // Production Form
  form = this.getInitialForm();

  private getInitialForm() {
    return {
      process: null as number | string | null,
      subProcess: null as number | string | null,
      activityId: null as number | string | null,
      agencyId: null as number | null,

      receivedDate: new Date() as Date | null,
      clientName: '',
      reference: '',

      count: 1 as number | null,
      status: null as number | string | null,
      comments: '',

      startTime: null as Date | null,
      processTime: '00:00:00'
    };
  }

  // Toggle Production Form
  toggleForm(): void {
    this.isFormExpanded.update((value: any) => !value);
  }

  // Toggle Production List
  toggleList(): void {
    this.isListExpanded.update((value: any) => !value);
  }

  // Reset Production Form
  resetForm(): void {
    this.subProcessRequest?.unsubscribe();
    this.activityRequest?.unsubscribe();

    this.clearTimer();

    this.accumulatedMilliseconds = 0;
    this.runningSince = null;

    this.elapsedSeconds.set(0);
    this.isTimerStarted.set(false);
    this.isPaused.set(false);
    this.isProcessLocked.set(false);

    this.form = this.getInitialForm();

    this.subProcessOptions = [];
    this.activityOptions = [];
  }

  // Save Production - API Integration Later
  saveProduction(): void {
    // Production Create API will be integrated later.
  }

  // Export Excel
  exportExcel(): void {
    void this.grid?.exportExcel();
  }
}