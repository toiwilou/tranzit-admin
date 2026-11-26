import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { ListQuery, Paginated } from '../http/api.models';
import { DataSource } from '../http/data-source.service';
import { Counts, Offer, OfferStats, Parcel, Trip } from '../models';

/** Annonces : trajets, colis (shipments) et offres. */
@Injectable({ providedIn: 'root' })
export class ListingsService {
  private readonly ds = inject(DataSource);

  // ----- trajets
  /** GET /admin/trips?page&q&status&kind  ·  mock : data/trips.json */
  trips(query: ListQuery): Observable<Paginated<Trip> & { counts: Counts }> {
    return this.ds.list<Trip, { counts: Counts }>('/admin/trips', 'trips', query);
  }

  /** POST /admin/trips/{id}/hide */
  hideTrip(id: number): Observable<null> {
    return this.ds.send('POST', `/admin/trips/${id}/hide`);
  }

  /** POST /admin/trip-schedules/{id}/stop → ends_on = aujourd'hui, plus de génération */
  stopSchedule(scheduleId: number): Observable<null> {
    return this.ds.send('POST', `/admin/trip-schedules/${scheduleId}/stop`);
  }

  // ----- colis
  /** GET /admin/shipments?per_page=100&q  ·  mock : data/parcels.json */
  parcels(query: ListQuery): Observable<Paginated<Parcel> & { counts: Counts }> {
    return this.ds.list<Parcel, { counts: Counts }>('/admin/shipments', 'parcels', query);
  }

  /** POST /admin/shipments/{id}/hide */
  hideParcel(id: number): Observable<null> {
    return this.ds.send('POST', `/admin/shipments/${id}/hide`);
  }

  // ----- offres
  /** GET /admin/offers?page&q&status  ·  mock : data/offers.json */
  offers(query: ListQuery): Observable<Paginated<Offer> & { stats: OfferStats }> {
    return this.ds.list<Offer, { stats: OfferStats }>('/admin/offers', 'offers', query);
  }

  /** POST /admin/offers/{id}/cancel */
  cancelOffer(id: number): Observable<null> {
    return this.ds.send('POST', `/admin/offers/${id}/cancel`);
  }
}
