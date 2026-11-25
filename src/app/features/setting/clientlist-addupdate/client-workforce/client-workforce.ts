
import {
  Component,
  computed,
  input,
  model,
  signal
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';

export interface WorkforceUser {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  designation: string;
  active: boolean;
}

export interface WorkforceAssignment {
  id: number;
  userId: number;
  username: string;
  fullName: string;
  email: string;
  designation: string;
  assignmentType: string;
  assignedDate: string;
  active: boolean;
}

@Component({
  selector: 'app-client-workforce',
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    InputTextModule,
    SelectModule
  ],
  templateUrl: './client-workforce.html'
})
export class ClientWorkforce {

  // Values passed from Client Management
  readonly clientId = input<number>(0);
  readonly clientName = input<string>('');

  // Parent can bind using [(assignments)]
  readonly assignments = model<WorkforceAssignment[]>([]);

  // Demo users - replace with User Management API later
  readonly users = signal<WorkforceUser[]>([
    {
      id: 1,
      username: 'john.smith',
      firstName: 'John',
      lastName: 'Smith',
      email: 'john@example.com',
      designation: 'Processor',
      active: true
    },
    {
      id: 2,
      username: 'mary.johnson',
      firstName: 'Mary',
      lastName: 'Johnson',
      email: 'mary@example.com',
      designation: 'Team Lead',
      active: true
    },
    {
      id: 3,
      username: 'david.wilson',
      firstName: 'David',
      lastName: 'Wilson',
      email: 'david@example.com',
      designation: 'Senior Processor',
      active: true
    },
    {
      id: 4,
      username: 'sarah.brown',
      firstName: 'Sarah',
      lastName: 'Brown',
      email: 'sarah@example.com',
      designation: 'Quality Analyst',
      active: true
    },
    {
      id: 5,
      username: 'michael.davis',
      firstName: 'Michael',
      lastName: 'Davis',
      email: 'michael@example.com',
      designation: 'Manager',
      active: true
    }
  ]);



  readonly selectedUserId = signal<number | null>(null);
  readonly assignmentType = signal('Permanent');
  readonly searchText = signal('');
  readonly message = signal('');
  readonly messageType = signal<'success' | 'error'>('success');

  readonly assignmentTypes = [
    'Permanent',
    'Temporary',
    'Backup'
  ];

  readonly userOptions = computed(() =>
    this.availableUsers().map(user => ({
      label: `${user.firstName} ${user.lastName} (${user.username})`,
      value: user.id
    }))
  );

  readonly assignmentTypeOptions = this.assignmentTypes.map(type => ({
    label: type,
    value: type
  }));

  // Users not currently assigned to this client
  readonly availableUsers = computed(() => {
    const assignedIds = new Set(
      this.assignments().map(x => x.userId)
    );

    return this.users().filter(
      user => user.active && !assignedIds.has(user.id)
    );
  });

  readonly filteredAssignments = computed(() => {
    const search = this.searchText().trim().toLowerCase();

    if (!search) {
      return this.assignments();
    }

    return this.assignments().filter(item =>
      item.username.toLowerCase().includes(search) ||
      item.fullName.toLowerCase().includes(search) ||
      item.email.toLowerCase().includes(search) ||
      item.designation.toLowerCase().includes(search)
    );
  });

  readonly totalAssigned = computed(
    () => this.assignments().length
  );

  readonly activeAssigned = computed(
    () => this.assignments().filter(x => x.active).length
  );

  assignUser(): void {

    const userId = this.selectedUserId();

    if (userId === null) {
      this.showMessage('error', 'Please select a user.');
      return;
    }

    const user = this.users().find(x => x.id === userId);

    if (!user || !user.active) {
      this.showMessage('error', 'Selected user is unavailable.');
      return;
    }

    const alreadyAssigned = this.assignments().some(
      x => x.userId === userId
    );

    if (alreadyAssigned) {
      this.showMessage('error', 'User already assigned.');
      return;
    }

    const newId =
      Math.max(0, ...this.assignments().map(x => x.id)) + 1;

    const newAssignment: WorkforceAssignment = {
      id: newId,
      userId: user.id,
      username: user.username,
      fullName: `${user.firstName} ${user.lastName}`,
      email: user.email,
      designation: user.designation,
      assignmentType: this.assignmentType(),
      assignedDate: new Date().toISOString().slice(0, 10),
      active: true
    };

    this.assignments.update(current => [
      ...current,
      newAssignment
    ]);

    this.selectedUserId.set(null);
    this.assignmentType.set('Permanent');

    this.showMessage('success', 'User assigned successfully.');
  }

  removeAssignment(id: number): void {

    this.assignments.update(current =>
      current.filter(item => item.id !== id)
    );

    this.showMessage('success', 'User unassigned successfully.');
  }

  toggleStatus(id: number): void {

    this.assignments.update(current =>
      current.map(item =>
        item.id === id
          ? { ...item, active: !item.active }
          : item
      )
    );
  }

  private showMessage(
    type: 'success' | 'error',
    text: string
  ): void {
    this.messageType.set(type);
    this.message.set(text);
  }

  clearMessage(): void {
    this.message.set('');
  }
}
