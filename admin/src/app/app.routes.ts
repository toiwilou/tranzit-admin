import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guards';
import { ShellComponent } from './layout/shell.component';

const t = (title: string) => `${title} · TranZit Admin`;

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: t('Connexion'),
    loadComponent: () => import('./features/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: t('Tableau de bord'),
        loadComponent: () => import('./features/dashboard/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'users',
        title: t('Membres'),
        loadComponent: () => import('./features/users/users.page').then((m) => m.UsersPage),
      },
      {
        path: 'users/:id',
        title: t('Fiche membre'),
        loadComponent: () => import('./features/users/user-detail.page').then((m) => m.UserDetailPage),
      },
      {
        path: 'trips',
        title: t('Trajets'),
        loadComponent: () => import('./features/trips/trips.page').then((m) => m.TripsPage),
      },
      {
        path: 'parcels',
        title: t('Colis'),
        loadComponent: () => import('./features/parcels/parcels.page').then((m) => m.ParcelsPage),
      },
      {
        path: 'offers',
        title: t('Offres'),
        loadComponent: () => import('./features/offers/offers.page').then((m) => m.OffersPage),
      },
      {
        path: 'deliveries',
        title: t('Livraisons'),
        loadComponent: () => import('./features/deliveries/deliveries.page').then((m) => m.DeliveriesPage),
      },
      {
        path: 'disputes',
        title: t('Litiges'),
        loadComponent: () => import('./features/disputes/disputes.page').then((m) => m.DisputesPage),
      },
      {
        path: 'disputes/:id',
        title: t('Litige'),
        loadComponent: () => import('./features/disputes/dispute-detail.page').then((m) => m.DisputeDetailPage),
      },
      {
        path: 'moderation',
        title: t('Modération'),
        loadComponent: () => import('./features/moderation/moderation.page').then((m) => m.ModerationPage),
      },
      {
        path: 'settings',
        title: t('Paramètres'),
        loadComponent: () => import('./features/settings/settings.page').then((m) => m.SettingsPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
