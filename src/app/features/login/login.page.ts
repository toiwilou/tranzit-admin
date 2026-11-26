import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/http/api.models';
import { DataSource } from '../../core/http/data-source.service';
import { IconComponent } from '../../shared/ui/icon.component';

@Component({
  selector: 'app-login-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly mock = inject(DataSource).useMock;

  /** Query params ?redirect=/users&expired=1 (liés par withComponentInputBinding). */
  readonly redirect = input<string>();
  readonly expired = input<string>();

  protected readonly email = signal(this.mock ? 'nadia.k@tranzit.app' : '');
  protected readonly password = signal('');
  protected readonly remember = signal(true);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.loading()) return;
    if (!this.email() || !this.password()) {
      this.error.set('Renseignez votre e-mail et votre mot de passe.');
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.auth.login(this.email().trim(), this.password(), this.remember()).subscribe({
      next: () => this.router.navigateByUrl(this.redirect() || '/dashboard'),
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(err instanceof ApiError ? err.firstMessage : 'Connexion impossible.');
      },
    });
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
