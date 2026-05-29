// ============================================================================
//  app.routes.ts — LE PLAN DE NAVIGATION (le "routage").
//  Chaque "route" associe une ADRESSE (path) à un COMPOSANT (la page à afficher).
//  Exigence du PDF : au moins 2 routes + <router-outlet> (présent dans app.html).
// ============================================================================

import { Routes } from '@angular/router';
import { Dashboard } from './pages/dashboard/dashboard';
import { JeuxList } from './pages/jeux-list/jeux-list';
import { JeuDetail } from './pages/jeu-detail/jeu-detail';
import { Editeurs } from './pages/editeurs/editeurs';

export const routes: Routes = [
  // Adresse vide -> on redirige vers le tableau de bord (page d'accueil).
  { path: '', redirectTo: 'tableau-de-bord', pathMatch: 'full' },

  { path: 'tableau-de-bord', component: Dashboard },
  { path: 'jeux', component: JeuxList },
  // ":id" est un paramètre : /jeux/5 affichera la fiche du jeu n°5.
  { path: 'jeux/:id', component: JeuDetail },
  { path: 'editeurs', component: Editeurs },

  // Toute adresse inconnue -> retour au tableau de bord.
  { path: '**', redirectTo: 'tableau-de-bord' },
];
