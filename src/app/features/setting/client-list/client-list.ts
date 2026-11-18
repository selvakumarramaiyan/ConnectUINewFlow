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




  async exportExcel(): Promise<void> {
    const clients = this.filteredClients();

    if (!clients.length) {
      this.messageService.add({
        severity: 'warn',
        summary: 'No Data',
        detail: 'No clients available to export.',
        life: 3000
      });
      return;
    }

    try {
      // Dynamically load ExcelJS
      const ExcelJS = await import('exceljs');

      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'CONNECT';
      workbook.created = new Date();

      const worksheet = workbook.addWorksheet('Clients');

      // Convert MM-DD-YYYY into a valid Date object
      const parseDate = (value: string): Date | null => {
        if (!value?.trim()) {
          return null;
        }

        const match = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(value.trim());

        if (!match) {
          return null;
        }

        const month = Number(match[1]);
        const day = Number(match[2]);
        const year = Number(match[3]);

        const result = new Date(year, month - 1, day);

        // Reject invalid dates
        if (
          result.getFullYear() !== year ||
          result.getMonth() !== month - 1 ||
          result.getDate() !== day
        ) {
          return null;
        }

        return result;
      };

      // Define Excel columns and data types
      worksheet.columns = [
        {
          header: 'Client ID',
          key: 'id',
          width: 15,
          style: { numFmt: '0' }
        },
        {
          header: 'Client Name',
          key: 'clientName',
          width: 36,
          style: { numFmt: '@' }
        },
        {
          header: 'Type of Client',
          key: 'clientType',
          width: 38,
          style: { numFmt: '@' }
        },
        {
          header: 'Effective Date',
          key: 'effectiveDate',
          width: 20,
          style: { numFmt: 'mm/dd/yyyy' }
        },
        {
          header: 'Created By',
          key: 'createdBy',
          width: 28,
          style: { numFmt: '@' }
        },
        {
          header: 'Created Date',
          key: 'createdDate',
          width: 20,
          style: { numFmt: 'mm/dd/yyyy' }
        },
        {
          header: 'Status',
          key: 'status',
          width: 16,
          style: { numFmt: '@' }
        }
      ];

      // Add client data
      clients.forEach(client => {
        worksheet.addRow({
          id: client.id, // Actual Excel number
          clientName: client.clientName ?? '',
          clientType: client.clientType ?? '',
          effectiveDate: parseDate(client.effectiveDate),
          createdBy: client.createdBy ?? '',
          createdDate: parseDate(client.createdDate),
          status: client.active ? 'Active' : 'Inactive'
        });
      });

      // Apply purple header styling
      const headerRow = worksheet.getRow(1);
      headerRow.height = 30;

      headerRow.eachCell({ includeEmpty: true }, cell => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF7022E8' }
        };

        cell.font = {
          name: 'Arial',
          size: 11,
          bold: true,
          color: { argb: 'FFFFFFFF' }
        };

        cell.alignment = {
          vertical: 'middle',
          horizontal: 'center'
        };

        cell.border = {
          bottom: {
            style: 'thin',
            color: { argb: 'FFD8B4FE' }
          }
        };
      });

      // Style data rows
      for (
        let rowNumber = 2;
        rowNumber <= worksheet.rowCount;
        rowNumber++
      ) {
        const row = worksheet.getRow(rowNumber);
        row.height = 23;

        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          cell.font = {
            name: 'Arial',
            size: 10,
            color: { argb: 'FF25314D' }
          };

          cell.border = {
            bottom: {
              style: 'hair',
              color: { argb: 'FFE9E3F2' }
            }
          };

          cell.alignment = {
            vertical: 'middle',
            horizontal: 'left'
          };

          // Alternating row background
          if (rowNumber % 2 === 0) {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFF9F7FF' }
            };
          }

          // Client ID - Numeric format
          if (colNumber === 1) {
            cell.numFmt = '0';
            cell.alignment = {
              horizontal: 'center',
              vertical: 'middle'
            };
          }

          // Date columns - Excel Date format
          else if (colNumber === 4 || colNumber === 6) {
            cell.numFmt = 'mm/dd/yyyy';
            cell.alignment = {
              horizontal: 'center',
              vertical: 'middle'
            };
          }

          // Text columns
          else {
            cell.numFmt = '@';
          }
        });

        // Status color
        const statusCell = row.getCell(7);
        const isActive = statusCell.value === 'Active';

        statusCell.font = {
          name: 'Arial',
          size: 10,
          bold: true,
          color: {
            argb: isActive ? 'FF15803D' : 'FF64748B'
          }
        };

        statusCell.alignment = {
          horizontal: 'center',
          vertical: 'middle'
        };
      }

      // Enable filters for all 7 columns
      worksheet.autoFilter = {
        from: 'A1',
        to: 'G1'
      };

      // Freeze the first row
      worksheet.views = [
        {
          state: 'frozen',
          ySplit: 1
        }
      ];

      // Generate Excel file
      const buffer = await workbook.xlsx.writeBuffer();

      const blob = new Blob(
        [buffer as BlobPart],
        {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        }
      );

      // Download Excel
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download = 'CONNECT_Client_List.xlsx';

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);

      this.messageService.add({
        severity: 'success',
        summary: 'Export Completed',
        detail: 'Client list exported successfully.',
        life: 3000
      });

    } catch (error) {
      console.error('Excel export failed:', error);

      this.messageService.add({
        severity: 'error',
        summary: 'Export Failed',
        detail: 'Unable to export the client list.',
        life: 3000
      });
    }
  }



}
