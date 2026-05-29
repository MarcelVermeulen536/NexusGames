// ============================================================================
//  nexus.service.ts — LE SERVICE qui centralise tous les accès aux données.
//  "Service" = une classe réutilisable contenant la logique (ici : parler au
//  moteur via window.nexus). Les composants (les écrans) NE parlent PAS
//  directement à window.nexus : ils passent par ce service. Cela répond à
//  l'exigence du PDF : "la logique métier est dans les services".
//
//  @Injectable({ providedIn: 'root' }) = ce service est un SINGLETON : Angular
//  n'en crée qu'UNE seule instance, partagée par toute l'application (exigence
//  "Singleton" du PDF). On l'obtient dans un composant avec inject(NexusService).
// ============================================================================

import { Injectable } from '@angular/core';
import type {
  Avis,
  AvisInput,
  DashboardStats,
  EditeurInput,
  EditeurListItem,
  Genre,
  JeuDetail,
  JeuInput,
  JeuListItem,
  NexusApi,
  UtilisateurListItem,
} from '../models/nexus-models';

@Injectable({ providedIn: 'root' })
export class NexusService {
  // Petit accès protégé à l'API du moteur. Si l'appli est ouverte hors
  // d'Electron (ex : "ng serve" seul dans un navigateur), window.nexus
  // n'existe pas : on lève une erreur claire au lieu d'un plantage obscur.
  private get api(): NexusApi {
    if (typeof window === 'undefined' || !window.nexus) {
      throw new Error(
        "L'API Electron (window.nexus) est indisponible. Lancez l'application avec « npm run start ».",
      );
    }
    return window.nexus;
  }

  // ---- JEUX ----
  listerJeux(): Promise<JeuListItem[]> {
    return this.api.jeux.list();
  }
  obtenirJeu(id: number): Promise<JeuDetail> {
    return this.api.jeux.get(id);
  }
  creerJeu(data: JeuInput): Promise<JeuDetail> {
    return this.api.jeux.create(data);
  }
  modifierJeu(id: number, data: JeuInput): Promise<JeuDetail> {
    return this.api.jeux.update(id, data);
  }
  supprimerJeu(id: number): Promise<JeuDetail> {
    return this.api.jeux.remove(id);
  }

  // ---- ÉDITEURS ----
  listerEditeurs(): Promise<EditeurListItem[]> {
    return this.api.editeurs.list();
  }
  creerEditeur(data: EditeurInput): Promise<EditeurListItem> {
    return this.api.editeurs.create(data);
  }
  supprimerEditeur(id: number): Promise<EditeurListItem> {
    return this.api.editeurs.remove(id);
  }

  // ---- GENRES ----
  listerGenres(): Promise<Genre[]> {
    return this.api.genres.list();
  }

  // ---- UTILISATEURS ----
  listerUtilisateurs(): Promise<UtilisateurListItem[]> {
    return this.api.utilisateurs.list();
  }

  // ---- AVIS ----
  listerAvisParJeu(jeuId: number): Promise<Avis[]> {
    return this.api.avis.listByJeu(jeuId);
  }
  creerAvis(data: AvisInput): Promise<Avis> {
    return this.api.avis.create(data);
  }

  // ---- TABLEAU DE BORD ----
  statistiques(): Promise<DashboardStats> {
    return this.api.dashboard.stats();
  }
}
