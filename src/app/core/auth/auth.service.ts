import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { LoginRequestDto, LoginResponseDto } from './models/login.model';



@Injectable({
  providedIn: 'root'
})
export class SessionApiService {

  private readonly http = inject(HttpClient);

  private readonly baseUrl =
    `${environment.apiBaseUrl}/api/auth`;

  login(
    request: LoginRequestDto
  ): Observable<LoginResponseDto> {
    return this.http.post<LoginResponseDto>(
      `${this.baseUrl}/sessions`,
      request
    );
  }
}
