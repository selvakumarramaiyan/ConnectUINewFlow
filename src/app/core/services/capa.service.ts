import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResult, CapaDetail, CapaOption, CapaProcessDto, CapaSaveRequest, ProfileDetails } from '../interface/capa.models';

// One isolated adapter for the varying master API response formats.
// If your server uses different lookup property names, adjust toOptions() only.
@Injectable({ providedIn: 'root' })
export class CapaApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl;

  getById(id: number): Observable<CapaDetail> {
    return this.http.get<ApiResult<CapaDetail> | CapaDetail>(`${this.baseUrl}/api/CAPALog/${id}`)
      .pipe(map(response => this.unwrap(response)));
  }

  save(payload: CapaSaveRequest): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/api/CAPALog`, payload);
  }

  delete(id: number): Observable<unknown> {
    return this.http.delete(`${this.baseUrl}/api/CAPALog/${id}`);
  }

  getMasterOptions(masterType: string): Observable<CapaOption<string>[]> {
    return this.http.get<unknown>(`${this.baseUrl}/api/miscellaneous`, { params: { masterType } })
      .pipe(map(response => this.toOptions(response, ['masterName', 'name', 'label'], ['masterName', 'name', 'value'], false) as CapaOption<string>[]));
  }

  getErrorCategories(): Observable<CapaOption<string>[]> {
    return this.http.get<unknown>(`${this.baseUrl}/api/CapaErrors`, { params: { type: 'Error' } })
      .pipe(map(response => this.toOptions(response, ['errorName', 'name', 'errorCategory', 'label'], ['errorName', 'name', 'errorCategory', 'value'], false) as CapaOption<string>[]));
  }

  getErrorSubCategories(errorId: number): Observable<CapaOption<string>[]> {
    return this.http.get<unknown>(`${this.baseUrl}/api/CapaErrors`, { params: { type: 'SubError', errorId } })
      .pipe(map(response => this.toOptions(response, ['errorName'], ['errorId'], false) as CapaOption<string>[]));
  }

  getClients(): Observable<CapaOption<number>[]> {
    return this.http.get<unknown>(`${this.baseUrl}/api/Clients`)
      .pipe(map(response => this.toOptions(response, ['clientName', 'name', 'label'], ['clientId', 'id', 'value'], true) as CapaOption<number>[]));
  }

  // Process dropdown value is compiledId; psid is retained for the subprocess parentId.
  getProcesses(clientId: number): Observable<CapaOption<number>[]> {
    return this.http.get<ApiResult<CapaProcessDto[]> | CapaProcessDto[]>(
      `${this.baseUrl}/api/clients/${clientId}/processes`,
      { params: { includeInactive: 'false' } }
    ).pipe(
      map(response => this.unwrapList(response).flatMap(value => {
        const item = value as CapaProcessDto;
        if (!Number.isSafeInteger(Number(item.compiledId)) || !Number.isSafeInteger(Number(item.psid))) return [];
        return [{ label: item.process, value: Number(item.compiledId), psid: Number(item.psid) }];
      }))
    );
  }

  // psid, not compiledId, is the parentId expected by this endpoint.
  getSubprocesses(clientId: number, psid: number): Observable<CapaOption<number>[]> {
    return this.http.get<unknown>(`${this.baseUrl}/api/clients/${clientId}/subprocesses`, {
      params: { includeInactive: 'false', parentId: String(psid) }
    }).pipe(
      map(response => this.toOptions(response,
        ['subProcessName', 'subprocessName', 'subProcess', 'name', 'label'],
        ['subProcessId', 'subprocessId', 'compiledId', 'id', 'value'], true) as CapaOption<number>[])
    );
  }

  getActivities(clientId: number, processId: number, subProcessId: number): Observable<CapaOption<number>[]> {
    return this.http.get<unknown>(`${this.baseUrl}/api/clients/${clientId}/activities`, { params: { includeInactive: false, processId, subProcessId } })
      .pipe(map(response => this.toOptions(response, ['activityName', 'activity', 'name', 'label'], ['activityId', 'id', 'value'], true) as CapaOption<number>[]));
  }

  getProcessors(): Observable<CapaOption<number>[]> {
    return this.http.get<unknown>(`${this.baseUrl}/api/users`)
      .pipe(map(response => this.toOptions(response, ['fullName'], ['user_ID'], true) as CapaOption<number>[]));
  }

  getProfile(userId: number): Observable<ProfileDetails> {
    return this.http.get<ProfileDetails>(`${this.baseUrl}/api/users/${userId}/photo`);
  }

  private unwrap<T>(response: ApiResult<T> | T): T {
    if (response && typeof response === 'object' && 'data' in response) {
      const wrapped = response as ApiResult<T>;
      if (wrapped.success === false) throw new Error(wrapped.message || 'API request failed.');
      if (wrapped.data == null) throw new Error('API returned no data.');
      return wrapped.data;
    }
    return response as T;
  }

  private toOptions(response: unknown, labelKeys: string[], valueKeys: string[], numericValue: boolean): CapaOption[] {
    const unwrapped = this.unwrapList(response);
    return unwrapped.flatMap(item => {
      const record = item as Record<string, unknown>;
      const label = this.pick(record, labelKeys);
      const rawValue = this.pick(record, valueKeys);
      const rawId = this.pick(record, ['errorId', 'subErrorId', 'id', 'capaErrorId', 'masterId']);
      if (label == null || rawValue == null) return [];
      const value = numericValue ? Number(rawValue) : String(rawValue);
      if (numericValue && (!Number.isSafeInteger(Number(value)) || Number(value) <= 0)) return [];
      const id = Number(rawId);
      return [{ label: String(label), value: value as string | number, id: Number.isSafeInteger(id) && id > 0 ? id : undefined }];
    });
  }

  private unwrapList(response: unknown): unknown[] {
    if (Array.isArray(response)) return response;
    if (response && typeof response === 'object') {
      const r = response as Record<string, unknown>;
      for (const candidate of [r['data'], r['items'], r['result'], r['results']]) {
        if (Array.isArray(candidate)) return candidate;
        if (candidate && typeof candidate === 'object') {
          const inner = candidate as Record<string, unknown>;
          if (Array.isArray(inner['items'])) return inner['items'];
          if (Array.isArray(inner['data'])) return inner['data'];
        }
      }
    }
    return [];
  }

  private pick(record: Record<string, unknown>, keys: string[]): unknown {
    for (const key of keys) {
      const value = record[key];
      if (value !== undefined && value !== null && value !== '') return value;
    }
    return null;
  }
}
