import { inject } from '@angular/core';
import {
  HttpContextToken,
  HttpInterceptorFn
} from '@angular/common/http';
import { finalize } from 'rxjs';

import { LoadingService } from '../services/loading.service';

// Flag to skip Global Loader for selected API calls
export const SKIP_GLOBAL_LOADER = new HttpContextToken<boolean>(
  () => false
);

export const loadingInterceptor: HttpInterceptorFn = (req, next) => {

   // Skip loader when flag is enabled
  if (req.context.get(SKIP_GLOBAL_LOADER)) {
    return next(req);
  }
  
  const loadingService = inject(LoadingService);

  loadingService.show();

  return next(req).pipe(
    finalize(() => loadingService.hide())
  );
};