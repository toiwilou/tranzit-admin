import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { PageMeta } from '../../core/http/api.models';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, DecimalPipe],
  template: `
    <span class="muted">{{ from() }}–{{ to() }} sur {{ meta().total | number }}</span>
    <nav class="pager" aria-label="Pagination">
      <button type="button" class="pager__btn" [disabled]="meta().page <= 1" (click)="go(meta().page - 1)" aria-label="Page précédente">
        <app-icon name="chevronLeft" [size]="14" />
      </button>
      @for (p of pages(); track $index) {
        @if (p === 0) {
          <span class="pager__gap">…</span>
        } @else {
          <button type="button" class="pager__btn" [class.is-active]="p === meta().page" [attr.aria-current]="p === meta().page ? 'page' : null" (click)="go(p)">
            {{ p }}
          </button>
        }
      }
      <button type="button" class="pager__btn" [disabled]="meta().page >= meta().last_page" (click)="go(meta().page + 1)" aria-label="Page suivante">
        <app-icon name="chevronRight" [size]="14" />
      </button>
    </nav>
  `,
  host: { class: 'pagination' },
})
export class PaginationComponent {
  readonly meta = input.required<PageMeta>();
  readonly pageChange = output<number>();

  protected readonly from = computed(() => (this.meta().total === 0 ? 0 : (this.meta().page - 1) * this.meta().per_page + 1));
  protected readonly to = computed(() => Math.min(this.meta().page * this.meta().per_page, this.meta().total));

  /** 1 … 4 5 6 … 20  (0 = points de suspension) */
  protected readonly pages = computed(() => {
    const { page, last_page: last } = this.meta();
    const set = new Set([1, last, page - 1, page, page + 1].filter((p) => p >= 1 && p <= last));
    const sorted = [...set].sort((a, b) => a - b);
    const out: number[] = [];
    sorted.forEach((p, i) => {
      if (i > 0 && p - sorted[i - 1] > 1) out.push(0);
      out.push(p);
    });
    return out;
  });

  protected go(page: number): void {
    if (page !== this.meta().page) this.pageChange.emit(page);
  }
}
