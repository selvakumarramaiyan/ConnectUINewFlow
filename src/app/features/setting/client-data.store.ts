import { Injectable, signal } from '@angular/core';

export interface ClientContact {
  id: number;
  contactName: string;
  designation: string;
  contactNumber: string;
  email: string;
}
export interface ClientProcess {
  id: number;
  processName: string;
  fte: number;
  effectiveDate: string;
  active: boolean;
}
export interface ClientSubprocess {
  id: number;
  processName: string;
  subprocessName: string;
  effectiveDate: string;
  active: boolean;
}
export interface ClientActivity {
  id: number;
  activityName: string;
  activityDate: string;
  status: string;
  remarks: string;
}
export interface ClientDocument {
  id: number;
  fileName: string;
  documentType: string;
  addedDate: string;
  size: number;
}
export interface ClientRecord {
  id: number;
  clientName: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  clientType: string;
  effectiveDate: string; // yyyy-MM-dd (for native date input)
  active: boolean;
  createdBy: string;
  createdDate: string;
  contacts: ClientContact[];
  processes: ClientProcess[];
  subprocesses: ClientSubprocess[];
  activities: ClientActivity[];
  documents: ClientDocument[];
}

const seed: ClientRecord[] = [
  {
    id: 1, clientName: 'Abel HR Services', address: '2 Corporate Drive', city: 'Cranbury',
    state: 'NJ', zip: '08512-3604', phone: '800-400-1968',
    clientType: 'Professional Employer Organization', effectiveDate: '2026-01-01',
    active: true, createdBy: '', createdDate: '', contacts: [],
    processes: [
      { id: 1, processName: 'Meetings & Trainings', fte: 1, effectiveDate: '2025-10-15', active: true },
      { id: 2, processName: 'Payroll Administration', fte: 2, effectiveDate: '2025-10-15', active: true }
    ],
    subprocesses: [], activities: [], documents: []
  },
  {
    id: 2, clientName: 'AdvanStaff HR', address: '', city: '', state: '', zip: '', phone: '',
    clientType: 'PEO', effectiveDate: '2026-04-30', active: true,
    createdBy: 'Sudha Sathish', createdDate: '2026-05-01',
    contacts: [], processes: [], subprocesses: [], activities: [], documents: []
  },
  {
    id: 3, clientName: 'Alcott HR Management LLC', address: '', city: '', state: '', zip: '', phone: '',
    clientType: 'PEO', effectiveDate: '2022-06-01', active: true,
    createdBy: 'Sudha Sathish', createdDate: '2026-04-16',
    contacts: [], processes: [], subprocesses: [], activities: [], documents: []
  }
];

function copyClient(client: ClientRecord): ClientRecord {
  return {
    ...client,
    contacts: client.contacts.map(x => ({ ...x })),
    processes: client.processes.map(x => ({ ...x })),
    subprocesses: client.subprocesses.map(x => ({ ...x })),
    activities: client.activities.map(x => ({ ...x })),
    documents: client.documents.map(x => ({ ...x }))
  };
}

@Injectable({ providedIn: 'root' })
export class ClientDataStore {
  readonly clients = signal<ClientRecord[]>(seed.map(copyClient));

  getById(id: number): ClientRecord | undefined {
    const item = this.clients().find(x => x.id === id);
    return item ? copyClient(item) : undefined;
  }

  save(client: ClientRecord): number {
    const existing = client.id > 0 && this.clients().some(x => x.id === client.id);
    if (existing) {
      this.clients.update(items => items.map(x => x.id === client.id ? copyClient(client) : x));
      return client.id;
    }
    const id = Math.max(0, ...this.clients().map(x => x.id)) + 1;
    this.clients.update(items => [...items, copyClient({ ...client, id })]);
    return id;
  }

  setActive(id: number, active: boolean): void {
    this.clients.update(items => items.map(x => x.id === id ? { ...x, active } : x));
  }
}
