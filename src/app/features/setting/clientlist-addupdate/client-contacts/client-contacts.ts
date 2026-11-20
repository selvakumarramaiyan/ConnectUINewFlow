import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ClientContact } from '../../client-data.store';

@Component({
  selector: 'app-client-contacts', standalone: true,
  imports: [ReactiveFormsModule], templateUrl: './client-contacts.html'
})
export class ClientContacts {
  private fb = inject(FormBuilder);
  @Input() contacts: ClientContact[] = [];
  @Output() contactsChange = new EventEmitter<ClientContact[]>();
  editingId: number | null = null;
  readonly form = this.fb.nonNullable.group({
    contactName: ['', Validators.required],
    designation: [''], contactNumber: [''], email: ['', Validators.email]
  });

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    if (this.editingId !== null) {
      this.contactsChange.emit(this.contacts.map(x => x.id === this.editingId ? { ...value, id: x.id } : x));
    } else {
      const id = Math.max(0, ...this.contacts.map(x => x.id)) + 1;
      this.contactsChange.emit([...this.contacts, { ...value, id }]);
    }
    this.cancelEdit();
  }

  edit(item: ClientContact): void {
    this.editingId = item.id;
    this.form.patchValue(item);
  }

  remove(id: number): void {
    this.contactsChange.emit(this.contacts.filter(x => x.id !== id));
    if (this.editingId === id) this.cancelEdit();
  }

  cancelEdit(): void {
    this.editingId = null;
    this.form.reset();
  }
}
