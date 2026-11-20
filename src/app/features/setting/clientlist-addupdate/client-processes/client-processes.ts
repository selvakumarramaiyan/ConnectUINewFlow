
import {
  Component,
  EventEmitter,
  Input,
  Output,
  inject
} from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  ClientProcess,
  ClientSubprocess
} from '../../client-data.store';

@Component({
  selector: 'app-client-processes',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './client-processes.html'
})
export class ClientProcesses {

  private readonly fb = inject(FormBuilder);

  // Parent component bindings
  @Input() processes: ClientProcess[] = [];
  @Input() subprocesses: ClientSubprocess[] = [];

  @Output() processesChange =
    new EventEmitter<ClientProcess[]>();

  @Output() subprocessesChange =
    new EventEmitter<ClientSubprocess[]>();

  // Editing states
  editingProcessId: number | null = null;
  editingSubprocessId: number | null = null;

  // Process dropdown options
  readonly processNames: string[] = [
    'Meetings & Trainings',
    'Payroll Administration',
    'HR Administration',
    'Benefits Administration',
    'Finance & Accounts'
  ];

  // Subprocess dropdown options
  readonly subprocessNames: string[] = [
    'Meetings & Trainings',
    'Payroll Administration',
    'Payroll Input Review',
    'Payroll Processing',
    'Payroll Auditing',
    'Benefits Enrollment'
  ];

  // Process form
  readonly processForm = this.fb.nonNullable.group({
    processName: ['', Validators.required],
    fte: [0, [Validators.min(0)]],
    effectiveDate: [''],
    active: [true]
  });

  // Subprocess form
  readonly subprocessForm = this.fb.nonNullable.group({
    processName: ['', Validators.required],
    subprocessName: ['', Validators.required],
    effectiveDate: [''],
    active: [true]
  });

  // ==============================
  // PROCESS - ADD / UPDATE
  // ==============================

  saveProcess(): void {

    this.processForm.markAllAsTouched();

    if (this.processForm.invalid) {
      return;
    }

    const value = this.processForm.getRawValue();

    if (this.editingProcessId !== null) {

      // Update existing process
      const updatedProcesses = this.processes.map(item =>
        item.id === this.editingProcessId
          ? {
              ...item,
              ...value,
              id: item.id
            }
          : item
      );

      this.processesChange.emit(updatedProcesses);

    } else {

      // Generate ID for demo records
      const newId = Math.max(
        0,
        ...this.processes.map(item => item.id)
      ) + 1;

      const newProcess: ClientProcess = {
        ...value,
        id: newId
      };

      this.processesChange.emit([
        ...this.processes,
        newProcess
      ]);
    }

    this.cancelProcessEdit();
  }

  // Edit process
  editProcess(item: ClientProcess): void {

    this.editingProcessId = item.id;

    this.processForm.patchValue({
      processName: item.processName,
      fte: item.fte,
      effectiveDate: item.effectiveDate,
      active: item.active
    });
  }

  // Delete process
  removeProcess(id: number): void {

    const updatedProcesses = this.processes.filter(
      item => item.id !== id
    );

    this.processesChange.emit(updatedProcesses);

    if (this.editingProcessId === id) {
      this.cancelProcessEdit();
    }
  }

  // Reset process form
  cancelProcessEdit(): void {

    this.editingProcessId = null;

    this.processForm.reset({
      processName: '',
      fte: 0,
      effectiveDate: '',
      active: true
    });
  }

  // ==============================
  // SUBPROCESS - ADD / UPDATE
  // ==============================

  saveSubprocess(): void {

    this.subprocessForm.markAllAsTouched();

    if (this.subprocessForm.invalid) {
      return;
    }

    const value = this.subprocessForm.getRawValue();

    if (this.editingSubprocessId !== null) {

      // Update existing subprocess
      const updatedSubprocesses = this.subprocesses.map(item =>
        item.id === this.editingSubprocessId
          ? {
              ...item,
              ...value,
              id: item.id
            }
          : item
      );

      this.subprocessesChange.emit(updatedSubprocesses);

    } else {

      // Generate ID for demo records
      const newId = Math.max(
        0,
        ...this.subprocesses.map(item => item.id)
      ) + 1;

      const newSubprocess: ClientSubprocess = {
        ...value,
        id: newId
      };

      this.subprocessesChange.emit([
        ...this.subprocesses,
        newSubprocess
      ]);
    }

    this.cancelSubprocessEdit();
  }

  // Edit subprocess
  editSubprocess(item: ClientSubprocess): void {

    this.editingSubprocessId = item.id;

    this.subprocessForm.patchValue({
      processName: item.processName,
      subprocessName: item.subprocessName,
      effectiveDate: item.effectiveDate,
      active: item.active
    });
  }

  // Delete subprocess
  removeSubprocess(id: number): void {

    const updatedSubprocesses = this.subprocesses.filter(
      item => item.id !== id
    );

    this.subprocessesChange.emit(updatedSubprocesses);

    if (this.editingSubprocessId === id) {
      this.cancelSubprocessEdit();
    }
  }

  // Reset subprocess form
  cancelSubprocessEdit(): void {

    this.editingSubprocessId = null;

    this.subprocessForm.reset({
      processName: '',
      subprocessName: '',
      effectiveDate: '',
      active: true
    });
  }
}
