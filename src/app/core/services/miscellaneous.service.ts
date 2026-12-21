import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  MiscellaneousResponseDto,
  MiscellaneousOption
} from '../interface/miscellaneous.models';
import { ApiResponse } from '../auth/models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class MiscellaneousService {

  private readonly http = inject(HttpClient);

  readonly baseUrl =
    `${environment.apiBaseUrl}/api/miscellaneous`;

  getByMasterType(masterType: string, includeInactive = false
  ): Observable<ApiResponse<MiscellaneousResponseDto[]>> {

    const params = new HttpParams()
      .set('masterType', masterType)
      .set('includeInactive', includeInactive);

    return this.http.get<ApiResponse<MiscellaneousResponseDto[]>>(
      this.baseUrl,
      { params }
    );
  }

  getDropdownOptions(
    masterType: string
  ): Observable<MiscellaneousOption[]> {

    return this.getByMasterType(masterType).pipe(
      map(response => {

        if (!response.success) {
          throw new Error(
            response.message || 'Unable to load dropdown options.'
          );
        }

        return [...(response.data ?? [])]
          .sort((a, b) => a.displayOrder - b.displayOrder)
          .map(item => ({
            label: item.masterName,
            value: item.masterName
          }));
      })
    );
  }
}