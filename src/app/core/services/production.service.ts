import { HttpClient, HttpParams } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { environment } from "../../../environments/environment";
import { Observable } from "rxjs";
import { ApiResponse } from "../interface/soft-skills-archives.models";
import { ProductionGridResponse } from "../interface/production.models";

@Injectable({
    providedIn: 'root'
})

export class ProductionService {
    private readonly http = inject(HttpClient);
    readonly baseUrl = `${environment.apiBaseUrl}/api/Production`;
    readonly gridUrl = `${this.baseUrl}/grid`;

    getGrid(params: HttpParams): Observable<ApiResponse<ProductionGridResponse>> {
    return this.http.get<ApiResponse<ProductionGridResponse>>(this.gridUrl, { params });
  }
}