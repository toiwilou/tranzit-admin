import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { Delivery } from '../../core/models';
import { OperationsService } from '../../core/services/operations.service';
import { statusMeta } from '../../core/status';
import { downloadCsv } from '../../shared/csv';
import { RefPipe } from '../../shared/pipes';
import { sticky } from '../../shared/resource';
import { IconComponent } from '../../shared/ui/icon.component';
import { PaginationComponent } from '../../shared/ui/pagination.component';
import { StateComponent } from '../../shared/ui/state.component';
import { StatusPillComponent } from '../../shared/ui/status-pill.component';

const STEPS = ['Offre acceptée', 'Colis récupéré', 'Colis remis', 'Avis échangés'];
const WAITING = ['Attente du code de prise en charge', 'Attente du code de remise', 'Attente des avis', 'Terminée'];

@Component({
  selector: 'app-deliveries-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, DatePipe, DecimalPipe, RouterLink, RefPipe, IconComponent, PaginationComponent, StateComponent, StatusPillComponent],
  templateUrl: './deliveries.page.html',
})
export class DeliveriesPage {
  private readonly ops = inject(OperationsService);

  /** ?status=late (lien « Livraisons en retard » du tableau de bord) */
  readonly status = input<string>();

  protected readonly steps = STEPS;
  protected readonly cards = ['all', 'awaiting_pickup', 'in_transit', 'late', 'disputed'].map((value) => ({
    value,
    label: value === 'all' ? 'Toutes' : statusMeta('delivery', value).label,
    tone: value === 'all' ? 'gray' : statusMeta('delivery', value).tone,
  }));

  protected readonly filter = linkedSignal(() => this.status() ?? 'all');
  protected readonly search = signal('');
  protected readonly page = signal(1);

  protected readonly res = rxResource({
    params: () => ({ status: this.filter(), q: this.search(), page: this.page(), per_page: 10 }),
    stream: ({ params }) => this.ops.deliveries(params),
  });
  protected readonly view = sticky(this.res);

  protected setFilter(value: string): void {
    this.filter.set(value);
    this.page.set(1);
  }

  protected setSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    this.page.set(1);
  }

  protected stepColor(d: Delivery): string {
    return `var(--${statusMeta('delivery', d.status).tone === 'gray' ? 'ink' : statusMeta('delivery', d.status).tone})`;
  }

  protected stepLabel(d: Delivery): string {
    return d.status === 'disputed' ? 'Litige ouvert après remise' : WAITING[d.step - 1];
  }

  protected exportCsv(): void {
    downloadCsv(
      'livraisons.csv',
      ['ID', 'Colis', 'Trajet', 'Expéditeur', 'Transporteur', 'Échéance', 'Montant', 'Statut'],
      (this.view()?.items ?? []).map((d) => [
        d.id,
        d.shipment.title,
        d.route,
        d.sender.name,
        d.carrier.name,
        d.due_at,
        d.amount,
        statusMeta('delivery', d.status).label,
      ]),
    );
  }
}
