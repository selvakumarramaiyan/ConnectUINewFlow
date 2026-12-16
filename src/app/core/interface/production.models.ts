import { DropdownOption, GridAction, GridColumn, GridFilter } from "../../shared/components/global-table/global-table";

export interface ProductionGridRequest {
  page: number;
  pageSize: number;
  clientId: number;
  referenceId?: number | null;
  fromDate?: string | null;
  toDate?: string | null;
  process?: string | null;
  subProcess?: string | null;
  status?: string | null;
  processedBy?: string | null;
  qcDate?: string | null;
  qcProcessedBy?: string | null;
  search?: string | null;
  sortBy?: string | null;
  sortDirection?: 'asc' | 'desc' | null;
}

export interface ProductionGridResponse {
  columns: GridColumn[];
  actions: GridAction[];
  filters: GridFilter[];
  items: ProductionGridItem[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface ProductionGridItem {
  productionId: number;
  clientId: number;
  clientMasterName: string | null;
  userId: number;

  receivedDate: string | null;
  processedDate: string | null;

  process: string | null;
  processName: string | null;

  subProcess: string | null;
  subProcessName: string | null;

  activityId: string | null;
  activityName: string | null;

  clientName: string | null;
  reference: string | null;

  count: number | null;
  processTime: string | null;

  processedBy: string | null;
  processedByName: string | null;

  status: string | null;
  pauseComments: string | null;

  taskType: string | null;

  bdm: string | null;
  bdmName: string | null;
  estimatedPayroll: number | null;

  agencyId: number | null;
  agencyName: string | null;

  auditDate: string | null;
  auditTime: string | null;
  auditBy: string | null;
  auditByName: string | null;
  auditStatus: string | null;
  auditPauseComments: string | null;

  canEdit: boolean;
  canDelete: boolean;
  canAudit: boolean;
  canAssign: boolean;
  canResume: boolean;
}

export interface ProductionProcessOption extends DropdownOption {
  psid?: number;
}