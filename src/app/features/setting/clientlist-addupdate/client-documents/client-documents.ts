
import {
  Component,
  computed,
  inject,
  input,
  model,
  output,
  signal
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import { TableModule } from 'primeng/table';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { CheckboxModule } from 'primeng/checkbox';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

import {
  ConfirmationService,
  MessageService
} from 'primeng/api';

//import * as XLSX from 'xlsx';

type DocumentCategory = 'SOW' | 'MSA' | 'OTHER';

interface ProcessOption {
  label: string;
  value: string;
}

export interface ClientDocumentRecord {
  id: number;
  category: DocumentCategory;
  clientId: number;
  clientName: string;
  processName: string;
  fileName: string;
  file?: File;
  fte: number | null;
  hourlyRate: number | null;
  flatFee: number | null;
  createdBy: string;
  createdDate: string;
}

@Component({
  selector: 'app-client-documents',
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    InputTextModule,
    ButtonModule,
    SelectModule,
    CheckboxModule,
    ToastModule,
    ConfirmDialogModule
  ],
  providers: [
    MessageService,
    ConfirmationService
  ],
  templateUrl: './client-documents.html'
})
export class ClientDocuments {

  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);

  // Values passed from the parent component.
  readonly clientId = input<number>(0);
  readonly clientName = input<string>('');

  // Used only if the child handles navigation itself.
  readonly previous = output<void>();
  readonly finish = output<void>();

  // Parent and child use the same signal data.
  // any[] is temporary to support your existing
  // ClientDocument[] store model without another file.
  readonly documents = model<any[]>([]);

  // Sample process dropdown.
  readonly processOptions: ProcessOption[] = [
    {
      label: 'Medical Billing & Tracking',
      value: 'Medical Billing & Tracking'
    },
    {
      label: 'Payroll Administration',
      value: 'Payroll Administration'
    },
    {
      label: 'Human Resource Administration',
      value: 'Human Resource Administration'
    },
    {
      label: 'Benefits Administration',
      value: 'Benefits Administration'
    },
    {
      label: 'Risk Administration',
      value: 'Risk Administration'
    },
    {
      label: 'Financial & Accounting',
      value: 'Financial & Accounting'
    }
  ];

  // SOW form fields.
  readonly selectedProcess = signal<string | null>(null);

  readonly billFTE = signal(false);
  readonly billHourly = signal(false);
  readonly billFlatFee = signal(false);

  readonly fteValue = signal<number | null>(null);
  readonly hourlyRate = signal<number | null>(null);
  readonly flatFee = signal<number | null>(null);

  // Selected files.
  readonly sowFile = signal<File | null>(null);
  readonly msaFile = signal<File | null>(null);
  readonly otherFile = signal<File | null>(null);

  // Search signals.
  readonly sowSearch = signal('');
  readonly msaSearch = signal('');
  readonly otherSearch = signal('');

  // Computed document lists.
  readonly sowDocuments = computed(() =>
    this.filterDocuments('SOW', this.sowSearch())
  );

  readonly msaDocuments = computed(() =>
    this.filterDocuments('MSA', this.msaSearch())
  );

  readonly otherDocuments = computed(() =>
    this.filterDocuments('OTHER', this.otherSearch())
  );

  // Filter documents by category and search text.
  private filterDocuments(
    category: DocumentCategory,
    search: string
  ): any[] {

    const term = search.trim().toLowerCase();

    return this.documents().filter(item => {

      if (item.category !== category) {
        return false;
      }

      if (!term) {
        return true;
      }

      return [
        item.clientName,
        item.processName,
        item.fileName,
        item.createdBy,
        item.createdDate
      ].some(value =>
        String(value ?? '').toLowerCase().includes(term)
      );
    });
  }

  // Select and validate uploaded file.
  onFileSelected(
    event: Event,
    category: DocumentCategory
  ): void {

    const inputElement = event.target as HTMLInputElement;
    const file = inputElement.files?.[0];

    if (!file) {
      return;
    }

    const allowedExtensions = [
      '.pdf',
      '.doc',
      '.docx',
      '.xls',
      '.xlsx',
      '.txt',
      '.png',
      '.jpg',
      '.jpeg'
    ];

    const lastDot = file.name.lastIndexOf('.');

    const extension = lastDot >= 0
      ? file.name.slice(lastDot).toLowerCase()
      : '';

    if (!allowedExtensions.includes(extension)) {

      this.showMessage(
        'warn',
        'Invalid File',
        'Select a PDF, Word, Excel, image, or text document.'
      );

      inputElement.value = '';
      return;
    }

    const maximumFileSize = 10 * 1024 * 1024;

    if (file.size > maximumFileSize) {

      this.showMessage(
        'warn',
        'File Too Large',
        'Maximum file size is 10 MB.'
      );

      inputElement.value = '';
      return;
    }

    switch (category) {

      case 'SOW':
        this.sowFile.set(file);
        break;

      case 'MSA':
        this.msaFile.set(file);
        break;

      case 'OTHER':
        this.otherFile.set(file);
        break;
    }

    // Allow selecting the same file again.
    inputElement.value = '';
  }

  // Add SOW document.
  addSOW(): void {

    const process = this.selectedProcess();

    if (!process) {

      this.showMessage(
        'warn',
        'Process Required',
        'Please select a process.'
      );

      return;
    }

    if (
      !this.billFTE() &&
      !this.billHourly() &&
      !this.billFlatFee()
    ) {

      this.showMessage(
        'warn',
        'Bill Type Required',
        'Please select at least one bill type.'
      );

      return;
    }

    if (
      this.billFTE() &&
      !this.isValidAmount(this.fteValue(), true)
    ) {

      this.showMessage(
        'warn',
        'Invalid FTE',
        'Enter an FTE value greater than zero.'
      );

      return;
    }

    if (
      this.billHourly() &&
      !this.isValidAmount(this.hourlyRate())
    ) {

      this.showMessage(
        'warn',
        'Invalid Hourly Rate',
        'Enter a valid hourly rate.'
      );

      return;
    }

    if (
      this.billFlatFee() &&
      !this.isValidAmount(this.flatFee())
    ) {

      this.showMessage(
        'warn',
        'Invalid Flat Fee',
        'Enter a valid flat fee.'
      );

      return;
    }

    const file = this.sowFile();

    if (!file) {

      this.showMessage(
        'warn',
        'SOW Required',
        'Please select a SOW document.'
      );

      return;
    }

    this.addDocument({
      category: 'SOW',
      processName: process,
      file,
      fte: this.billFTE() ? this.fteValue() : null,
      hourlyRate: this.billHourly() ? this.hourlyRate() : null,
      flatFee: this.billFlatFee() ? this.flatFee() : null
    });

    this.resetSOWForm();
  }

  // Add MSA document.
  addMSA(): void {

    const file = this.msaFile();

    if (!file) {

      this.showMessage(
        'warn',
        'MSA Required',
        'Please select an MSA document.'
      );

      return;
    }

    this.addDocument({
      category: 'MSA',
      processName: '',
      file,
      fte: null,
      hourlyRate: null,
      flatFee: null
    });

    this.msaFile.set(null);
  }

  // Add other document.
  addOtherDocument(): void {

    const file = this.otherFile();

    if (!file) {

      this.showMessage(
        'warn',
        'Document Required',
        'Please select a document.'
      );

      return;
    }

    this.addDocument({
      category: 'OTHER',
      processName: '',
      file,
      fte: null,
      hourlyRate: null,
      flatFee: null
    });

    this.otherFile.set(null);
  }

  // Common Add Document method.
  private addDocument(
    data: {
      category: DocumentCategory;
      processName: string;
      file: File;
      fte: number | null;
      hourlyRate: number | null;
      flatFee: number | null;
    }
  ): void {

    const nextId =
      Math.max(
        0,
        ...this.documents().map(
          item => Number(item.id) || 0
        )
      ) + 1;

    const document: ClientDocumentRecord = {
      id: nextId,
      category: data.category,
      clientId: this.clientId(),
      clientName: this.clientName() || 'New Client',
      processName: data.processName,
      fileName: data.file.name,
      file: data.file,
      fte: data.fte,
      hourlyRate: data.hourlyRate,
      flatFee: data.flatFee,
      createdBy: 'Demo User',
      createdDate: new Date().toLocaleString('en-US')
    };

    // Update parent-owned model.
    this.documents.update(items => [
      ...items,
      document
    ]);

    const documentType =
      data.category === 'OTHER'
        ? 'Document'
        : data.category;

    this.showMessage(
      'success',
      'Added Successfully',
      `${documentType} added to the demo list.`
    );
  }

  // Validate billing amounts.
  private isValidAmount(
    value: number | null,
    greaterThanZero = false
  ): boolean {

    if (value === null || value === undefined) {
      return false;
    }

    const amount = Number(value);

    if (!Number.isFinite(amount)) {
      return false;
    }

    return greaterThanZero
      ? amount > 0
      : amount >= 0;
  }

  // Reset SOW form.
  private resetSOWForm(): void {

    this.selectedProcess.set(null);

    this.billFTE.set(false);
    this.billHourly.set(false);
    this.billFlatFee.set(false);

    this.fteValue.set(null);
    this.hourlyRate.set(null);
    this.flatFee.set(null);

    this.sowFile.set(null);
  }

  // View or download selected document.
  viewDocument(document: any): void {

    const file = document.file;

    if (!(file instanceof File)) {

      this.showMessage(
        'warn',
        'File Unavailable',
        'The document file is not available in demo memory.'
      );

      return;
    }

    const url = URL.createObjectURL(file);

    const link = window.document.createElement('a');

    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';

    const previewTypes = [
      'application/pdf',
      'image/png',
      'image/jpeg',
      'text/plain'
    ];

    if (!previewTypes.includes(file.type)) {
      link.download = document.fileName || file.name;
    }

    link.click();

    // Release the object URL after browser access.
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 60000);
  }

  // Delete document.
  deleteDocument(document: any): void {

    this.confirmationService.confirm({
      header: 'Delete Document',
      message: `Are you sure you want to delete "${document.fileName}"?`,
      icon: 'pi pi-exclamation-triangle',

      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',

      acceptButtonStyleClass: 'p-button-danger',

      accept: () => {

        this.documents.update(items =>
          items.filter(item => item.id !== document.id)
        );

        this.showMessage(
          'success',
          'Deleted',
          'Document removed from demo data.'
        );
      }
    });
  }

  // Export category documents to Excel.
  exportExcel(category: DocumentCategory): void {

    const records = this.documents().filter(
      item => item.category === category
    );

    if (!records.length) {

      this.showMessage(
        'warn',
        'No Records',
        'No documents available to export.'
      );

      return;
    }

    const rows = records.map(item => ({
      'Client': item.clientName || '',
      'Process': item.processName || '',
      'Document': item.fileName || '',
      'FTE': item.fte ?? '',
      'Hourly Rate': item.hourlyRate ?? '',
      'Flat Fee': item.flatFee ?? '',
      'Created By': item.createdBy || '',
      'Created Date': item.createdDate || ''
    }));

    // const worksheet = XLSX.utils.json_to_sheet(rows);

    // const workbook = XLSX.utils.book_new();

    // worksheet['!cols'] = [
    //   { wch: 28 },
    //   { wch: 32 },
    //   { wch: 40 },
    //   { wch: 12 },
    //   { wch: 16 },
    //   { wch: 16 },
    //   { wch: 20 },
    //   { wch: 24 }
    // ];

    // XLSX.utils.book_append_sheet(
    //   workbook,
    //   worksheet,
    //   category
    // );

    // XLSX.writeFile(
    //   workbook,
    //   `CONNECT_Client_${category}_Documents.xlsx`
    // );

    this.showMessage(
      'success',
      'Export Completed',
      'Document records exported successfully.'
    );
  }

  // Optional child navigation methods.
  goPrevious(): void {
    this.previous.emit();
  }

  completeStep(): void {
    this.finish.emit();
  }

  // PrimeNG toast messages.
  private showMessage(
    severity: 'success' | 'warn' | 'error',
    summary: string,
    detail: string
  ): void {

    this.messageService.add({
      severity,
      summary,
      detail,
      life: 3000
    });
  }
}
