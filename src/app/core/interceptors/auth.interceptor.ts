import { inject } from '@angular/core';
import {
  HttpErrorResponse,
  HttpInterceptorFn
} from '@angular/common/http';

import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { SessionStateService } from '../auth/session-state.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const sessionState = inject(SessionStateService);
  const router = inject(Router);

  const accessToken = sessionState.accessToken();

  // Only attach JWT to requests going to our own API.
  const apiBaseUrl = environment.apiBaseUrl.replace(/\/+$/, '');

  const requestUrl = new URL(req.url, window.location.origin);
  const apiUrl = new URL(apiBaseUrl, window.location.origin);

  const apiPath = apiUrl.pathname.replace(/\/+$/, '');

  const isOwnApi =
    requestUrl.origin === apiUrl.origin &&
    (
      requestUrl.pathname === apiPath ||
      requestUrl.pathname.startsWith(`${apiPath}/`)
    );

  // Authentication endpoints should not receive an existing JWT.
  const isAuthEndpoint =
    requestUrl.pathname.startsWith(
      `${apiPath}/api/auth/`
    );

  let request = req;

  if (isOwnApi && !isAuthEndpoint && accessToken) {
    request = req.clone({
      setHeaders: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  }

  return next(request).pipe(
    catchError((error: unknown) => {

      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        isOwnApi &&
        !isAuthEndpoint &&
        !!accessToken
      ) {
        sessionState.clearSession();

        void router.navigateByUrl('/login');
      }

      return throwError(() => error);
    })
  );
};
