import { Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { ApiError } from '../../core/http/api.models';

export interface Toast {
  id: number;
  text: string;
  tone: 'success' | 'error';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private nextId = 1;

  /** Succès d'une action. En mode mock, on précise qu'elle est simulée. */
  success(text: string): void {
    this.push(environment.useMock ? `${text} (simulé · mode démo)` : text, 'success');
  }

  error(err: unknown): void {
    const text = err instanceof ApiError ? err.firstMessage : err instanceof Error ? err.message : String(err);
    this.push(text, 'error');
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private push(text: string, tone: Toast['tone']): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list, { id, text, tone }]);
    setTimeout(() => this.dismiss(id), 4000);
  }
}
