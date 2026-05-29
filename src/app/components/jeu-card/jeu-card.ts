// ============================================================================
//  jeu-card.ts — Composant ENFANT : affiche UN jeu sous forme de carte.
//  Il démontre deux notions clés du PDF :
//   - input()  : recevoir une donnée DU PARENT (ici, le jeu à afficher) ;
//   - output() : émettre un événement VERS LE PARENT (clic sur un bouton).
//  Ce composant ne connaît rien à la base : il se contente d'AFFICHER ce qu'on
//  lui donne et de PRÉVENIR le parent quand l'utilisateur clique. (responsabilité
//  unique = "afficher une carte".)
// ============================================================================

import { Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import type { JeuListItem } from '../../models/nexus-models';

@Component({
  selector: 'app-jeu-card',
  imports: [DatePipe], // DatePipe = pour afficher joliment les dates (| date)
  templateUrl: './jeu-card.html',
  styleUrl: './jeu-card.css',
})
export class JeuCard {
  // input.required<...>() : donnée OBLIGATOIRE fournie par le parent.
  // Le parent écrira : <app-jeu-card [jeu]="monJeu" />
  readonly jeu = input.required<JeuListItem>();

  // output<...>() : "signaux de sortie". Quand on appelle .emit(x), le parent
  // qui écoute (ex : (voirDetail)="...") reçoit la valeur x.
  readonly voirDetail = output<number>();
  readonly modifier = output<JeuListItem>();
  readonly supprimer = output<number>();

  // Transforme "PEGI_18" en "18" pour l'affichage du badge d'âge.
  ageAffiche(): string {
    return this.jeu().pegi.replace('PEGI_', '');
  }
}
