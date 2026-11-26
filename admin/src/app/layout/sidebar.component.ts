import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { catchError, of } from 'rxjs';

import { AuthService } from '../core/auth/auth.service';
import { Badges } from '../core/models';
import { DashboardService } from '../core/services/dashboard.service';
import { statusMeta } from '../core/status';
import { AvatarComponent } from '../shared/ui/avatar.component';
import { IconComponent, IconName } from '../shared/ui/icon.component';

interface NavItem {
  label: string;
  icon: IconName;
  link: string;
  badge?: keyof Badges;
}

const NAV: { label: string; items: NavItem[] }[] = [
  { label: 'Pilotage', items: [{ label: 'Tableau de bord', icon: 'dashboard', link: '/dashboard' }] },
  { label: 'Membres', items: [{ label: 'Membres', icon: 'users', link: '/users' }] },
  {
    label: 'Annonces',
    items: [
      { label: 'Trajets', icon: 'trips', link: '/trips' },
      { label: 'Colis', icon: 'parcels', link: '/parcels' },
      { label: 'Offres', icon: 'offers', link: '/offers' },
    ],
  },
  {
    label: 'Opérations',
    items: [
      { label: 'Livraisons', icon: 'deliveries', link: '/deliveries' },
      { label: 'Litiges', icon: 'disputes', link: '/disputes', badge: 'disputes' },
      { label: 'Modération', icon: 'moderation', link: '/moderation', badge: 'reports' },
    ],
  },
  { label: 'Système', items: [{ label: 'Paramètres', icon: 'settings', link: '/settings' }] },
];

@Component({
  selector: 'app-sidebar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, IconComponent, AvatarComponent],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  private readonly auth = inject(AuthService);

  /** Émis quand on clique un lien (pour refermer le menu sur mobile). */
  readonly navigate = output<void>();

  protected readonly groups = NAV;
  protected readonly badges = toSignal(inject(DashboardService).badges$.pipe(catchError(() => of(null))), { initialValue: null });
  protected readonly user = this.auth.user;
  protected readonly displayName = this.auth.displayName;
  protected readonly roleLabel = computed(() => statusMeta('role', this.user()?.role ?? 'user').label);

  protected badgeOf(item: NavItem): number | null {
    const b = this.badges();
    return item.badge && b ? b[item.badge] : null;
  }

  protected logout(): void {
    this.auth.logout();
  }
}
