import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { Report, ReportAction } from '../../core/models';
import { OperationsService } from '../../core/services/operations.service';
import { statusOptions } from '../../core/status';
import { TimeAgoPipe } from '../../shared/pipes';
import { sticky } from '../../shared/resource';
import { AvatarComponent } from '../../shared/ui/avatar.component';
import { StateComponent } from '../../shared/ui/state.component';
import { StatusPillComponent } from '../../shared/ui/status-pill.component';
import { ToastService } from '../../shared/ui/toast.service';

const DONE: Record<ReportAction, string> = {
  dismiss: 'Signalement rejeté',
  hide: 'Contenu masqué',
  'hide-and-suspend': 'Contenu masqué et auteur suspendu 7 jours',
};

@Component({
  selector: 'app-moderation-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, DecimalPipe, RouterLink, TimeAgoPipe, AvatarComponent, StateComponent, StatusPillComponent],
  templateUrl: './moderation.page.html',
})
export class ModerationPage {
  private readonly ops = inject(OperationsService);
  private readonly toast = inject(ToastService);

  protected readonly types = [{ value: 'all', label: 'Tout' }, ...statusOptions('report')];
  protected readonly type = signal('all');
  protected readonly selectedId = signal<number | null>(null);
  protected readonly busy = signal(false);

  protected readonly res = rxResource({
    params: () => ({ type: this.type(), per_page: 50 }),
    stream: ({ params }) => this.ops.reports(params),
  });
  protected readonly view = sticky(this.res);

  protected readonly selected = computed<Report | undefined>(() => {
    const items = this.view()?.items ?? [];
    return items.find((r) => r.id === this.selectedId()) ?? items[0];
  });

  protected setType(value: string): void {
    this.type.set(value);
    this.selectedId.set(null);
  }

  /** Traite le signalement puis le retire de la file et sélectionne le suivant. */
  protected handle(report: Report, action: ReportAction): void {
    this.busy.set(true);
    this.ops.handleReport(report.id, action).subscribe({
      next: () => {
        this.view.update((v) => {
          if (!v) return v;
          const counts = { ...v.counts, all: v.counts['all'] - 1, [report.type]: v.counts[report.type] - 1 };
          return { ...v, counts, items: v.items.filter((r) => r.id !== report.id) };
        });
        this.selectedId.set(null);
        this.busy.set(false);
        this.toast.success(DONE[action]);
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(err);
      },
    });
  }
}
