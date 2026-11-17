import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TableModule } from 'primeng/table';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ConfirmationService, MessageService } from 'primeng/api';
//import * as XLSX from 'xlsx';

interface ClientRecord {
  id: number;
  clientName: string;
  clientType: string;
  effectiveDate: string;
  createdBy: string;
  createdDate: string;
  active: boolean;
}

@Component({
  selector: 'app-client-list',
  standalone: true,
  imports: [FormsModule,
    TableModule,
    InputTextModule,
    ButtonModule,
    TagModule,
    ToastModule,
    ConfirmDialogModule,
    ToggleSwitchModule],
  providers: [ConfirmationService, MessageService],
  templateUrl: './client-list.html',
})
export class ClientList {
  private readonly router = inject(Router);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);

  readonly showInactive = signal(false);

  readonly clients = signal<ClientRecord[]>([
    {
      id: 1,
      clientName: 'Abel HR Services',
      clientType: 'Professional Employer Organization',
      effectiveDate: '01-01-2026',
      createdBy: '',
      createdDate: '',
      active: true
    },
    {
      id: 2,
      clientName: 'AdvanStaff HR',
      clientType: 'PEO',
      effectiveDate: '04-30-2026',
      createdBy: 'Sudha Sathish',
      createdDate: '05-01-2026',
      active: true
    },
    {
      id: 3,
      clientName: 'Alcott HR Management LLC',
      clientType: 'PEO',
      effectiveDate: '06-01-2022',
      createdBy: 'Sudha Sathish',
      createdDate: '04-16-2026',
      active: true
    },
    {
      id: 4,
      clientName: 'All Insurance Underwriters',
      clientType: 'Service Provider',
      effectiveDate: '04-10-2012',
      createdBy: 'Jegan Thulasi Lingam',
      createdDate: '09-06-2018',
      active: true
    },
    {
      id: 5,
      clientName: 'Astrya Global, Inc',
      clientType: 'Staffing Provider',
      effectiveDate: '05-06-2025',
      createdBy: 'Sudha Sathish',
      createdDate: '05-14-2025',
      active: true
    },
    {
      id: 6,
      clientName: 'Ataraxis PEO',
      clientType: 'PEO',
      effectiveDate: '06-18-2025',
      createdBy: 'Super Admin',
      createdDate: '08-01-2025',
      active: true
    },
    {
      id: 7,
      clientName: 'Audax HR',
      clientType: 'HRO',
      effectiveDate: '10-01-2025',
      createdBy: 'Sudha Sathish',
      createdDate: '11-06-2025',
      active: true
    },
    {
      id: 8,
      clientName: 'BeneSkill, LLC',
      clientType: '',
      effectiveDate: '',
      createdBy: 'Sudha Sathish',
      createdDate: '03-05-2026',
      active: true
    },
    {
      id: 9,
      clientName: 'BixbyZane',
      clientType: 'PEO',
      effectiveDate: '06-15-2017',
      createdBy: '',
      createdDate: '10-17-2017',
      active: true
    },
    {
      id: 10,
      clientName: 'Choice HR',
      clientType: 'PEO',
      effectiveDate: '10-13-2020',
      createdBy: '',
      createdDate: '02-01-2021',
      active: true
    },
    {
      id: 11,
      clientName: 'CLEAR Employer Services LLC',
      clientType: 'PEO',
      effectiveDate: '10-07-2026',
      createdBy: 'Sudha Sathish',
      createdDate: '10-08-2026',
      active: true
    },
    {
      id: 12,
      clientName: 'CogNet',
      clientType: '',
      effectiveDate: '',
      createdBy: 'Super Admin',
      createdDate: '09-26-2023',
      active: true
    },
    {
      id: 13,
      clientName: 'Colorado Standby',
      clientType: 'Power Generation / Generator',
      effectiveDate: '10-11-2019',
      createdBy: 'Lilli Nagarajan',
      createdDate: '12-18-2019',
      active: true
    },
    {
      id: 14,
      clientName: 'Decision HR',
      clientType: 'PEO',
      effectiveDate: '08-25-2023',
      createdBy: 'Anthony Raj Selvaraj',
      createdDate: '08-23-2023',
      active: true
    },
    {
      id: 15,
      clientName: 'DEUTZ',
      clientType: 'Engine Manufacturer / Industrial',
      effectiveDate: '01-06-2021',
      createdBy: 'Jegan Thulasi Lingam',
      createdDate: '03-29-2021',
      active: true
    },
    {
      id: 16,
      clientName: 'Digital Insurance, LLC',
      clientType: 'Employee Benefits / Insurance',
      effectiveDate: '01-01-2026',
      createdBy: 'Sudha Sathish',
      createdDate: '01-20-2026',
      active: true
    },
    {
      id: 17,
      clientName: 'DINSMORE STEEL LLC',
      clientType: 'PEO',
      effectiveDate: '08-28-2025',
      createdBy: 'Sudha Sathish',
      createdDate: '09-02-2025',
      active: true
    },
    {
      id: 18,
      clientName: 'Emplova, Inc',
      clientType: 'PEO',
      effectiveDate: '09-16-2025',
      createdBy: 'Sudha Sathish',
      createdDate: '09-24-2025',
      active: true
    },
    {
      id: 19,
      clientName: 'Engage PEO',
      clientType: 'PEO',
      effectiveDate: '08-26-2022',
      createdBy: 'Jegan Thulasi Lingam',
      createdDate: '08-29-2022',
      active: true
    },
    {
      id: 20,
      clientName: 'Evolve HR',
      clientType: 'HRO',
      effectiveDate: '07-29-2025',
      createdBy: 'Sudha Sathish',
      createdDate: '07-01-2025',
      active: true
    }
  ]);

  readonly filteredClients = computed(() =>
    this.showInactive()
      ? this.clients()
      : this.clients().filter(client => client.active)
  );

  readonly searchFields = [
    'clientName',
    'clientType',
    'effectiveDate',
    'createdBy',
    'createdDate'
  ];

  addClient(): void {
    void this.router.navigateByUrl('/app/connect/setting/client-management/add');
  }

  editClient(client: ClientRecord): void {
    void this.router.navigate([
      '/app/connect/setting/client-management',
      client.id,
      'edit'
    ]);
  }

  deleteClient(client: ClientRecord): void {
    this.confirmationService.confirm({
      header: 'Delete Client',
      message: `Are you sure you want to deactivate ${client.clientName}?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.clients.update(items =>
          items.map(item =>
            item.id === client.id
              ? { ...item, active: false }
              : item
          )
        );

        this.messageService.add({
          severity: 'success',
          summary: 'Deactivated',
          detail: 'Client marked as inactive in demo data.',
          life: 3000
        });
      }
    });
  }

  restoreClient(client: ClientRecord): void {
    this.clients.update(items =>
      items.map(item =>
        item.id === client.id
          ? { ...item, active: true }
          : item
      )
    );

    this.messageService.add({
      severity: 'success',
      summary: 'Restored',
      detail: 'Client restored in demo data.',
      life: 3000
    });
  }

  exportExcel(): void {
    const rows = this.filteredClients().map(client => ({
      'Client Name': client.clientName,
      'Type of Client': client.clientType,
      'Effective Date': client.effectiveDate,
      'Created By': client.createdBy,
      'Created Date': client.createdDate,
      'Status': client.active ? 'Active' : 'Inactive'
    }));

    if (!rows.length) {
      this.messageService.add({
        severity: 'warn',
        summary: 'No Data',
        detail: 'No clients available to export.',
        life: 3000
      });
      return;
    }

    //const worksheet = XLSX.utils.json_to_sheet(rows);
    //const workbook = XLSX.utils.book_new();

    //XLSX.utils.book_append_sheet(workbook, worksheet, 'Clients');
    //XLSX.writeFile(workbook, 'CONNECT_Client_List.xlsx');
  }
}
