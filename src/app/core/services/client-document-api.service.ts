import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SowProcess, SopProcess, SopSubprocess, SopActivity, SowSaveResult, SowRecord } from '../interface/client/client-document.models';
import { ApiResponse } from '../interface/soft-skills-archives.models';

export type DocumentKind = 'msas' | 'sows' | 'sops' | 'otherdocs';

@Injectable({ providedIn: 'root' })
export class ClientDocumentApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/clients`;

  // Endpoints
  endpoint(clientId: number, kind: DocumentKind): string {
    return `${this.baseUrl}/${clientId}/${kind}`;
  }

  gridEndpoint(clientId: number, kind: DocumentKind): string {
    return `${this.endpoint(clientId, kind)}/grid`;
  }

  // Process, Subprocess and Activity dropdowns
  getSowProcesses(clientId: number): Observable<ApiResponse<SowProcess[]>> {
    return this.http.get<ApiResponse<SowProcess[]>>(`${this.baseUrl}/${clientId}/processes`, { params: { includeInactive: 'false' } });
  }

  getSopProcesses(clientId: number): Observable<ApiResponse<SopProcess[]>> {
    return this.http.get<ApiResponse<SopProcess[]>>(`${this.baseUrl}/${clientId}/processes`, { params: { includeInactive: 'false' } });
  }

  getSopSubprocesses(clientId: number, parentId: number): Observable<ApiResponse<SopSubprocess[]>> {
    return this.http.get<ApiResponse<SopSubprocess[]>>(`${this.baseUrl}/${clientId}/subprocesses`, { params: { parentId: String(parentId), includeInactive: 'false' } });
  }

  getSopActivities(clientId: number, processId: number, subProcessId: number): Observable<ApiResponse<SopActivity[]>> {
    return this.http.get<ApiResponse<SopActivity[]>>(`${this.baseUrl}/${clientId}/activities`, {
      params: { processId: String(processId), subProcessId: String(subProcessId), includeInactive: 'false' }
    });
  }

  // Document creation and updates
  addDocument(clientId: number, kind: DocumentKind, payload: FormData): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(this.endpoint(clientId, kind), payload);
  }

  saveSow(clientId: number, payload: FormData, sowId: number | null): Observable<ApiResponse<SowSaveResult>> {
    return sowId !== null
      ? this.http.put<ApiResponse<SowSaveResult>>(`${this.endpoint(clientId, 'sows')}/${sowId}`, payload)
      : this.http.post<ApiResponse<SowSaveResult>>(this.endpoint(clientId, 'sows'), payload);
  }

  // Document details and deletion
  getSow(clientId: number, sowId: number): Observable<ApiResponse<SowRecord>> {
    return this.http.get<ApiResponse<SowRecord>>(`${this.endpoint(clientId, 'sows')}/${sowId}`);
  }

  deleteDocument(clientId: number, kind: DocumentKind, documentId: number): Observable<ApiResponse<unknown>> {
    return this.http.delete<ApiResponse<unknown>>(`${this.endpoint(clientId, kind)}/${documentId}`);
  }

  getPdf(clientId: number, kind: DocumentKind, documentId: number): Observable<Blob> {
    return this.http.get(`${this.endpoint(clientId, kind)}/${documentId}/file`, { responseType: 'blob' });
  }
}
