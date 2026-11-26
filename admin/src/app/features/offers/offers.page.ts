import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { Offer } from '../../core/models';
import { ListingsService } from '../../core/services/listings.service';
import { statusOptions } from '../../core/status';
import { RefPipe } from '../../shared/pipes';
import { sticky } from '../../shared/resource';
import { IconComponent } from '../../shared/ui/icon.component';
import { PaginationComponent } from '../../shared/ui/pagination.component';
import { StateComponent } from '../../shared/ui/state.component';
import { StatusPillComponent } from '../../shared/ui/status-pill.component';
import { ToastService } from '../../shared/ui/toast.service';

const ACTIONS: Record<Offer['history'][number]['action'], string> = {
  budget: 'publie le colis avec un budget de',
  propose: 'propose',
  counter: 'contre-propose',
  accept: 'accepte à',
  reject: 'refuse l’offre à',
};

@Component({
  selector: 'app-offers-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
    RouterLink,
    RefPipe,
    IconComponent,
    PaginationComponent,
    StateComponent,
    StatusPillComponent,
  ],
  templateUrl: './offers.page.html',
})
export class OffersPage {
  private readonly listings = inject(ListingsService);
  private readonly toast = inject(ToastService);

  /** ?q=… (lien depuis la page Trajets) */
  readonly q = input<string>();

  protected readonly actions = ACTIONS;
  protected readonly chips = [{ value: 'all', label: 'Toutes' }, ...statusOptions('offer')];
  protected readonly status = signal('all');
  protected readonly search = linkedSignal(() => this.q() ?? '');
  protected readonly page = signal(1);
  protected readonly selectedId = signal<number | null>(null);
  protected readonly busy = signal(false);

  protected readonly res = rxResource({
    params: () => ({ status: this.status(), q: this.search(), page: this.page(), per_page: 8 }),
    stream: ({ params }) => this.listings.offers(params),
  });
  protected readonly view = sticky(this.res);

  protected readonly selected = computed<Offer | undefined>(() => {
    const items = this.view()?.items ?? [];
    return items.find((o) => o.id === this.selectedId()) ?? items[0];
  });

  protected setStatus(value: string): void {
    this.status.set(value);
    this.page.set(1);
  }

  protected setSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    this.page.set(1);
  }

  protected partyName(offer: Offer, side: 'sender' | 'carrier'): string {
    return offer[side].name;
  }

  protected tone(offer: Offer, index: number): string {
    const step = offer.history[index];
    if (step.action === 'accept') return 'var(--green)';
    if (step.action === 'reject') return 'var(--faint)';
    if (index === 0) return 'var(--faint)';
    return index === offer.history.length - 1 && offer.status === 'countered' ? 'var(--amber)' : 'var(--blue)';
  }

  protected cancel(offer: Offer): void {
    this.busy.set(true);
    this.listings.cancelOffer(offer.id).subscribe({
      next: () => {
        this.view.update((v) =>
          v ? { ...v, items: v.items.map((o) => (o.id === offer.id ? { ...o, status: 'rejected' as const, expires_at: null } : o)) } : v,
        );
        this.busy.set(false);
        this.toast.success('Offre annulée, les deux parties sont notifiées');
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(err);
      },
    });
  }
}
