
import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, Observable } from 'rxjs';

import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { InputTextModule } from 'primeng/inputtext';
import { CheckboxModule } from 'primeng/checkbox';
import { ToastModule } from 'primeng/toast';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

import { SoftSkillsService } from '../../../../core/services/soft-skills';

import {
  ServiceResultInfo,
  SoftSkillsProcess,
  SoftSkillsModule,
  SoftSkillsSubprocess,
  SoftSkillsSaveResponse,
  TrainingSettingMode,
  TrainingSettingRow
} from '../models/soft-skills.model';

@Component({
  selector: 'app-training-setting',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    SelectModule,
    TableModule,
    InputTextModule,
    CheckboxModule,
    ToastModule,
    ConfirmDialogModule
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './training-setting.html'
})
export class TrainingSetting implements OnInit {

  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly service = inject(SoftSkillsService);
  private readonly messages = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);

  // ==========================================
  // PAGE MODE
  // ==========================================

  readonly mode = signal<TrainingSettingMode>('process');

  // ==========================================
  // API DATA
  // ==========================================

  readonly processes = signal<SoftSkillsProcess[]>([]);
  readonly modules = signal<SoftSkillsModule[]>([]);
  readonly subprocesses = signal<SoftSkillsSubprocess[]>([]);

  // ==========================================
  // UI STATES
  // ==========================================

  readonly loading = signal(false);
  readonly loadingProcesses = signal(false);
  readonly loadingModules = signal(false);
  readonly saving = signal(false);
  readonly deleting = signal(false);
  readonly deletingId = signal<number | null>(null);

  readonly tableLoading = computed(() =>
    this.mode() === 'process'
      ? this.loadingProcesses()
      : this.mode() === 'module'
        ? this.loadingModules() || this.loadingProcesses()
        : this.loading() || this.loadingModules() || this.loadingProcesses()
  );

  private listRequestVersion = 0;
  private processRequestVersion = 0;
  private moduleRequestVersion = 0;

  // ==========================================
  // REACTIVE FORM
  // ==========================================

  readonly form = this.fb.group({

    vId: this.fb.nonNullable.control(0),

    processId: this.fb.nonNullable.control(0),

    // Module validation is applied dynamically
    // only when the page mode is SubProcess.
    moduleId: this.fb.control<number | null>(null),

    training: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(200)
    ]),

    isVideo: this.fb.nonNullable.control(false),

    videoId: this.fb.nonNullable.control('')

  });

  // ==========================================
  // SELECTED PROCESS
  // ==========================================

  readonly selectedProcessId = signal(0);

  // ==========================================
  // PROCESS-SPECIFIC MODULE OPTIONS
  // ==========================================

  readonly processModules = computed<SoftSkillsModule[]>(() => {

    const processId = this.selectedProcessId();

    if (processId <= 0) {
      return [];
    }

    return this.modules()
      .filter(module =>
        module.processTraining === processId
      )
      .sort((a, b) =>
        a.training.localeCompare(b.training)
      );
  });

  // ==========================================
  // TABLE DATA
  // ==========================================

  // Client-side search and pagination for the existing array-returning APIs.
  // GlobalTable requires a server-paged metadata response, so this view
  // follows its pagination layout without changing the SoftSkills endpoints.
  readonly tableSearch = signal('');
  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly pageSizeOptions = [10, 25, 50, 100];

  onTableSearch(value: string): void {
    this.tableSearch.set(value);
    this.page.set(1);
  }

  changePageSize(value: string): void {
    const next = Number(value);
    if (!this.pageSizeOptions.includes(next)) return;
    this.pageSize.set(next);
    this.page.set(1);
  }

  goToPage(value: number): void {
    const total = this.totalPages();
    if (value < 1 || value > total || this.tableLoading()) return;
    this.page.set(value);
  }

  readonly rows = computed<TrainingSettingRow[]>(() => {

    switch (this.mode()) {

      case 'process':
        return this.processes();

      case 'module':
        return this.modules();

      case 'subprocess':
        return this.subprocesses();

    }
  });

  readonly filteredRows = computed(() => {
    const term = this.tableSearch().trim().toLocaleLowerCase();
    const records = this.rows();
    if (!term) return records;
    return records.filter(item => [
      String(item.vId),
      item.training,
      this.getProcessName(item.processTraining),
      this.getModuleName(item),
      item.vFlag === 1 ? 'yes' : 'no'
    ].some(value => value?.toLocaleLowerCase().includes(term)));
  });

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredRows().length / this.pageSize()))
  );

  readonly displayedPage = computed(() =>
    Math.min(this.page(), this.totalPages())
  );

  readonly pagedRows = computed(() => {
    const first = (this.displayedPage() - 1) * this.pageSize();
    return this.filteredRows().slice(first, first + this.pageSize());
  });

  readonly rangeFrom = computed(() =>
    this.filteredRows().length === 0 ? 0 : (this.displayedPage() - 1) * this.pageSize() + 1
  );

  readonly rangeTo = computed(() =>
    Math.min(this.displayedPage() * this.pageSize(), this.filteredRows().length)
  );

  readonly pageNumbers = computed(() => {
    const total = this.totalPages();
    const current = this.displayedPage();
    const start = Math.max(1, Math.min(current - 2, total - 4));
    const end = Math.min(total, start + 4);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  });

  // ==========================================
  // PAGE TITLE
  // ==========================================

  get entityName(): string {

    switch (this.mode()) {

      case 'process':
        return 'Process';

      case 'module':
        return 'Module';

      case 'subprocess':
        return 'SubProcess';

    }
  }

  get title(): string {
    return `Add and Update ${this.entityName}`;
  }

  get isEdit(): boolean {
    return this.form.controls.vId.value > 0;
  }

  // ==========================================
  // INITIALIZATION
  // ==========================================

  ngOnInit(): void {

    this.initializeFormEvents();

    // Same component handles all three routes.
    this.route.data
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(data => {

        const nextMode = data['mode'];

        if (
          nextMode !== 'process' &&
          nextMode !== 'module' &&
          nextMode !== 'subprocess'
        ) {
          return;
        }

        this.mode.set(nextMode);
        this.tableSearch.set('');
        this.page.set(1);

        // Apply validation according to mode.
        this.updateModuleValidation();

        this.resetForm();
        this.clearLists();
        this.loadData();

      });
  }

  // ==========================================
  // FORM EVENTS
  // ==========================================

  private initializeFormEvents(): void {

    // When Process changes, update module options
    // and clear the previously selected Module.
    this.form.controls.processId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(processId => {

        this.selectedProcessId.set(processId ?? 0);

        this.form.controls.moduleId.setValue(null, {
          emitEvent: false
        });

        this.form.controls.moduleId
          .updateValueAndValidity({
            emitEvent: false
          });

      });

    // Video checkbox changes.
    this.form.controls.isVideo.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(isVideo => {

        this.setVideoValidation(isVideo);

      });
  }

  // ==========================================
  // MODULE VALIDATION
  // ==========================================

  private updateModuleValidation(): void {

    const control = this.form.controls.moduleId;

    if (this.mode() === 'subprocess') {

      // Module is mandatory for SubProcess.
      control.setValidators([
        Validators.required
      ]);

    } else {

      // Process and Module screens do not
      // require the moduleId field.
      control.clearValidators();

    }

    control.updateValueAndValidity({
      emitEvent: false
    });
  }

  // ==========================================
  // VIDEO VALIDATION
  // ==========================================

  private setVideoValidation(isVideo: boolean): void {

    const control = this.form.controls.videoId;

    if (
      this.mode() === 'subprocess' &&
      isVideo
    ) {

      control.setValidators([
        Validators.required,
        Validators.maxLength(200),
        Validators.pattern(/^[1-9]\d*$/)
      ]);

    } else {

      control.clearValidators();

      control.setValue('', {
        emitEvent: false
      });

    }

    control.updateValueAndValidity({
      emitEvent: false
    });
  }

  // ==========================================
  // CLEAR PREVIOUS LISTS
  // ==========================================

  private clearLists(): void {

    // Invalidate previous API responses.
    this.listRequestVersion++;
    this.processRequestVersion++;
    this.moduleRequestVersion++;

    this.processes.set([]);
    this.modules.set([]);
    this.subprocesses.set([]);

    this.loading.set(false);
    this.loadingProcesses.set(false);
    this.loadingModules.set(false);
  }

  // ==========================================
  // LOAD SCREEN DATA
  // ==========================================

  loadData(): void {

    const currentMode = this.mode();

    // All screens require Process data.
    this.loadProcesses();

    if (currentMode === 'module') {

      this.loadModules();

    } else if (currentMode === 'subprocess') {

      // Both API calls are required:
      // Modules populate the required dropdown.
      // SubProcesses populate the table.
      this.loadModules();
      this.loadSubprocesses();

    }
  }

  // ==========================================
  // GET PROCESSES
  // ==========================================

  loadProcesses(): void {

    const version = ++this.processRequestVersion;

    this.loadingProcesses.set(true);

    this.service.getProcesses()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: result => {

          if (version !== this.processRequestVersion) {
            return;
          }

          this.loadingProcesses.set(false);

          if (!result.success) {

            this.processes.set([]);

            this.notify(
              'error',
              result.message || 'Unable to load processes.'
            );

            return;
          }

          this.processes.set(result.data ?? []);
        },

        error: (error: HttpErrorResponse) => {

          if (version !== this.processRequestVersion) {
            return;
          }

          this.loadingProcesses.set(false);
          this.processes.set([]);

          this.showError(error);
        }

      });
  }

  // ==========================================
  // GET MODULES
  // ==========================================

  loadModules(): void {

    const version = ++this.moduleRequestVersion;

    this.loadingModules.set(true);

    this.service.getModules()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: result => {

          if (version !== this.moduleRequestVersion) {
            return;
          }

          this.loadingModules.set(false);

          if (!result.success) {

            this.modules.set([]);

            this.notify(
              'error',
              result.message || 'Unable to load modules.'
            );

            return;
          }

          this.modules.set(result.data ?? []);

          // Preserve the selected Module if it still
          // belongs to the currently selected Process.
          const selectedModuleId =
            this.form.controls.moduleId.value;

          if (
            selectedModuleId !== null &&
            !this.processModules().some(
              module => module.vId === selectedModuleId
            )
          ) {

            this.form.controls.moduleId.setValue(null, {
              emitEvent: false
            });

            this.form.controls.moduleId
              .updateValueAndValidity({
                emitEvent: false
              });

          }
        },

        error: (error: HttpErrorResponse) => {

          if (version !== this.moduleRequestVersion) {
            return;
          }

          this.loadingModules.set(false);
          this.modules.set([]);

          this.showError(error);
        }

      });
  }

  // ==========================================
  // GET SUBPROCESSES
  // ==========================================

  loadSubprocesses(): void {

    const version = ++this.listRequestVersion;

    this.loading.set(true);

    this.service.getSubprocesses()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: result => {

          if (version !== this.listRequestVersion) {
            return;
          }

          this.loading.set(false);

          if (!result.success) {

            this.subprocesses.set([]);

            this.notify(
              'error',
              result.message || 'Unable to load subprocesses.'
            );

            return;
          }

          this.subprocesses.set(result.data ?? []);
        },

        error: (error: HttpErrorResponse) => {

          if (version !== this.listRequestVersion) {
            return;
          }

          this.loading.set(false);
          this.subprocesses.set([]);

          this.showError(error);
        }

      });
  }

  // ==========================================
  // EDIT EXISTING RECORD
  // ==========================================

  edit(row: TrainingSettingRow): void {

    if (this.saving() || this.deleting()) {
      return;
    }

    // GET API: ProcessTraining
    // POST API: ProcessId
    const processId = row.processTraining ?? 0;

    // SubProcess ParentId identifies its Module.
    // Legacy records directly under a Process
    // will have no Module selected.
    const moduleId =
      this.mode() === 'subprocess'
        ? this.getModuleId(row)
        : null;

    const isVideo =
      this.mode() === 'subprocess' &&
      row.vFlag === 1;

    const videoId = isVideo
      ? row.videoId ?? ''
      : '';

    // Disable form events during reset to prevent
    // the Process change from clearing Module.
    this.form.reset({

      vId: row.vId,
      processId,
      moduleId,
      training: row.training,
      isVideo,
      videoId

    }, {
      emitEvent: false
    });

    this.selectedProcessId.set(processId);

    // Reapply validators for the selected mode.
    this.updateModuleValidation();
    this.setVideoValidation(isVideo);

    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  // ==========================================
  // CLEAR FORM
  // ==========================================

  clear(): void {

    if (this.saving() || this.deleting()) {
      return;
    }

    this.resetForm();
  }

  // ==========================================
  // RESET FORM
  // ==========================================

  private resetForm(): void {

    this.form.reset({

      vId: 0,
      processId: 0,
      moduleId: null,
      training: '',
      isVideo: false,
      videoId: ''

    }, {
      emitEvent: false
    });

    this.selectedProcessId.set(0);

    this.updateModuleValidation();
    this.setVideoValidation(false);

    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  // ==========================================
  // SAVE RECORD
  // ==========================================

  save(): void {

    if (this.saving() || this.deleting()) {
      return;
    }

    this.form.markAllAsTouched();

    const value = this.form.getRawValue();
    const training = value.training.trim();
    const currentMode = this.mode();

    // ========================================
    // VALIDATE PROCESS
    // ========================================

    if (
      currentMode !== 'process' &&
      value.processId <= 0
    ) {

      this.form.controls.processId.markAsTouched();

      this.notify(
        'warn',
        'Please select a process.'
      );

      return;
    }

    // ========================================
    // VALIDATE MODULE - REQUIRED
    // ========================================

    if (currentMode === 'subprocess') {

      const moduleId = value.moduleId;

      if (
        moduleId === null ||
        moduleId <= 0
      ) {

        this.form.controls.moduleId.markAsTouched();

        this.notify(
          'warn',
          'Please select a module.'
        );

        return;
      }

      // Module must belong to the chosen Process.
      const validModule = this.processModules().some(
        module => module.vId === moduleId
      );

      if (!validModule) {

        this.form.controls.moduleId.markAsTouched();

        this.notify(
          'warn',
          'Please select a valid module for the selected process.'
        );

        return;
      }
    }

    // ========================================
    // VALIDATE TRAINING NAME
    // ========================================

    if (
      !training ||
      training.length > 200 ||
      this.form.controls.training.invalid
    ) {

      this.form.controls.training.markAsTouched();

      this.notify(
        'warn',
        `Please enter a valid ${this.entityName} name.`
      );

      return;
    }

    // ========================================
    // VALIDATE VIDEO ID
    // ========================================

    if (
      currentMode === 'subprocess' &&
      value.isVideo
    ) {

      if (
        !value.videoId.trim() ||
        this.form.controls.videoId.invalid
      ) {

        this.form.controls.videoId.markAsTouched();

        this.notify(
          'warn',
          'Please enter a valid Video ID.'
        );

        return;
      }
    }

    // Final Reactive Forms validation.
    if (this.form.invalid) {

      this.notify(
        'warn',
        'Please complete all required fields.'
      );

      return;
    }

    // ========================================
    // BUILD API REQUEST
    // ========================================

    let request$: Observable<
      ServiceResultInfo<SoftSkillsSaveResponse>
    >;

    switch (currentMode) {

      // ======================================
      // PROCESS SAVE
      // ======================================

      case 'process':

        request$ = this.service.saveProcess({
          vId: value.vId,
          training
        });

        break;

      // ======================================
      // MODULE SAVE
      // ======================================

      case 'module':

        request$ = this.service.saveModule({
          vId: value.vId,
          processId: value.processId,
          training
        });

        break;

      // ======================================
      // SUBPROCESS SAVE
      // ======================================

      case 'subprocess':

        // ModuleId is guaranteed to be a valid
        // positive number by the checks above.
        request$ = this.service.saveSubprocess({

          vId: value.vId,

          processId: value.processId,

          moduleId: value.moduleId!,

          training,

          isVideo: value.isVideo,

          videoId: value.isVideo
            ? value.videoId.trim()
            : null

        });

        break;
    }

    // ========================================
    // CALL API
    // ========================================

    this.saving.set(true);

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false))
      )
      .subscribe({

        next: result => {

          if (!result.success) {

            this.notify(
              'error',
              result.message || 'Unable to save the record.'
            );

            return;
          }

          this.notify(
            'success',
            result.message ||
            `${this.entityName} saved successfully.`
          );

          // Clear the form after successful save.
          this.resetForm();

          // Refresh lists without waiting for the
          // saving flag to be reset by finalize().
          this.loadData();
        },

        error: (error: HttpErrorResponse) => {

          this.showError(error);

        }

      });
  }


  // ==========================================
  // DELETE PROCESS / MODULE / SUBPROCESS
  // ==========================================

  confirmDelete(row: TrainingSettingRow): void {
    if (this.saving() || this.deleting() || row.vId <= 0) {
      return;
    }

    const selectedMode = this.mode();
    const entityName = this.entityName;

    this.confirmationService.confirm({
      header: `Delete ${entityName}`,
      message: `Are you sure you want to delete "${row.training}"? This will deactivate the ${entityName.toLowerCase()}.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'connect-dialog-delete',
      rejectButtonStyleClass: 'connect-dialog-cancel',
      accept: () => this.deleteRecord(row.vId, selectedMode, entityName)
    });
  }

  private deleteRecord(
    vId: number,
    selectedMode: TrainingSettingMode,
    entityName: string
  ): void {
    if (this.saving() || this.deleting() || this.mode() !== selectedMode) {
      return;
    }

    let request$: Observable<ServiceResultInfo<unknown>>;

    switch (selectedMode) {
      case 'process':
        request$ = this.service.deleteProcess(vId);
        break;
      case 'module':
        request$ = this.service.deleteModule(vId);
        break;
      case 'subprocess':
        request$ = this.service.deleteSubprocess(vId);
        break;
    }

    this.deleting.set(true);
    this.deletingId.set(vId);

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.deleting.set(false);
          this.deletingId.set(null);
        })
      )
      .subscribe({
        next: result => {
          if (!result.success) {
            this.notify('error', result.message || `Unable to delete ${entityName}.`);
            return;
          }

          this.notify('success', result.message || `${entityName} deleted successfully.`);

          // Don't let an in-flight response for a previous route replace current data.
          if (this.mode() !== selectedMode) {
            return;
          }

          // When deleting the row currently being edited, clear the edit form.
          if (this.form.controls.vId.value === vId) {
            this.resetForm();
          }

          this.loadData();
        },
        error: (error: HttpErrorResponse) => this.showError(error)
      });
  }

  // ==========================================
  // DISPLAY PROCESS NAME
  // ==========================================

  getProcessName(
    processId?: number | null
  ): string {

    if (
      processId == null ||
      processId <= 0
    ) {
      return '-';
    }

    return this.processes().find(
      process => process.vId === processId
    )?.training ?? '-';
  }

  // ==========================================
  // GET MODULE ID FROM SUBPROCESS ROW
  // ==========================================

  getModuleId(
    row: TrainingSettingRow
  ): number | null {

    if (
      row.parentId == null ||
      row.processTraining == null
    ) {
      return null;
    }

    // Legacy SubProcess directly under Process.
    if (row.parentId === row.processTraining) {
      return null;
    }

    return row.parentId;
  }

  // ==========================================
  // DISPLAY MODULE NAME
  // ==========================================

  getModuleName(
    row: TrainingSettingRow
  ): string {

    const moduleId = this.getModuleId(row);

    if (moduleId === null) {
      return '-';
    }

    return this.modules().find(
      module => module.vId === moduleId
    )?.training ?? `Module ${moduleId}`;
  }

  // ==========================================
  // TOAST NOTIFICATION
  // ==========================================

  private notify(
    severity: 'success' | 'error' | 'warn',
    detail: string
  ): void {

    this.messages.add({

      severity,

      summary:
        severity === 'success'
          ? 'Success'
          : severity === 'warn'
            ? 'Validation'
            : 'Error',

      detail

    });
  }

  // ==========================================
  // API ERROR HANDLING
  // ==========================================

  private showError(
    error: HttpErrorResponse
  ): void {

    const message = error.error?.message;

    this.notify(
      'error',
      typeof message === 'string' && message.trim()
        ? message
        : 'Unable to communicate with the API.'
    );
  }
}
