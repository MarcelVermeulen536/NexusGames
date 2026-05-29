// ============================================================================
//  nexus-global.d.ts — Déclare au compilateur TypeScript que l'objet global
//  "window" possède une propriété "nexus" (exposée par electron/preload.ts).
//  Sans ça, TypeScript dirait "window.nexus n'existe pas". Ce fichier ne
//  produit aucun code : il sert UNIQUEMENT à informer le compilateur.
// ============================================================================

import type { NexusApi } from './nexus-models';

declare global {
  interface Window {
    nexus: NexusApi;
  }
}

export {}; // marque ce fichier comme un "module" (nécessaire pour declare global)
