import { Resource, WritableSignal, linkedSignal } from '@angular/core';

/**
 * Valeur « collante » d'une ressource (rxResource) :
 *  - garde la dernière valeur pendant un rechargement (pas de clignotement des tableaux
 *    quand on tape une recherche ou change de page) ;
 *  - renvoie undefined en cas d'erreur (resource.value() lèverait une exception) ;
 *  - est modifiable : view.update(...) permet de refléter une action localement
 *    (ex. une note ajoutée) sans recharger.
 */
export function sticky<T>(res: Resource<T | undefined>): WritableSignal<T | undefined> {
  return linkedSignal<{ value: T | undefined; error: boolean }, T | undefined>({
    source: () => ({ value: res.hasValue() ? res.value() : undefined, error: res.status() === 'error' }),
    computation: (src, previous) => (src.error ? undefined : (src.value ?? previous?.value)),
  });
}
