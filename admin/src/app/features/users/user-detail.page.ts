import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { UsersService } from '../../core/services/users.service';
import { RefPipe, TimeAgoPipe } from '../../shared/pipes';
import { sticky } from '../../shared/resource';
import { AvatarComponent } from '../../shared/ui/avatar.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { StateComponent } from '../../shared/ui/state.component';
import { StatusPillComponent } from '../../shared/ui/status-pill.component';
import { ToastService } from '../../shared/ui/toast.service';

@Component({
  selector: 'app-user-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
    RouterLink,
    RefPipe,
    TimeAgoPipe,
    AvatarComponent,
    IconComponent,
    StateComponent,
    StatusPillComponent,
  ],
  templateUrl: './user-detail.page.html',
})
export class UserDetailPage {
  private readonly users = inject(UsersService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  /** Paramètre de route :id */
  readonly id = input.required<string>();

  protected readonly res = rxResource({
    params: () => ({ id: Number(this.id()) }),
    stream: ({ params }) => this.users.get(params.id),
  });
  protected readonly user = sticky(this.res);

  protected readonly tabs = ['Livraisons', 'Annonces', 'Offres', 'Avis reçus', 'Signalements'];
  protected readonly tab = signal('Livraisons');

  protected readonly busy = signal(false);
  protected readonly showSuspend = signal(false);
  protected readonly suspendDays = signal(7);
  protected readonly suspendReason = signal('');
  protected readonly note = signal('');

  protected readonly fullName = computed(() => {
    const u = this.user();
    return u ? `${u.firstname} ${u.lastname}` : '';
  });
  protected readonly isSuspended = computed(() => ['suspended', 'banned'].includes(this.user()?.status ?? ''));

  // ------------------------------------------------------------------ actions
  protected resetPassword(): void {
    this.run(this.users.sendPasswordReset(this.userId()), 'Code de réinitialisation envoyé par e-mail');
  }

  protected logoutEverywhere(): void {
    this.run(this.users.logoutAll(this.userId()), 'Toutes les sessions ont été fermées', () =>
      this.user.update((u) => (u ? { ...u, sessions: [] } : u)),
    );
  }

  protected confirmSuspend(): void {
    const reason = this.suspendReason().trim();
    if (!reason) {
      this.toast.error('Indiquez le motif de la suspension.');
      return;
    }
    const days = this.suspendDays();
    this.run(this.users.suspend(this.userId(), days, reason), `Compte suspendu ${days} jours`, () => {
      const until = new Date(Date.now() + days * 86400000).toISOString();
      this.user.update((u) =>
        u
          ? {
              ...u,
              status: 'suspended',
              sessions: [],
              suspension: { until, reason, by: this.auth.displayName(), created_at: new Date().toISOString() },
            }
          : u,
      );
      this.showSuspend.set(false);
      this.suspendReason.set('');
    });
  }

  protected unsuspend(): void {
    this.run(this.users.unsuspend(this.userId()), 'Suspension levée', () =>
      this.user.update((u) => (u ? { ...u, status: 'active', suspension: null } : u)),
    );
  }

  protected addNote(): void {
    const body = this.note().trim();
    if (!body) return;
    this.busy.set(true);
    this.users.addNote(this.userId(), body, this.auth.displayName()).subscribe({
      next: (created) => {
        this.user.update((u) => (u ? { ...u, notes: [created, ...u.notes] } : u));
        this.note.set('');
        this.busy.set(false);
        this.toast.success('Note ajoutée');
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(err);
      },
    });
  }

  protected text(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  private userId(): number {
    return Number(this.id());
  }

  private run(action$: Observable<unknown>, success: string, after?: () => void): void {
    this.busy.set(true);
    action$.subscribe({
      next: () => {
        after?.();
        this.busy.set(false);
        this.toast.success(success);
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(err);
      },
    });
  }
}
