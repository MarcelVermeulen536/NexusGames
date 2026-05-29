// ============================================================================
//  preload.ts — LE "PASSE-PLAT" sécurisé entre le moteur (main) et l'interface
//  Angular (renderer).
//  Pour la sécurité, l'interface n'a PAS accès à Node ni à la base. On lui
//  expose donc UNIQUEMENT la liste de fonctions ci-dessous, regroupées par
//  thème (jeux, éditeurs, genres...). Chaque fonction envoie un message au
//  moteur via ipcRenderer.invoke et renvoie une Promise (une réponse "à venir").
//
//  Côté Angular, on écrira par exemple :  window.nexus.jeux.list()
// ============================================================================

import { contextBridge, ipcRenderer } from 'electron';
import type { JeuInput, EditeurInput, GenreInput, AvisInput, AchatInput } from './types';

// On expose l'objet "nexus" dans la fenêtre. C'est la SEULE porte ouverte.
contextBridge.exposeInMainWorld('nexus', {
  // ---- JEUX : CRUD complet + statistiques ----
  jeux: {
    list: () => ipcRenderer.invoke('jeux:list'),
    get: (id: number) => ipcRenderer.invoke('jeux:get', id),
    create: (data: JeuInput) => ipcRenderer.invoke('jeux:create', data),
    update: (id: number, data: JeuInput) => ipcRenderer.invoke('jeux:update', id, data),
    remove: (id: number) => ipcRenderer.invoke('jeux:delete', id),
  },

  // ---- ÉDITEURS ----
  editeurs: {
    list: () => ipcRenderer.invoke('editeurs:list'),
    create: (data: EditeurInput) => ipcRenderer.invoke('editeurs:create', data),
    remove: (id: number) => ipcRenderer.invoke('editeurs:delete', id),
  },

  // ---- GENRES ----
  genres: {
    list: () => ipcRenderer.invoke('genres:list'),
    create: (data: GenreInput) => ipcRenderer.invoke('genres:create', data),
  },

  // ---- UTILISATEURS ----
  utilisateurs: {
    list: () => ipcRenderer.invoke('utilisateurs:list'),
  },

  // ---- AVIS ----
  avis: {
    listByJeu: (jeuId: number) => ipcRenderer.invoke('avis:listByJeu', jeuId),
    create: (data: AvisInput) => ipcRenderer.invoke('avis:create', data),
  },

  // ---- WISHLIST (liste de souhaits) ----
  wishlist: {
    listByUser: (utilisateurId: number) => ipcRenderer.invoke('wishlist:listByUser', utilisateurId),
    add: (utilisateurId: number, jeuId: number) =>
      ipcRenderer.invoke('wishlist:add', utilisateurId, jeuId),
    remove: (utilisateurId: number, jeuId: number) =>
      ipcRenderer.invoke('wishlist:remove', utilisateurId, jeuId),
  },

  // ---- BIBLIOTHÈQUE / ACHATS ----
  bibliotheque: {
    listByUser: (utilisateurId: number) =>
      ipcRenderer.invoke('bibliotheque:listByUser', utilisateurId),
    acheter: (data: AchatInput) => ipcRenderer.invoke('achats:create', data),
  },

  // ---- TABLEAU DE BORD (statistiques) ----
  dashboard: {
    stats: () => ipcRenderer.invoke('dashboard:stats'),
  },
});
