import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { ListQuery, Paginated } from '../http/api.models';
import { DataSource } from '../http/data-source.service';
import { Counts, UserDetail, UserNote, UserRow } from '../models';

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly ds = inject(DataSource);

  /** GET /admin/users?page&per_page&q&status&role  ·  mock : data/users.json */
  list(query: ListQuery): Observable<Paginated<UserRow> & { counts: Counts }> {
    return this.ds.list<UserRow, { counts: Counts }>('/admin/users', 'users', query);
  }

  /** GET /admin/users/{id}  ·  mock : data/user-details.json */
  get(id: number): Observable<UserDetail> {
    return this.ds.getById<UserDetail>('/admin/users', 'user-details', id);
  }

  /** POST /admin/users/{id}/suspend { days, reason } */
  suspend(id: number, days: number, reason: string): Observable<null> {
    return this.ds.send('POST', `/admin/users/${id}/suspend`, { days, reason });
  }

  /** POST /admin/users/{id}/unsuspend */
  unsuspend(id: number): Observable<null> {
    return this.ds.send('POST', `/admin/users/${id}/unsuspend`);
  }

  /** POST /admin/users/{id}/logout-all → révoque tous ses refresh tokens */
  logoutAll(id: number): Observable<null> {
    return this.ds.send('POST', `/admin/users/${id}/logout-all`);
  }

  /** POST /admin/users/{id}/password-reset → envoie un code par e-mail */
  sendPasswordReset(id: number): Observable<null> {
    return this.ds.send('POST', `/admin/users/${id}/password-reset`);
  }

  /** POST /admin/users/{id}/notes { body } → renvoie la note créée */
  addNote(id: number, body: string, author: string): Observable<UserNote> {
    const mock: UserNote = { id: Date.now(), author, body, created_at: new Date().toISOString() };
    return this.ds.send('POST', `/admin/users/${id}/notes`, { body }, mock);
  }
}
