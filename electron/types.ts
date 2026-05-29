// ============================================================================
//  types.ts — Les "formats" (interfaces TypeScript) des données ENVOYÉES par
//  l'interface Angular vers le moteur (les formulaires de création/modif).
//  Une "interface" décrit la forme attendue d'un objet : quels champs, de quel
//  type. C'est un contrat : si on oublie un champ, TypeScript prévient AVANT
//  l'exécution.
// ============================================================================

// Données envoyées pour CRÉER ou MODIFIER un jeu (depuis le formulaire).
export interface JeuInput {
  titre: string;
  description?: string | null;
  prix: number;
  dateSortie: string; // date au format texte ISO (ex : "2022-02-25")
  pegi: string; // l'une des valeurs de l'enum Pegi (ex : "PEGI_16")
  configRequise?: string | null;
  editeurId: number; // l'éditeur choisi
  genreIds: number[]; // les genres cochés (relation N:M)
}

// Données pour créer un éditeur.
export interface EditeurInput {
  nom: string;
  pays?: string | null;
}

// Données pour créer un genre.
export interface GenreInput {
  nom: string;
}

// Données pour créer un avis.
export interface AvisInput {
  utilisateurId: number;
  jeuId: number;
  note: number; // 1 à 5
  commentaire?: string | null;
}

// Données pour enregistrer un achat (mettre un jeu dans la bibliothèque).
export interface AchatInput {
  utilisateurId: number;
  jeuId: number;
  prixPaye: number;
}
