import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { StatusDomain, statusMeta } from '../../core/status';

/**
 * Pastille de statut.  <app-status [domain]="'delivery'" [code]="d.status" />
 * variant="tag" → étiquette rectangulaire en capitales (activité, modération).
 */
@Component({
  selector: 'app-status',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="classes()">{{ meta().label }}</span>`,
})
export class StatusPillComponent {
  readonly domain = input.required<StatusDomain>();
  readonly code = input.required<string>();
  readonly variant = input<'pill' | 'tag'>('pill');

  protected readonly meta = computed(() => statusMeta(this.domain(), this.code()));
  protected readonly classes = computed(() => `${this.variant()} ${this.variant()}--${this.meta().tone}`);
}
