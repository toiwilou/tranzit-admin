import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';

import { UserRow } from '../../core/models';
import { UsersService } from '../../core/services/users.service';
import { statusMeta, statusOptions } from '../../core/status';
import { downloadCsv } from '../../shared/csv';
import { sticky } from '../../shared/resource';
import { AvatarComponent } from '../../shared/ui/avatar.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { PaginationComponent } from '../../shared/ui/pagination.component';
import { StateComponent } from '../../shared/ui/state.component';
import { StatusPillComponent } from '../../shared/ui/status-pill.component';

@Component({
  selector: 'app-users-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, DecimalPipe, RouterLink, AvatarComponent, IconComponent, PaginationComponent, StateComponent, StatusPillComponent],
  templateUrl: './users.page.html',
})
export class UsersPage {
  private readonly users = inject(UsersService);
  private readonly router = inject(Router);

  /** Query params ?q=…&status=… (recherche globale, liens du tableau de bord). */
  readonly q = input<string>();
  readonly status = input<string>();

  protected readonly tabs = [{ value: 'all', label: 'Tous' }, ...statusOptions('user')];
  protected readonly roles = [{ value: 'all', label: 'Tous les rôles' }, ...statusOptions('role')];

  protected readonly search = linkedSignal(() => this.q() ?? '');
  protected readonly statusFilter = linkedSignal(() => this.status() ?? 'all');
  protected readonly role = signal('all');
  protected readonly page = signal(1);

  protected readonly res = rxResource({
    params: () => ({
      q: this.search(),
      status: this.statusFilter(),
      role: this.role(),
      page: this.page(),
      per_page: 10,
    }),
    stream: ({ params }) => this.users.list(params),
  });
  protected readonly view = sticky(this.res);

  protected setSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    this.page.set(1);
  }

  protected setStatus(value: string): void {
    this.statusFilter.set(value);
    this.page.set(1);
  }

  protected setRole(event: Event): void {
    this.role.set((event.target as HTMLSelectElement).value);
    this.page.set(1);
  }

  protected open(user: UserRow): void {
    this.router.navigate(['/users', user.id]);
  }

  protected exportCsv(): void {
    const rows = this.view()?.items ?? [];
    downloadCsv(
      'membres.csv',
      ['ID', 'Prénom', 'Nom', 'E-mail', 'Téléphone', 'Rôle', 'Statut', 'Note', 'Livraisons', 'Inscription'],
      rows.map((u) => [
        u.id,
        u.firstname,
        u.lastname,
        u.email,
        u.phone,
        statusMeta('role', u.role).label,
        statusMeta('user', u.status).label,
        u.rating_avg,
        u.deliveries_count,
        u.created_at.slice(0, 10),
      ]),
    );
  }
}
