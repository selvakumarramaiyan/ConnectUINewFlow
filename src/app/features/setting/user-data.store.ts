
import { Injectable, signal } from '@angular/core';

export interface UserRecord {
  id: number;
  userId: string;
  firstName: string;
  lastName: string;
  designation: string;
  email: string;
  phone: string;
  location: string;
  reportingManager: string;
  superManager: string;
  practiceArea: string;
  dateOfJoining: Date | null;
  shiftType: string;
  isManager: boolean;
  mis: boolean;
  entity: string;
  spli: boolean;
  role: string;
  active: boolean;
  photoName: string;
}

const SAMPLE_USERS: UserRecord[] = [
  {
    id: 201,
    userId: 'abram@stafflink.net',
    firstName: 'Abram',
    lastName: 'Finkelstein',
    designation: 'Client Login',
    email: 'abram@stafflink.net',
    phone: '(999) 999-9999',
    location: '',
    reportingManager: '',
    superManager: '',
    practiceArea: '',
    dateOfJoining: null,
    shiftType: '',
    isManager: false,
    mis: false,
    entity: 'CogNet',
    spli: false,
    role: 'Client',
    active: true,
    photoName: ''
  },
  {
    id: 566,
    userId: 'acasco@engageinsuranceagency.com',
    firstName: 'Alex',
    lastName: 'Casco',
    designation: 'Client Manager',
    email: 'acasco@engageinsuranceagency.com',
    phone: '(999) 999-9999',
    location: '',
    reportingManager: '',
    superManager: '',
    practiceArea: '',
    dateOfJoining: null,
    shiftType: '',
    isManager: false,
    mis: false,
    entity: 'CogNet',
    spli: false,
    role: 'Client',
    active: true,
    photoName: ''
  },
  {
    id: 650,
    userId: 'adam.delano@onedigital.com',
    firstName: 'Adam',
    lastName: 'Delano',
    designation: 'Client',
    email: 'adam.delano@onedigital.com',
    phone: '(999) 999-9999',
    location: '',
    reportingManager: '',
    superManager: '',
    practiceArea: '',
    dateOfJoining: null,
    shiftType: '',
    isManager: false,
    mis: false,
    entity: 'CogNet',
    spli: false,
    role: 'Client',
    active: true,
    photoName: ''
  },
  {
    id: 1243,
    userId: 'C0001',
    firstName: 'Demo',
    lastName: 'Manager',
    designation: 'Managing Director',
    email: 'demo.manager@example.com',
    phone: '9000000000',
    location: 'Chennai',
    reportingManager: '',
    superManager: '',
    practiceArea: 'Operations',
    dateOfJoining: null,
    shiftType: 'General',
    isManager: true,
    mis: false,
    entity: 'CogNet',
    spli: false,
    role: 'Manager',
    active: true,
    photoName: ''
  }
];

@Injectable({ providedIn: 'root' })
export class UserDataStore {
  readonly users = signal<UserRecord[]>([...SAMPLE_USERS]);

  getById(id: number): UserRecord | undefined {
    return this.users().find(user => user.id === id);
  }

  save(user: UserRecord): number {
    const existing = this.getById(user.id);

    if (existing) {
      this.users.update(users =>
        users.map(item => item.id === user.id ? user : item)
      );
      return user.id;
    }

    const nextId = Math.max(0, ...this.users().map(item => item.id)) + 1;
    this.users.update(users => [...users, { ...user, id: nextId }]);
    return nextId;
  }

  delete(id: number): void {
    this.users.update(users => users.filter(user => user.id !== id));
  }
}
