/** Enveloppe renvoyée par l'API PHP (Response::success / Response::error). */
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  errors?: Record<string, string[]>;
}

/** Response::paginated → data: { items, meta } */
export interface PageMeta {
  page: number;
  per_page: number;
  total: number;
  last_page: number;
}

export interface Paginated<T> {
  items: T[];
  meta: PageMeta;
}

/** Paramètres de liste envoyés en query string (?page=1&q=…&status=…). */
export type ListQuery = Record<string, string | number | boolean | null | undefined>;

/** Erreur normalisée, que l'appel parte vers l'API ou vers un JSON. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly errors: Record<string, string[]> = {},
  ) {
    super(message);
  }

  /** Premier message d'erreur de champ si présent, sinon le message global. */
  get firstMessage(): string {
    const first = Object.values(this.errors)[0]?.[0];
    return first ?? this.message;
  }
}
