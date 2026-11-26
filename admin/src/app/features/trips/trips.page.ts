import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { Trip } from '../../core/models';
import { ListingsService } from '../../core/services/listings.service';
import { statusOptions } from '../../core/status';
import { RefPipe, WeekdayPipe } from '../../shared/pipes';
import { sticky } from '../../shared/resource';
import { IconComponent } from '../../shared/ui/icon.component';
import { PaginationComponent } from '../../shared/ui/pagination.component';
import { StateComponent } from '../../shared/ui/state.component';
import { StatusPillComponent } from '../../shared/ui/status-pill.component';
import { ToastService } from '../../shared/ui/toast.service';

@Component({
  selector: 'app-trips-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, RefPipe, WeekdayPipe, IconComponent, PaginationComponent, StateComponent, StatusPillComponent],
  templateUrl: './trips.page.html',
})
export class TripsPage {
  private readonly listings = inject(ListingsService);
  private readonly toast = inject(ToastService);

  protected readonly kinds = [
    { value: 'all', label: 'Tous' },
    { value: 'one_off', label: 'Ponctuels' },
    { value: 'recurring', label: 'Récurrents' },
  ];
  protected readonly statuses = [{ value: 'all', label: 'Tous les statuts' }, ...statusOptions('trip')];
  protected readonly weekLetters = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

  protected readonly kind = signal('all');
  protected readonly status = signal('all');
  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly selectedId = signal<number | null>(null);
  protected readonly busy = signal(false);

  protected readonly res = rxResource({
    params: () => ({ kind: this.kind(), status: this.status(), q: this.search(), page: this.page(), per_page: 10 }),
    stream: ({ params }) => this.listings.trips(params),
  });
  protected readonly view = sticky(this.res);

  /** Trajet affiché dans le panneau : celui cliqué, sinon le premier de la page. */
  protected readonly selected = computed<Trip | undefined>(() => {
    const items = this.view()?.items ?? [];
    return items.find((t) => t.id === this.selectedId()) ?? items[0];
  });

  protected filter(signalToSet: 'kind' | 'status' | 'search', value: string): void {
    this[signalToSet].set(value);
    this.page.set(1);
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected capacityPct(t: Trip): number {
    return t.capacity ? (t.booked / t.capacity) * 100 : 0;
  }

  protected hide(trip: Trip): void {
    this.busy.set(true);
    this.listings.hideTrip(trip.id).subscribe({
      next: () => {
        this.patch(trip.id, { status: 'cancelled' });
        this.busy.set(false);
        this.toast.success('Annonce masquée');
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(err);
      },
    });
  }

  protected stopSchedule(trip: Trip): void {
    if (!trip.schedule) return;
    this.busy.set(true);
    this.listings.stopSchedule(trip.schedule.id).subscribe({
      next: () => {
        const today = new Date().toISOString().slice(0, 10);
        this.patch(trip.id, { schedule: { ...trip.schedule!, ends_on: today, next: trip.schedule!.next.slice(0, 1) } });
        this.busy.set(false);
        this.toast.success('Récurrence arrêtée, plus aucun trajet ne sera généré');
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(err);
      },
    });
  }

  private patch(id: number, changes: Partial<Trip>): void {
    this.view.update((v) => (v ? { ...v, items: v.items.map((t) => (t.id === id ? { ...t, ...changes } : t)) } : v));
  }
}
