import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { Parcel, ParcelStatus } from '../../core/models';
import { ListingsService } from '../../core/services/listings.service';
import { statusMeta, statusOptions } from '../../core/status';
import { RefPipe } from '../../shared/pipes';
import { sticky } from '../../shared/resource';
import { IconComponent } from '../../shared/ui/icon.component';
import { StateComponent } from '../../shared/ui/state.component';
import { StatusPillComponent } from '../../shared/ui/status-pill.component';

const SIZES: Record<Parcel['size'], string> = { small: 'Petit', medium: 'Moyen', large: 'Grand' };
const FLAGS: Record<Parcel['flags'][number], string> = { fragile: 'Fragile', late: 'Retard' };

@Component({
  selector: 'app-parcels-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, DatePipe, RouterLink, RefPipe, IconComponent, StateComponent, StatusPillComponent],
  templateUrl: './parcels.page.html',
  styleUrl: './parcels.page.scss',
})
export class ParcelsPage {
  private readonly listings = inject(ListingsService);

  protected readonly sizes = SIZES;
  protected readonly flags = FLAGS;
  protected readonly mode = signal<'board' | 'list'>('board');
  protected readonly search = signal('');

  /** Le tableau affiche toutes les colonnes : on charge jusqu'à 100 colis. */
  protected readonly res = rxResource({
    params: () => ({ q: this.search(), per_page: 100 }),
    stream: ({ params }) => this.listings.parcels(params),
  });
  protected readonly view = sticky(this.res);

  protected readonly columns = computed(() => {
    const items = this.view()?.items ?? [];
    const counts = this.view()?.counts ?? {};
    return statusOptions('parcel').map(({ value }) => ({
      status: value as ParcelStatus,
      tone: statusMeta('parcel', value).tone,
      label: statusMeta('parcel', value).label,
      total: counts[value] ?? 0,
      cards: items.filter((p) => p.status === value),
    }));
  });

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
