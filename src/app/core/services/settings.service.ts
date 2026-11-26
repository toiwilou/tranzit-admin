import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { ListQuery, Paginated } from '../http/api.models';
import { DataSource } from '../http/data-source.service';
import { AdminRole, AuditLog, PlatformSettings, TeamMember } from '../models';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly ds = inject(DataSource);

  /** GET /admin/settings  ·  mock : data/settings.json */
  get(): Observable<PlatformSettings> {
    return this.ds.get<PlatformSettings>('/admin/settings', 'settings');
  }

  /** PATCH /admin/settings { rules: { key: value }, phone_required_to_publish } */
  save(settings: PlatformSettings): Observable<null> {
    const rules = Object.fromEntries(settings.rules.map((r) => [r.key, r.value]));
    return this.ds.send('PATCH', '/admin/settings', { rules, phone_required_to_publish: settings.phone_required_to_publish });
  }

  /** GET /admin/team  ·  mock : data/team.json */
  team(): Observable<TeamMember[]> {
    return this.ds.get<TeamMember[]>('/admin/team', 'team');
  }

  /** POST /admin/team/invitations { email, role } */
  invite(email: string, role: AdminRole): Observable<null> {
    return this.ds.send('POST', '/admin/team/invitations', { email, role });
  }

  /** GET /admin/audit-logs?page  ·  mock : data/audit-logs.json */
  audit(query: ListQuery): Observable<Paginated<AuditLog>> {
    return this.ds.list<AuditLog>('/admin/audit-logs', 'audit-logs', query);
  }
}
