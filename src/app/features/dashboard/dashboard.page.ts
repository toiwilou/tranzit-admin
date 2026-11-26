import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { DashboardService } from '../../core/services/dashboard.service';
import { TimeAgoPipe } from '../../shared/pipes';
import { sticky } from '../../shared/resource';
import { IconComponent } from '../../shared/ui/icon.component';
import { StateComponent } from '../../shared/ui/state.component';
import { StatusPillComponent } from '../../shared/ui/status-pill.component';

@Component({
  selector: 'app-dashboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, DecimalPipe, RouterLink, TimeAgoPipe, IconComponent, StateComponent, StatusPillComponent],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
})
export class DashboardPage {
  private readonly service = inject(DashboardService);

  protected readonly today = new Date();
  protected readonly periods = [
    { key: 'today', label: "Aujourd'hui" },
    { key: '7d', label: '7 jours' },
    { key: '30d', label: '30 jours' },
    { key: '12m', label: '12 mois' },
  ];
  protected readonly period = signal('30d');

  protected readonly data = rxResource({
    params: () => ({ period: this.period() }),
    stream: ({ params }) => this.service.get(params.period),
  });

  protected readonly view = sticky(this.data);

  /** Hauteur max du graphique (barres en % de ce max). */
  protected readonly maxDaily = computed(() =>
    Math.max(1, ...(this.view()?.daily ?? []).map((d) => d.completed + d.disputed)),
  );
  protected readonly maxRoute = computed(() => Math.max(1, ...(this.view()?.top_routes ?? []).map((r) => r.count)));
}
