import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ClientProcess, ClientSubprocess } from '../../client-data.store';

@Component({
  selector: 'app-client-processes', standalone: true,
  imports: [ReactiveFormsModule], templateUrl: './client-processes.html'
})
export class ClientProcesses {
  private fb = inject(FormBuilder);
  @Input() processes: ClientProcess[] = [];
  @Input() subprocesses: ClientSubprocess[] = [];
  @Output() processesChange = new EventEmitter<ClientProcess[]>();
  @Output() subprocessesChange = new EventEmitter<ClientSubprocess[]>();
  editingProcessId: number | null = null;
  editingSubprocessId: number | null = null;
  readonly processNames = ['Meetings & Trainings', 'Payroll Administration', 'HR Administration', 'Benefits Administration', 'Finance & Accounts'];
  readonly subprocessNames = ['Meetings & Trainings', 'Payroll Administration', 'Payroll Input Review', 'Payroll Processing', 'Payroll Auditing', 'Benefits Enrollment'];

  readonly processForm = this.fb.nonNullable.group({
    processName: ['', Validators.required], fte: [0, [Validators.min(0)]],
    effectiveDate: [''], active: [true]
  });
  readonly subprocessForm = this.fb.nonNullable.group({
    processName: ['', Validators.required], subprocessName: ['', Validators.required],
    effectiveDate: [''], active: [true]
  });

  saveProcess(): void {
    this.processForm.markAllAsTouched();
    if (this.processForm.invalid) return;
    const value = this.processForm.getRawValue();
    if (this.editingProcessId !== null) {
      this.processesChange.emit(this.processes.map(x => x.id === this.editingProcessId ? { ...value, id: x.id } : x));
    } else {
      const id = Math.max(0, ...this.processes.map(x => x.id)) + 1;
      this.processesChange.emit([...this.processes, { ...value, id }]);
    }
    this.cancelProcessEdit();
  }
  editProcess(item: ClientProcess): void {
    this.editingProcessId = item.id;
    this.processForm.patchValue(item);
  }
  removeProcess(id: number): void {
    this.processesChange.emit(this.processes.filter(x => x.id !== id));
    if (this.editingProcessId === id) this.cancelProcessEdit();
  }
  cancelProcessEdit(): void {
    this.editingProcessId = null;
    this.processForm.reset();
  }

  saveSubprocess(): void {
    this.subprocessForm.markAllAsTouched();
    if (this.subprocessForm.invalid) return;
    const value = this.subprocessForm.getRawValue();
    if (this.editingSubprocessId !== null) {
      this.subprocessesChange.emit(this.subprocesses.map(x => x.id === this.editingSubprocessId ? { ...value, id: x.id } : x));
    } else {
      const id = Math.max(0, ...this.subprocesses.map(x => x.id)) + 1;
      this.subprocessesChange.emit([...this.subprocesses, { ...value, id }]);
    }
    this.cancelSubprocessEdit();
  }
  editSubprocess(item: ClientSubprocess): void {
    this.editingSubprocessId = item.id;
    this.subprocessForm.patchValue(item);
  }
  removeSubprocess(id: number): void {
    this.subprocessesChange.emit(this.subprocesses.filter(x => x.id !== id));
    if (this.editingSubprocessId === id) this.cancelSubprocessEdit();
  }
  cancelSubprocessEdit(): void {
    this.editingSubprocessId = null;
    this.subprocessForm.reset();
  }
}
