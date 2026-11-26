import { Tone } from './models';

/**
 * Libellés et couleurs de tous les statuts (une seule source de vérité).
 * L'API et les JSON renvoient des codes (« in_transit ») ; l'écran affiche les libellés.
 */
export const STATUS = {
  user: {
    active: ['Actif', 'green'],
    unverified: ['Non vérifié', 'blue'],
    suspended: ['Suspendu', 'amber'],
    banned: ['Banni', 'red'],
  },
  role: {
    user: ['Membre', 'gray'],
    readonly: ['Lecture seule', 'gray'],
    moderator: ['Modérateur', 'blue'],
    admin: ['Admin', 'green'],
    super_admin: ['Super admin', 'dark'],
  },
  trip: {
    published: ['Publié', 'green'],
    full: ['Complet', 'gray'],
    in_progress: ['En route', 'blue'],
    cancelled: ['Annulé', 'red'],
    flagged: ['Signalé', 'amber'],
  },
  parcel: {
    published: ['Publiés', 'gray'],
    negotiating: ['En négociation', 'amber'],
    booked: ['Réservés', 'green'],
    in_transit: ['En transit', 'blue'],
    delivered: ['Livrés', 'dark'],
  },
  offer: {
    pending: ['En attente', 'blue'],
    countered: ['Contre-offre', 'amber'],
    accepted: ['Acceptée', 'green'],
    rejected: ['Refusée', 'gray'],
    expired: ['Expirée', 'gray'],
  },
  delivery: {
    awaiting_pickup: ['À récupérer', 'green'],
    in_transit: ['En transit', 'blue'],
    late: ['En retard', 'amber'],
    delivered: ['Livrée', 'gray'],
    disputed: ['En litige', 'red'],
  },
  dispute: {
    open: ['Ouvert', 'red'],
    in_review: ['En examen', 'amber'],
    resolved: ['Résolu', 'green'],
  },
  report: {
    message: ['Message', 'blue'],
    listing: ['Annonce', 'amber'],
    review: ['Avis', 'gray'],
    profile: ['Profil', 'red'],
  },
  activity: {
    delivered: ['Livré', 'green'],
    offer: ['Offre', 'gray'],
    dispute: ['Litige', 'red'],
    trip: ['Trajet', 'blue'],
    user: ['Membre', 'gray'],
    report: ['Signal.', 'amber'],
  },
} as const satisfies Record<string, Record<string, readonly [string, Tone]>>;

export type StatusDomain = keyof typeof STATUS;

export function statusMeta(domain: StatusDomain, code: string): { label: string; tone: Tone } {
  if (domain === 'role') code = code.toLowerCase().replace(/^role_/, ''); // ROLE_ADMIN → admin
  const entry = (STATUS[domain] as Record<string, readonly [string, Tone]>)[code];
  return entry ? { label: entry[0], tone: entry[1] } : { label: code, tone: 'gray' };
}

/** Options pour un <select> ou des onglets : [{ value, label }] */
export function statusOptions(domain: StatusDomain): { value: string; label: string }[] {
  return Object.entries(STATUS[domain]).map(([value, [label]]) => ({ value, label }));
}
