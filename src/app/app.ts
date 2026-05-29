// ============================================================================
//  app.ts — Le composant RACINE (la "coquille" de l'application).
//  Il affiche la barre de navigation (toujours visible) et un <router-outlet>
//  où Angular insère la page correspondant à l'adresse en cours.
// ============================================================================

import { Component } from '@angular/core';
// RouterOutlet = l'emplacement où s'affiche la page courante.
// RouterLink = pour fabriquer des liens de navigation (routerLink="...").
// RouterLinkActive = ajoute une classe CSS au lien de la page active.
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
