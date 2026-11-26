# TranZit Admin (Angular)

Back-office de TranZit : membres, trajets, colis, offres, livraisons, litiges, modération et paramètres.

- **Angular 20** : composants standalone, signals, `rxResource`, nouveau control flow (`@if`, `@for`)
- Aucune librairie UI : styles maison dans `src/styles.scss`
- Fonctionne **sans API** grâce aux fichiers JSON de `public/data/`

---

## 1. Lancer le projet

### Prérequis

- **Node.js 20.19+ ou 22.12+** (vérifier avec `node -v`)
- npm (fourni avec Node)

### Installation et démarrage

```bash
npm install
npm start
```

Ouvrez **http://localhost:4200**.

### Se connecter (mode démo)

| Champ        | Valeur                                    |
| ------------ | ----------------------------------------- |
| E-mail       | n'importe lequel (pré-rempli)             |
| Mot de passe | **6 caractères minimum**, ex. `secret123` |

Un mot de passe de moins de 6 caractères affiche l'erreur « Identifiants incorrects » : c'est fait exprès, pour tester l'écran d'erreur.

En mode démo, un badge orange **« Mode démo · JSON »** s'affiche en haut à droite. Les actions (suspendre, clôturer un litige…) sont simulées : le message de confirmation se termine par « (simulé · mode démo) ».

---

## 2. Le switch JSON ↔ API

Tout se règle dans **`src/environments/environment.ts`** :

```ts
export const environment = {
  useMock: true,                                // true = JSON, false = API
  apiUrl: 'https://api-tranzit.digital-daily.fr',
  mockDelay: 300,                               // latence simulée en mode JSON (ms)
};
```

| `useMock` | Lectures                         | Actions (POST/PATCH…)      | Connexion                        |
| --------- | -------------------------------- | -------------------------- | -------------------------------- |
| `true`    | `public/data/<fichier>.json`     | simulées, rien n'est envoyé | `data/auth-login.json`           |
| `false`   | `GET {apiUrl}/admin/...` + JWT   | envoyées à l'API           | `POST /auth/login` (vrai JWT)    |

### Comment ça marche

Toutes les requêtes passent par **un seul service** : `src/app/core/http/data-source.service.ts`.
Chaque appel donne **le chemin de l'API ET le nom du fichier JSON** :

```ts
// src/app/core/services/users.service.ts
list(query: ListQuery) {
  return this.ds.list<UserRow>('/admin/users', 'users', query);
  //                            ↑ mode API      ↑ mode JSON → public/data/users.json
}
```

| Méthode                                | Mode API                                   | Mode JSON                                                     |
| -------------------------------------- | ------------------------------------------ | ------------------------------------------------------------- |
| `ds.get(path, file)`                   | `GET path`                                 | lit `file.json`                                               |
| `ds.list(path, file, query)`           | `GET path?page=…&q=…&status=…`             | lit `file.json`, puis recherche, filtres et pagination faits dans le navigateur |
| `ds.getById(path, file, id)`           | `GET path/{id}`                            | cherche l'`id` dans `file.json`                               |
| `ds.send('POST', path, body, mock)`    | `POST path` avec le body                   | renvoie `mock` après le délai, rien n'est envoyé              |

Les pages ne savent pas d'où viennent les données. Pour passer à l'API, **on ne touche à aucune page** : il suffit de mettre `useMock: false`.

---

## 3. Les fichiers JSON (`public/data/`)

Ils sont dans `public/data/` et non à la racine du projet : Angular copie automatiquement le dossier `public/` dans le build, donc les fichiers sont accessibles à l'adresse `/data/users.json`, en local comme en production.

Ils ont **exactement le format de réponse de l'API PHP** (`Response::success` / `Response::paginated`) :

```jsonc
// objet simple
{ "success": true, "data": { ... } }

// liste paginée (+ champs en plus possibles : counts, stats…)
{ "success": true, "data": { "items": [ ... ], "meta": { "page": 1, "per_page": 10, "total": 24, "last_page": 3 }, "counts": { ... } } }
```

| Fichier             | Écran(s)                      | Endpoint API attendu                  |
| ------------------- | ----------------------------- | ------------------------------------- |
| `auth-login.json`   | Connexion                     | `POST /auth/login` (existe déjà)      |
| `dashboard.json`    | Tableau de bord               | `GET /admin/dashboard?period=30d`     |
| `badges.json`       | Compteurs de la barre latérale | `GET /admin/badges`                   |
| `users.json`        | Membres                       | `GET /admin/users`                    |
| `user-details.json` | Fiche membre                  | `GET /admin/users/{id}`               |
| `trips.json`        | Trajets (+ récurrence)        | `GET /admin/trips`                    |
| `parcels.json`      | Colis                         | `GET /admin/shipments`                |
| `offers.json`       | Offres et négociations        | `GET /admin/offers`                   |
| `deliveries.json`   | Livraisons                    | `GET /admin/deliveries`               |
| `disputes.json`     | Litiges (liste et détail)     | `GET /admin/disputes`, `GET /admin/disputes/{id}` |
| `reports.json`      | Modération                    | `GET /admin/reports`                  |
| `settings.json`     | Paramètres : règles           | `GET /admin/settings`                 |
| `team.json`         | Paramètres : équipe           | `GET /admin/team`                     |
| `audit-logs.json`   | Paramètres : journal d'audit  | `GET /admin/audit-logs`               |

**Modifier les données** : éditez le JSON puis rechargez la page, sans redémarrer.
Conventions : les dates sont en ISO 8601 **UTC** (`2026-11-26T10:05:00Z`) et affichées à l'heure locale ; les montants sont en euros (nombre décimal) ; les statuts sont des codes (`in_transit`) traduits par `src/app/core/status.ts`.

---

## 4. Passer à l'API PHP

1. Mettre `useMock: false` dans `src/environments/environment.ts`.
2. **CORS** : l'API doit accepter l'origine de l'admin (`http://localhost:4200` en développement, puis le domaine de l'admin) avec les en-têtes `Authorization` et `Content-Type`. Voir `Cors.php` / `CORS_ALLOWED_ORIGINS` dans le `.env` de l'API.
3. **Base de données** : votre colonne `users.role` utilise le format `ROLE_USER`. L'admin accepte ce format (`ROLE_ADMIN` est lu comme `admin`). Rôles autorisés à se connecter : `ROLE_SUPER_ADMIN`, `ROLE_ADMIN`, `ROLE_MODERATOR` et `ROLE_READONLY`. L'API doit aussi le vérifier avec un middleware admin sur `/admin/*`. Il faut également ajouter une colonne `users.status` (`active`, `unverified`, `suspended`, `banned`). Le filtre « rôle » de la page Membres envoie `role=admin` : côté API, comparez avec `ROLE_` + la valeur en majuscules.
4. Implémenter les routes `/admin/*` ci-dessous en renvoyant **la même forme que les JSON**.

### Endpoints d'écriture appelés par l'admin

| Action                        | Requête                                                                           |
| ----------------------------- | --------------------------------------------------------------------------------- |
| Suspendre un membre           | `POST /admin/users/{id}/suspend` `{ days, reason }`                               |
| Lever la suspension           | `POST /admin/users/{id}/unsuspend`                                                |
| Déconnecter partout           | `POST /admin/users/{id}/logout-all`                                               |
| Envoyer un code de réinitialisation | `POST /admin/users/{id}/password-reset`                                     |
| Ajouter une note interne      | `POST /admin/users/{id}/notes` `{ body }` → renvoie la note créée                 |
| Masquer un trajet / un colis  | `POST /admin/trips/{id}/hide` · `POST /admin/shipments/{id}/hide`                 |
| Arrêter une récurrence        | `POST /admin/trip-schedules/{id}/stop`                                            |
| Annuler une offre             | `POST /admin/offers/{id}/cancel`                                                  |
| Assigner un litige            | `POST /admin/disputes/{id}/assign` `{ admin_id }`                                 |
| Demander des précisions       | `POST /admin/disputes/{id}/request-info` `{ message }`                            |
| Clôturer un litige            | `POST /admin/disputes/{id}/resolve` `{ outcome, refund_amount, message, warn_carrier }` |
| Traiter un signalement        | `POST /admin/reports/{id}/dismiss` · `/hide` · `/hide-and-suspend`               |
| Enregistrer les paramètres    | `PATCH /admin/settings` `{ rules: { offer_ttl_hours: 48, … }, phone_required_to_publish }` |
| Inviter un membre de l'équipe | `POST /admin/team/invitations` `{ email, role }`                                  |

Toutes les listes acceptent `page`, `per_page`, `q` (recherche) et leurs filtres (`status`, `role`, `kind`, `type`). Les valeurs vides ou `all` ne sont pas envoyées.

### Authentification (mode API)

- **Connexion** : `POST /auth/login` → `{ user, tokens }`. Les jetons sont stockés dans le `localStorage` si « Rester connecté » est coché, sinon dans le `sessionStorage`.
- **Chaque requête** vers `apiUrl` reçoit l'en-tête `Authorization: Bearer <access_token>` (`core/auth/auth.interceptor.ts`). Les requêtes vers `data/*.json` ne le reçoivent jamais.
- **Sur une réponse 401** : un seul appel `POST /auth/refresh` est lancé, même si plusieurs requêtes échouent en même temps, puis les requêtes sont rejouées. Si le refresh échoue, l'admin est déconnecté et renvoyé vers `/login?expired=1`.
- **Déconnexion** : `POST /auth/logout` (révocation du refresh token), puis les jetons sont effacés localement.

---

## 5. Structure du projet

```
public/
  data/                 ← JSON de démo (même format que l'API)
  images/logo.png
  .htaccess             ← copié dans le build (Apache / Hostinger)
src/
  environments/environment.ts   ← LE switch useMock
  styles.scss                   ← couleurs (variables CSS) et classes communes
  app/
    app.routes.ts               ← routes (pages chargées à la demande)
    core/
      http/data-source.service.ts  ← JSON ou API, toute la logique est ici
      http/api.models.ts           ← ApiResponse, Paginated, ApiError
      auth/                        ← AuthService, intercepteur JWT, guards
      services/                    ← un service par domaine (users, listings, operations…)
      models.ts                    ← interfaces TypeScript (= contrat de l'API)
      status.ts                    ← libellés et couleurs de tous les statuts
    layout/                        ← shell, barre latérale, barre du haut
    shared/                        ← icônes, pastilles, avatar, pagination, toasts, pipes
    features/                      ← une page par dossier
      login · dashboard · users · trips · parcels · offers
      deliveries · disputes · moderation · settings
```

### Ajouter un écran

1. Ajouter le JSON dans `public/data/mon-ecran.json` (format `{ success, data }`).
2. Ajouter une méthode dans un service : `this.ds.get<MonType>('/admin/mon-ecran', 'mon-ecran')`.
3. Créer la page dans `features/`, puis la route dans `app.routes.ts` et le lien dans `layout/sidebar.component.ts`.

---

## 6. Build et mise en ligne (Hostinger)

```bash
npm run build
```

Le build est généré dans **`dist/tranzit-admin/browser/`**. Il contient `index.html`, les fichiers JS et CSS, `data/`, `images/` et `.htaccess`.

1. Créez un sous-domaine dans hPanel (ex. `admin-tranzit.digital-daily.fr`).
2. Envoyez **le contenu** de `dist/tranzit-admin/browser/` dans le dossier de ce sous-domaine.
3. Vérifiez que le `.htaccess` est bien présent : c'est lui qui permet d'ouvrir directement `/users/1001` ou de recharger la page sans erreur 404. Dans le gestionnaire de fichiers, activez l'affichage des fichiers cachés pour le voir.

> Pour l'admin en production avec `useMock: false`, le dossier `data/` n'est plus utilisé. Vous pouvez le supprimer du serveur, mais le laisser ne pose pas de problème.

---

## 7. Dépannage

| Problème                                    | Solution                                                                 |
| ------------------------------------------- | ------------------------------------------------------------------------ |
| `npm install` échoue (SSL / proxy d'entreprise) | `npm config set strict-ssl false` **uniquement** pour tester, ou configurer le proxy : `npm config set proxy http://…` |
| `Port 4200 is already in use`               | `npm start -- --port 4300`                                               |
| `The Angular CLI requires a minimum Node.js version` | Mettre Node à jour (20.19+ / 22.12+)                            |
| Page blanche après déploiement              | Ouvrir la console du navigateur ; vérifier que le contenu de `browser/` est envoyé, et pas le dossier lui-même |
| 404 en rechargeant une page en production   | Le `.htaccess` manque ou `mod_rewrite` est désactivé                      |
| Mode API : erreur « Serveur injoignable »   | Vérifier `apiUrl` et le CORS de l'API                                     |
| Mode API : retour immédiat sur la page de connexion | Le compte n'a pas un rôle admin, ou le refresh token a expiré      |

Note : l'optimisation des polices est désactivée (`"fonts": false` dans `angular.json`). Sinon, le build télécharge Google Fonts et échoue derrière certains proxys.
