import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, finalize, map, shareReplay, tap, throwError } from 'rxjs';

import { ApiError, ApiResponse } from '../http/api.models';
import { DataSource } from '../http/data-source.service';
import { ADMIN_ROLES, AdminUser, AuthResult, AuthTokens, normalizeRole } from '../models';
import { TokenStorage } from './token-storage';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly ds = inject(DataSource);
  private readonly storage = new TokenStorage();

  private readonly _user = signal<AdminUser | null>(this.storage.user());
  private refreshing$: Observable<AuthTokens> | null = null;

  /** Admin connecté (null si déconnecté). */
  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null);
  readonly displayName = computed(() => {
    const u = this._user();
    return u ? `${u.firstname} ${u.lastname.charAt(0)}.` : '';
  });

  accessToken(): string | null {
    return this.storage.tokens()?.access_token ?? null;
  }

  /**
   * Connexion. Seuls les rôles admin / moderator / super_admin / readonly sont acceptés.
   * Mode mock : n'importe quel e-mail, mot de passe d'au moins 6 caractères.
   */
  login(email: string, password: string, remember: boolean): Observable<AdminUser> {
    const request$: Observable<AuthResult> = this.ds.useMock
      ? this.ds.mockFile<AuthResult>('auth-login').pipe(
          map((res) => {
            if (password.length < 6) {
              throw new ApiError(401, 'Identifiants incorrects.');
            }
            return { ...res, user: { ...res.user, email } };
          }),
        )
      : this.ds.send<AuthResult>('POST', '/auth/login', { email, password });

    return request$.pipe(
      map((res) => {
        const user = { ...res.user, role: normalizeRole(res.user.role) };
        if (!ADMIN_ROLES.includes(user.role)) {
          throw new ApiError(403, "Ce compte n'a pas accès au back-office.");
        }
        this.storage.save(res.tokens, user, remember);
        this._user.set(user);
        return user;
      }),
    );
  }

  /**
   * Rafraîchit le couple de jetons. Plusieurs requêtes en 401 en même temps
   * partagent UN SEUL appel à /auth/refresh (shareReplay).
   */
  refreshTokens(): Observable<AuthTokens> {
    const refreshToken = this.storage.tokens()?.refresh_token;
    if (!refreshToken) {
      return throwError(() => new ApiError(401, 'Session expirée.'));
    }
    if (!this.refreshing$) {
      this.refreshing$ = this.http
        .post<ApiResponse<AuthResult>>(this.ds.url('/auth/refresh'), { refresh_token: refreshToken })
        .pipe(
          tap((r) => {
            const user = { ...r.data.user, role: normalizeRole(r.data.user.role) };
            this.storage.updateTokens(r.data.tokens);
            this.storage.updateUser(user);
            this._user.set(user);
          }),
          map((r) => r.data.tokens),
          finalize(() => (this.refreshing$ = null)),
          shareReplay(1),
        );
    }
    return this.refreshing$;
  }

  /** Déconnexion locale + révocation du refresh token côté API (sans attendre la réponse). */
  logout(expired = false): void {
    const refreshToken = this.storage.tokens()?.refresh_token;
    if (!this.ds.useMock && refreshToken) {
      this.http.post(this.ds.url('/auth/logout'), { refresh_token: refreshToken }).subscribe({ error: () => undefined });
    }
    this.storage.clear();
    this._user.set(null);
    this.router.navigate(['/login'], expired ? { queryParams: { expired: 1 } } : {});
  }
}
