import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

const withToken = (req: HttpRequest<unknown>, token: string) =>
  req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });

/**
 * - Ajoute « Authorization: Bearer … » aux appels vers l'API (jamais vers data/*.json).
 * - Sur un 401 : tente UN refresh, rejoue la requête, sinon déconnecte.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const auth = inject(AuthService);
  const isAuthCall = /\/auth\/(login|refresh|logout)$/.test(req.url);
  const token = auth.accessToken();

  return next(token && !isAuthCall ? withToken(req, token) : req).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && token && !isAuthCall) {
        return auth.refreshTokens().pipe(
          switchMap((tokens) => next(withToken(req, tokens.access_token))),
          catchError((refreshErr: unknown) => {
            auth.logout(true);
            return throwError(() => refreshErr);
          }),
        );
      }
      return throwError(() => err);
    }),
  );
};
