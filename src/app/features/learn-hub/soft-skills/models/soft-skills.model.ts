
export interface ServiceResultInfo<T> {
  data: T;
  success: boolean;
  message: string;
  statusCode: number;
  errors?: string[];
}

// PROCESS

export interface SoftSkillsProcess {
  vId: number;
  training: string;
  active: number | null;
}

export interface SoftSkillsProcessRequest {
  vId: number;
  training: string;
}

export type SoftSkillsProcessSaveResponse = SoftSkillsProcess;

// MODULE

export interface SoftSkillsModule {
  vId: number;
  training: string;
  processTraining: number | null;
  parentId: number | null;
  active: number | null;
}

export interface SoftSkillsModuleRequest {
  vId: number;
  processId: number;
  training: string;
}

export interface SoftSkillsModuleSaveResponse {
  vId: number;
  isCreated: boolean;
}

// SUBPROCESS

export interface SoftSkillsSubprocess {
  vId: number;
  training: string;
  processTraining: number | null;
  parentId: number | null;
  path: string | null;
  videoId: string | null;
  vFlag: number | null;
  orderId: number | null;
  active: number | null;
}

export interface SoftSkillsSubprocessRequest {
  vId: number;
  processId: number;
  moduleId: number | null;
  training: string;
  isVideo: boolean;
  videoId: string | null;
}

export interface SoftSkillsSubprocessResult {
  vId: number;
  resultCode: number;
}

export interface SoftSkillsSubprocessSaveResponse {
  vId: number;
  isCreated: boolean;
  resultCode: number;
}

// SHARED TYPES

export type TrainingSettingMode =
  | 'process'
  | 'module'
  | 'subprocess';

export interface TrainingSettingRow {
  vId: number;
  training: string;
  active?: number | null;
  processTraining?: number | null;
  parentId?: number | null;
  path?: string | null;
  videoId?: string | null;
  vFlag?: number | null;
  orderId?: number | null;
}

export interface SoftSkillsSlide {
  slideNumber: number;
  imageUrl: string;
}

export type SoftSkillsSaveResponse =
  | SoftSkillsProcessSaveResponse
  | SoftSkillsModuleSaveResponse
  | SoftSkillsSubprocessSaveResponse;
