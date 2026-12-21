export interface MiscellaneousResponseDto {
  miscellaneousId: number;
  masterType: string;
  masterCode: string;
  masterName: string;
  displayOrder: number;
  isActive: boolean;
  createdBy: number;
  createdOn: string;
  modifiedBy: number | null;
  modifiedOn: string | null;
}

export interface MiscellaneousOption {
  label: string;
  value: string;
}