import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { AdminRole, PlatformSettings } from '../../core/models';
import { SettingsService } from '../../core/services/settings.service';
import { statusMeta } from '../../core/status';
import { TimeAgoPipe } from '../../shared/pipes';
import { sticky } from '../../shared/resource';
import { AvatarComponent } from '../../shared/ui/avatar.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { PaginationComponent } from '../../shared/ui/pagination.component';
import { StateComponent } from '../../shared/ui/state.component';
import { StatusPillComponent } from '../../shared/ui/status-pill.component';
import { ToastService } from '../../shared/ui/toast.service';

@Component({
  selector: 'app-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, TimeAgoPipe, AvatarComponent, IconComponent, PaginationComponent, StateComponent, StatusPillComponent],
  templateUrl: './settings.page.html',
})
export class SettingsPage {
  private readonly service = inject(SettingsService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);

  protected readonly sections = [
    { id: 'rules', label: 'Règles de la plateforme' },
    { id: 'team', label: 'Équipe et rôles' },
    { id: 'audit', label: "Journal d'audit" },
  ];
  protected readonly adminRoles: { value: AdminRole; label: string }[] = (['admin', 'moderator', 'readonly'] as AdminRole[]).map(
    (value) => ({ value, label: statusMeta('role', value).label }),
  );

  /** Seuls les rôles super_admin et admin peuvent modifier les règles et inviter. */
  protected readonly canEdit = computed(() => ['super_admin', 'admin'].includes(this.auth.user()?.role ?? ''));

  // ----- règles
  protected readonly settingsRes = rxResource({ stream: () => this.service.get() });
  /** Copie modifiable du formulaire (repart des valeurs serveur à chaque chargement). */
  protected readonly form = sticky(this.settingsRes);
  protected readonly dirty = signal(false);
  protected readonly saving = signal(false);

  // ----- équipe
  protected readonly teamRes = rxResource({ stream: () => this.service.team() });
  protected readonly team = sticky(this.teamRes);
  protected readonly showInvite = signal(false);
  protected readonly inviteEmail = signal('');
  protected readonly inviteRole = signal<AdminRole>('moderator');

  // ----- audit
  protected readonly auditPage = signal(1);
  protected readonly auditRes = rxResource({
    params: () => ({ page: this.auditPage(), per_page: 5 }),
    stream: ({ params }) => this.service.audit(params),
  });
  protected readonly audit = sticky(this.auditRes);

  protected setRule(key: string, event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.form.update((f) => (f ? { ...f, rules: f.rules.map((r) => (r.key === key ? { ...r, value } : r)) } : f));
    this.dirty.set(true);
  }

  protected togglePhone(): void {
    this.form.update((f) => (f ? { ...f, phone_required_to_publish: !f.phone_required_to_publish } : f));
    this.dirty.set(true);
  }

  protected cancel(): void {
    this.settingsRes.reload();
    this.dirty.set(false);
  }

  protected save(settings: PlatformSettings): void {
    this.saving.set(true);
    this.service.save(settings).subscribe({
      next: () => {
        this.saving.set(false);
        this.dirty.set(false);
        this.toast.success('Paramètres enregistrés');
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(err);
      },
    });
  }

  protected invite(): void {
    const email = this.inviteEmail().trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      this.toast.error('Adresse e-mail invalide.');
      return;
    }
    this.saving.set(true);
    this.service.invite(email, this.inviteRole()).subscribe({
      next: () => {
        this.saving.set(false);
        this.showInvite.set(false);
        this.inviteEmail.set('');
        this.toast.success(`Invitation envoyée à ${email}`);
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(err);
      },
    });
  }

  protected text(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
