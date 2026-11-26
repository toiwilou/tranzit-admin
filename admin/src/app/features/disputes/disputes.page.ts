import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';

import { OperationsService } from '../../core/services/operations.service';
import { statusOptions } from '../../core/status';
import { RefPipe, TimeAgoPipe } from '../../shared/pipes';
import { sticky } from '../../shared/resource';
import { IconComponent } from '../../shared/ui/icon.component';
import { PaginationComponent } from '../../shared/ui/pagination.component';
import { StateComponent } from '../../shared/ui/state.component';
import { StatusPillComponent } from '../../shared/ui/status-pill.component';

@Component({
  selector: 'app-disputes-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, RouterLink, RefPipe, TimeAgoPipe, IconComponent, PaginationComponent, StateComponent, StatusPillComponent],
  templateUrl: './disputes.page.html',
})
export class DisputesPage {
  private readonly ops = inject(OperationsService);
  private readonly router = inject(Router);

  readonly q = input<string>();

  protected readonly tabs = [{ value: 'all', label: 'Tous' }, ...statusOptions('dispute')];
  protected readonly status = signal('all');
  protected readonly search = linkedSignal(() => this.q() ?? '');
  protected readonly page = signal(1);

  protected readonly res = rxResource({
    params: () => ({ status: this.status(), q: this.search(), page: this.page(), per_page: 10 }),
    stream: ({ params }) => this.ops.disputes(params),
  });
  protected readonly view = sticky(this.res);

  protected setStatus(value: string): void {
    this.status.set(value);
    this.page.set(1);
  }

  protected setSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    this.page.set(1);
  }

  protected open(id: number): void {
    this.router.navigate(['/disputes', id]);
  }
}
