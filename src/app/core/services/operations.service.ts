import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { ListQuery, Paginated } from '../http/api.models';
import { DataSource } from '../http/data-source.service';
import { Counts, Delivery, Dispute, DisputeDecision, Report, ReportAction } from '../models';

/** Opérations : livraisons, litiges, modération. */
@Injectable({ providedIn: 'root' })
export class OperationsService {
  private readonly ds = inject(DataSource);

  // ----- livraisons
  /** GET /admin/deliveries?page&q&status  ·  mock : data/deliveries.json */
  deliveries(query: ListQuery): Observable<Paginated<Delivery> & { counts: Counts }> {
    return this.ds.list<Delivery, { counts: Counts }>('/admin/deliveries', 'deliveries', query);
  }

  // ----- litiges
  /** GET /admin/disputes?page&q&status  ·  mock : data/disputes.json */
  disputes(query: ListQuery): Observable<Paginated<Dispute> & { counts: Counts }> {
    return this.ds.list<Dispute, { counts: Counts }>('/admin/disputes', 'disputes', query);
  }

  /** GET /admin/disputes/{id}  ·  mock : data/disputes.json (recherche par id) */
  dispute(id: number): Observable<Dispute> {
    return this.ds.getById<Dispute>('/admin/disputes', 'disputes', id);
  }

  /** POST /admin/disputes/{id}/assign { admin_id } */
  assignDispute(id: number, adminId: number): Observable<null> {
    return this.ds.send('POST', `/admin/disputes/${id}/assign`, { admin_id: adminId });
  }

  /** POST /admin/disputes/{id}/resolve { outcome, refund_amount, message, warn_carrier } */
  resolveDispute(id: number, decision: DisputeDecision): Observable<null> {
    return this.ds.send('POST', `/admin/disputes/${id}/resolve`, decision);
  }

  /** POST /admin/disputes/{id}/request-info { message } */
  requestInfo(id: number, message: string): Observable<null> {
    return this.ds.send('POST', `/admin/disputes/${id}/request-info`, { message });
  }

  // ----- modération
  /** GET /admin/reports?type  ·  mock : data/reports.json */
  reports(query: ListQuery): Observable<Paginated<Report> & { counts: Counts; avg_handling_hours: number }> {
    return this.ds.list<Report, { counts: Counts; avg_handling_hours: number }>('/admin/reports', 'reports', query);
  }

  /** POST /admin/reports/{id}/dismiss | hide | hide-and-suspend */
  handleReport(id: number, action: ReportAction): Observable<null> {
    return this.ds.send('POST', `/admin/reports/${id}/${action}`);
  }
}
