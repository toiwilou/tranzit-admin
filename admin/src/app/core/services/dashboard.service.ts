import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';

import { DataSource } from '../http/data-source.service';
import { Badges, Dashboard } from '../models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly ds = inject(DataSource);

  /** GET /admin/dashboard?period=today|7d|30d|12m  ·  mock : data/dashboard.json */
  get(period: string): Observable<Dashboard> {
    return this.ds.get<Dashboard>('/admin/dashboard', 'dashboard', { period });
  }

  /** Compteurs de la barre latérale. GET /admin/badges  ·  mock : data/badges.json */
  readonly badges$: Observable<Badges> = this.ds.get<Badges>('/admin/badges', 'badges').pipe(shareReplay(1));
}
