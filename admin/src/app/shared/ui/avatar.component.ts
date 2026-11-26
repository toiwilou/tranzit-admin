import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const PALETTE = ['#D7E8E1', '#E6E0F5', '#F5E6D7', '#DCE6F7', '#F2DCDC', '#E3EDD5'];

/** Initiales sur un fond pastel stable (calculé à partir du nom). */
@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (src()) {
      <img [src]="src()" alt="" />
    } @else {
      {{ initials() }}
    }
  `,
  host: {
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
    '[style.font-size.px]': 'size() * 0.38',
    '[style.background]': 'dark() ? "#2B4A46" : color()',
    '[style.color]': 'dark() ? "#FFFFFF" : "#16211F"',
  },
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      border-radius: 50%;
      font-weight: 600;
      overflow: hidden;
    }
    img { width: 100%; height: 100%; object-fit: cover; }
  `,
})
export class AvatarComponent {
  readonly name = input.required<string>();
  readonly src = input<string | null>(null);
  readonly size = input(32);
  readonly dark = input(false);

  protected readonly initials = computed(() =>
    this.name()
      .replace(/\./g, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join(''),
  );

  protected readonly color = computed(() => {
    let hash = 0;
    for (const char of this.name()) hash = (hash * 31 + char.charCodeAt(0)) | 0;
    return PALETTE[Math.abs(hash) % PALETTE.length];
  });
}
