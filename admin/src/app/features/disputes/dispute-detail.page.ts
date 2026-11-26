import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { DisputeOutcome } from '../../core/models';
import { OperationsService } from '../../core/services/operations.service';
import { RefPipe, TimeAgoPipe } from '../../shared/pipes';
import { sticky } from '../../shared/resource';
import { AvatarComponent } from '../../shared/ui/avatar.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { StateComponent } from '../../shared/ui/state.component';
import { StatusPillComponent } from '../../shared/ui/status-pill.component';
import { ToastService } from '../../shared/ui/toast.service';

const OUTCOMES: { value: DisputeOutcome; label: string; hint: string }[] = [
  { value: 'sender', label: "En faveur de l'expéditeur", hint: 'Remboursement total, avis du transporteur pénalisé' },
  { value: 'shared', label: 'Partage des responsabilités', hint: 'Remboursement partiel, aucun avis pénalisé' },
  { value: 'carrier', label: 'En faveur du transporteur', hint: 'Paiement maintenu, litige classé' },
  { value: 'dismissed', label: 'Sans suite', hint: "Fermeture sans décision (accord à l'amiable)" },
];

@Component({
  selector: 'app-dispute-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, DatePipe, RouterLink, RefPipe, TimeAgoPipe, AvatarComponent, IconComponent, StateComponent, StatusPillComponent],
  templateUrl: './dispute-detail.page.html',
})
export class DisputeDetailPage {
  private readonly ops = inject(OperationsService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly id = input.required<string>();

  protected readonly outcomes = OUTCOMES;

  protected readonly res = rxResource({
    params: () => ({ id: Number(this.id()) }),
    stream: ({ params }) => this.ops.dispute(params.id),
  });
  protected readonly dispute = sticky(this.res);

  // Formulaire de décision : réinitialisé quand on change de litige (pas à chaque mise à jour locale)
  private readonly disputeId = computed(() => this.dispute()?.id);
  private readonly amount = computed(() => this.dispute()?.delivery.amount ?? 0);
  protected readonly outcome = linkedSignal<DisputeOutcome>(() => {
    this.disputeId();
    return 'shared';
  });
  protected readonly refund = linkedSignal(() => {
    this.disputeId();
    return Math.round(this.amount() * 50) / 100;
  });
  protected readonly message = linkedSignal(() => {
    this.disputeId();
    return '';
  });
  protected readonly warnCarrier = signal(false);
  protected readonly busy = signal(false);

  protected readonly isClosed = computed(() => this.dispute()?.status === 'resolved');

  protected pickOutcome(value: DisputeOutcome): void {
    this.outcome.set(value);
    const amount = this.dispute()?.delivery.amount ?? 0;
    if (value === 'sender') this.refund.set(amount);
    if (value === 'shared') this.refund.set(Math.round(amount * 50) / 100);
    if (value === 'carrier' || value === 'dismissed') this.refund.set(0);
  }

  protected text(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected assignToMe(): void {
    const me = this.auth.user();
    const d = this.dispute();
    if (!me || !d) return;
    this.busy.set(true);
    this.ops.assignDispute(d.id, me.id).subscribe({
      next: () => {
        const name = this.auth.displayName();
        this.dispute.update((x) =>
          x
            ? {
                ...x,
                assignee: { id: me.id, name },
                events: [...x.events, { at: new Date().toISOString(), text: `Litige assigné à ${name}`, tone: 'blue' }],
              }
            : x,
        );
        this.busy.set(false);
        this.toast.success('Litige assigné');
      },
      error: (err) => this.fail(err),
    });
  }

  protected requestInfo(): void {
    const d = this.dispute();
    if (!d) return;
    const message = this.message().trim() || 'Merci de nous transmettre des précisions et, si possible, des photos.';
    this.busy.set(true);
    this.ops.requestInfo(d.id, message).subscribe({
      next: () => {
        this.dispute.update((x) =>
          x ? { ...x, status: 'in_review', events: [...x.events, { at: new Date().toISOString(), text: 'Précisions demandées aux deux parties', tone: 'amber' }] } : x,
        );
        this.busy.set(false);
        this.toast.success('Demande de précisions envoyée');
      },
      error: (err) => this.fail(err),
    });
  }

  protected resolve(): void {
    const d = this.dispute();
    if (!d) return;
    const message = this.message().trim();
    if (!message) {
      this.toast.error('Rédigez le message envoyé aux deux parties.');
      return;
    }
    const decision = { outcome: this.outcome(), refund_amount: this.refund(), message, warn_carrier: this.warnCarrier() };
    this.busy.set(true);
    this.ops.resolveDispute(d.id, decision).subscribe({
      next: () => {
        const label = OUTCOMES.find((o) => o.value === decision.outcome)?.label ?? '';
        const now = new Date().toISOString();
        this.dispute.update((x) =>
          x
            ? {
                ...x,
                status: 'resolved',
                resolution: { ...decision, resolved_by: this.auth.displayName(), resolved_at: now },
                events: [...x.events, { at: now, text: `Clôturé : ${label.toLowerCase()}`, tone: 'green' }],
              }
            : x,
        );
        this.busy.set(false);
        this.toast.success('Litige clôturé, les deux parties sont notifiées');
      },
      error: (err) => this.fail(err),
    });
  }

  protected outcomeLabel(value: DisputeOutcome): string {
    return OUTCOMES.find((o) => o.value === value)?.label ?? value;
  }

  private fail(err: unknown): void {
    this.busy.set(false);
    this.toast.error(err);
  }
}
