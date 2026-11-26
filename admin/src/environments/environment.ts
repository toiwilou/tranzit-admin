/**
 * Configuration de l'admin TranZit.
 *
 *  useMock = true  → toutes les lectures viennent des fichiers JSON de public/data/
 *                    et les actions (suspendre, clôturer un litige…) sont simulées.
 *  useMock = false → toutes les requêtes partent vers l'API PHP (apiUrl) avec le JWT.
 *
 * C'est le SEUL interrupteur à changer pour passer de la démo à l'API réelle.
 */
export const environment = {
  useMock: true,
  apiUrl: 'https://api-tranzit.digital-daily.fr',
  /** Latence simulée en mode mock (ms), pour voir les états de chargement. */
  mockDelay: 300,
};
