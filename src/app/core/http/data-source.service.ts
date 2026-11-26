import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, delay, map, of, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiError, ApiResponse, ListQuery, Paginated } from './api.models';

/** Clés de requête qui ne sont pas des filtres (pour le mode mock). */
const RESERVED = new Set(['page', 'per_page', 'q', 'period']);

/**
 * Point d'entrée UNIQUE pour récupérer des données.
 *
 * Chaque méthode reçoit le chemin de l'API ET le nom du fichier JSON de démo :
 *   - environment.useMock = true  → lit public/data/<mockFile>.json
 *   - environment.useMock = false → appelle <apiUrl><apiPath>
 *
 * Les JSON ont exactement la même forme que les réponses de l'API
 * ({ success, data } / { success, data: { items, meta } }), donc les pages
 * ne voient aucune différence entre les deux modes.
 */
@Injectable({ providedIn: 'root' })
export class DataSource {
  private readonly http = inject(HttpClient);

  readonly useMock = environment.useMock;

  /** GET d'un objet (ou d'un tableau non paginé). */
  get<T>(apiPath: string, mockFile: string, params: ListQuery = {}): Observable<T> {
    if (this.useMock) {
      return this.mockFile<T>(mockFile);
    }
    return this.http
      .get<ApiResponse<T>>(this.url(apiPath), { params: toParams(params) })
      .pipe(map((r) => r.data), catchError(toApiError));
  }

  /**
   * GET d'une ressource par id.
   * En mock, le fichier contient soit un tableau, soit une liste paginée : on cherche l'id dedans.
   */
  getById<T extends { id: number }>(apiPath: string, mockFile: string, id: number): Observable<T> {
    if (!this.useMock) {
      return this.get<T>(`${apiPath}/${id}`, mockFile);
    }
    return this.mockFile<T[] | Paginated<T>>(mockFile).pipe(
      map((data) => {
        const list = Array.isArray(data) ? data : data.items;
        const found = list.find((item) => item.id === id);
        if (!found) {
          throw new ApiError(404, `Ressource #${id} introuvable dans data/${mockFile}.json`);
        }
        return found;
      }),
    );
  }

  /**
   * GET d'une liste paginée.
   * En mock, la recherche (q), les filtres (status=…, role=…) et la pagination sont
   * appliqués côté navigateur pour imiter le comportement de l'API.
   * Les champs en plus de items/meta (ex. counts, stats) sont conservés.
   */
  list<T, X extends object = object>(apiPath: string, mockFile: string, query: ListQuery = {}): Observable<Paginated<T> & X> {
    if (!this.useMock) {
      return this.get<Paginated<T> & X>(apiPath, mockFile, clean(query));
    }
    return this.mockFile<Paginated<T> & X>(mockFile).pipe(map((data) => paginate(data, query)));
  }

  /**
   * Écriture (POST / PATCH / PUT / DELETE).
   * En mock, rien ne part : on renvoie `mockResult` après le délai simulé.
   */
  send<T = null>(
    method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    apiPath: string,
    body: unknown = null,
    mockResult: T = null as T,
  ): Observable<T> {
    if (this.useMock) {
      return of(mockResult).pipe(delay(environment.mockDelay));
    }
    return this.http
      .request<ApiResponse<T>>(method, this.url(apiPath), { body })
      .pipe(map((r) => r.data ?? (null as T)), catchError(toApiError));
  }

  /** Lecture brute d'un fichier de public/data/ (renvoie son champ data). */
  mockFile<T>(file: string): Observable<T> {
    return this.http.get<ApiResponse<T>>(`data/${file}.json`).pipe(
      delay(environment.mockDelay),
      map((r) => r.data),
      catchError(toApiError),
    );
  }

  url(path: string): string {
    return environment.apiUrl.replace(/\/$/, '') + path;
  }
}

// ---------------------------------------------------------------------------

function clean(query: ListQuery): ListQuery {
  const out: ListQuery = {};
  for (const [k, v] of Object.entries(query)) {
    if (v !== null && v !== undefined && v !== '' && v !== 'all') {
      out[k] = v;
    }
  }
  return out;
}

function toParams(query: ListQuery): HttpParams {
  let params = new HttpParams();
  for (const [k, v] of Object.entries(clean(query))) {
    params = params.set(k, String(v));
  }
  return params;
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function paginate<T, X extends object>(data: Paginated<T> & X, query: ListQuery): Paginated<T> & X {
  const q = clean(query);
  let items = data.items;

  for (const [key, value] of Object.entries(q)) {
    if (!RESERVED.has(key)) {
      items = items.filter((item) => String((item as Record<string, unknown>)[key]) === String(value));
    }
  }

  if (typeof q['q'] === 'string') {
    const needle = normalize(q['q']);
    items = items.filter((item) => normalize(JSON.stringify(item)).includes(needle));
  }

  const perPage = Number(q['per_page'] ?? data.meta?.per_page ?? 10);
  const lastPage = Math.max(1, Math.ceil(items.length / perPage));
  const page = Math.min(Math.max(1, Number(q['page'] ?? 1)), lastPage);

  return {
    ...data,
    items: items.slice((page - 1) * perPage, page * perPage),
    meta: { page, per_page: perPage, total: items.length, last_page: lastPage },
  };
}

function toApiError(err: unknown): Observable<never> {
  if (err instanceof ApiError) {
    return throwError(() => err);
  }
  if (err instanceof HttpErrorResponse) {
    const body = err.error as Partial<ApiResponse<unknown>> | null;
    const message =
      body?.message ??
      (err.status === 0 ? 'Serveur injoignable. Vérifiez votre connexion.' : `Erreur ${err.status}`);
    return throwError(() => new ApiError(err.status, message, body?.errors ?? {}));
  }
  return throwError(() => new ApiError(0, err instanceof Error ? err.message : 'Erreur inconnue'));
}
