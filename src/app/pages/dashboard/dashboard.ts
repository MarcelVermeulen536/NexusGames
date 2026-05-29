// ============================================================================
//  dashboard.ts — Page "Tableau de bord" : affiche des STATISTIQUES.
//  Démontre :
//   - inject(NexusService) : on récupère le service (injection de dépendance) ;
//   - signal()   : état réactif local (les stats, le chargement) ;
//   - computed() : valeur DÉRIVÉE, recalculée automatiquement (le genre n°1) ;
//   - effect()   : réagit à un changement de signal (BONUS du PDF).
// ============================================================================

import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { NexusService } from '../../services/nexus.service';
import type { DashboardStats } from '../../models/nexus-models';

@Component({
  selector: 'app-dashboard',
  imports: [DecimalPipe], // pour formater les nombres (| number)
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  // inject() : Angular nous fournit l'unique instance du service (singleton).
  private readonly nexus = inject(NexusService);

  // signal() : une "boîte" réactive. Quand sa valeur change, l'affichage se met
  // à jour tout seul. On lit la valeur avec stats(), on la change avec stats.set(...).
  readonly stats = signal<DashboardStats | null>(null);
  readonly chargement = signal(true);
  readonly erreur = signal<string | null>(null);

  // computed() : valeur CALCULÉE à partir d'autres signaux. Ici, le genre le
  // plus représenté. Recalculée automatiquement si "stats" change.
  readonly genrePrincipal = computed(() => {
    const s = this.stats();
    if (!s || s.repartitionParGenre.length === 0) return null;
    return s.repartitionParGenre[0]; // la liste est déjà triée par le moteur
  });

  constructor() {
    // effect() : exécute du code À CHAQUE changement des signaux qu'il lit.
    // Ici, un simple message dans la console quand les stats sont chargées.
    // (Exemple d'"effet de bord" — c'est le BONUS effect() du PDF.)
    effect(() => {
      const s = this.stats();
      if (s) {
        console.log(`[dashboard] Stats chargées : ${s.nbJeux} jeux, ${s.nbUtilisateurs} utilisateurs.`);
      }
    });
  }

  // ngOnInit() : méthode appelée automatiquement au démarrage du composant.
  // On y charge les données.
  async ngOnInit(): Promise<void> {
    try {
      this.stats.set(await this.nexus.statistiques());
    } catch (err) {
      this.erreur.set(err instanceof Error ? err.message : 'Erreur de chargement.');
    } finally {
      this.chargement.set(false);
    }
  }
}
