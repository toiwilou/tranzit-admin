import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';

import { DataSource } from '../core/http/data-source.service';
import { IconComponent } from '../shared/ui/icon.component';
import { SidebarComponent } from './sidebar.component';

/** Mise en page de l'admin connecté : barre latérale + barre du haut + page. */
@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, SidebarComponent, IconComponent],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent {
  private readonly router = inject(Router);
  protected readonly mock = inject(DataSource).useMock;
  protected readonly menuOpen = signal(false);

  /** La recherche globale ouvre la liste des membres filtrée (?q=…). */
  protected search(event: Event, input: HTMLInputElement): void {
    event.preventDefault();
    const q = input.value.trim();
    this.router.navigate(['/users'], { queryParams: q ? { q } : {} });
  }
}
