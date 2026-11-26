import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ApiError } from '../../core/http/api.models';
import { IconComponent } from './icon.component';

/**
 * États de chargement / erreur / vide, à placer à la place d'un contenu.
 *   <app-state [loading]="res.isLoading()" [error]="res.error()" (retry)="res.reload()" />
 */
@Component({
  selector: 'app-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    @if (error()) {
      <div class="state state--error" role="alert">
        <app-icon name="alert" />
        <span>{{ message() }}</span>
        <button type="button" class="btn btn--sm" (click)="retry.emit()">Réessayer</button>
      </div>
    } @else if (loading()) {
      <div class="state" aria-live="polite"><span class="spinner"></span>Chargement…</div>
    } @else if (empty()) {
      <div class="state">{{ emptyText() }}</div>
    }
  `,
})
export class StateComponent {
  readonly loading = input(false);
  readonly error = input<unknown>(undefined);
  readonly empty = input(false);
  readonly emptyText = input('Aucun résultat.');
  readonly retry = output<void>();

  protected readonly message = computed(() => {
    const err = this.error();
    if (err instanceof ApiError) return err.firstMessage;
    if (err instanceof Error) return err.message;
    return 'Une erreur est survenue.';
  });
}
