import { AdminUser, AuthTokens } from '../models';

const TOKENS_KEY = 'tz_admin_tokens';
const USER_KEY = 'tz_admin_user';

/**
 * Stockage des jetons.
 * « Rester connecté » coché → localStorage (survit à la fermeture du navigateur),
 * sinon sessionStorage (effacé à la fermeture de l'onglet).
 */
export class TokenStorage {
  save(tokens: AuthTokens, user: AdminUser, remember: boolean): void {
    this.clear();
    const store = remember ? localStorage : sessionStorage;
    safe(() => {
      store.setItem(TOKENS_KEY, JSON.stringify(tokens));
      store.setItem(USER_KEY, JSON.stringify(user));
    });
  }

  /** Après un refresh : on réécrit dans le même stockage que celui d'origine. */
  updateTokens(tokens: AuthTokens): void {
    const store = this.currentStore() ?? sessionStorage;
    safe(() => store.setItem(TOKENS_KEY, JSON.stringify(tokens)));
  }

  updateUser(user: AdminUser): void {
    const store = this.currentStore() ?? sessionStorage;
    safe(() => store.setItem(USER_KEY, JSON.stringify(user)));
  }

  tokens(): AuthTokens | null {
    return this.read<AuthTokens>(TOKENS_KEY);
  }

  user(): AdminUser | null {
    return this.read<AdminUser>(USER_KEY);
  }

  clear(): void {
    safe(() => {
      for (const store of [localStorage, sessionStorage]) {
        store.removeItem(TOKENS_KEY);
        store.removeItem(USER_KEY);
      }
    });
  }

  private currentStore(): Storage | null {
    return (
      safe(() => {
        if (localStorage.getItem(TOKENS_KEY)) return localStorage;
        if (sessionStorage.getItem(TOKENS_KEY)) return sessionStorage;
        return null;
      }) ?? null
    );
  }

  private read<T>(key: string): T | null {
    return (
      safe(() => {
        const raw = localStorage.getItem(key) ?? sessionStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : null;
      }) ?? null
    );
  }
}

/** Le stockage peut être indisponible (navigation privée stricte…) : on ne plante jamais. */
function safe<T>(fn: () => T): T | undefined {
  try {
    return fn();
  } catch {
    return undefined;
  }
}
