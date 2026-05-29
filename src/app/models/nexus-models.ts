// ============================================================================
//  nexus-models.ts — Les INTERFACES TypeScript de l'interface Angular.
//  Une "interface" = un contrat décrivant la forme d'un objet (ses champs et
//  leurs types). Cela répond à l'exigence du PDF : "Typer les données avec des
//  interfaces". TypeScript vérifie alors qu'on n'utilise pas un champ qui
//  n'existe pas, ou un mauvais type.
//
//  NOTE : les dates renvoyées par le moteur arrivent en objets Date (Electron
//  les transmet tels quels).
// ============================================================================

// --- Un jeu tel qu'affiché dans la LISTE (données déjà préparées par le moteur). ---
export interface JeuListItem {
  id: number;
  titre: string;
  description: string | null;
  prix: number;
  dateSortie: Date;
  pegi: string;
  configRequise: string | null;
  editeurId: number;
  editeurNom: string;
  genres: string[]; // noms des genres, ex : ["RPG", "Action"]
  genreIds: number[]; // identifiants des genres (utile pour pré-cocher un formulaire)
  nbAchats: number; // agrégat : combien de fois acheté
  nbAvis: number; // agrégat : nombre d'avis
  noteMoyenne: number | null; // agrégat : moyenne des notes (null si aucun avis)
  promoPourcentage: number | null; // % de promo en cours, ou null
  prixPromo: number | null; // prix après promo, ou null
}

// --- Un éditeur dans la liste. ---
export interface EditeurListItem {
  id: number;
  nom: string;
  pays: string | null;
  _count: { jeux: number };
}

// --- Un genre. ---
export interface Genre {
  id: number;
  nom: string;
}

// --- Un utilisateur (le moteur ne renvoie JAMAIS le mot de passe). ---
export interface UtilisateurListItem {
  id: number;
  pseudo: string;
  email: string;
  pays: string | null;
  enLigne: boolean;
  dateInscription: Date;
  _count: { achats: number; avis: number };
}

// --- Un avis (avec le pseudo de son auteur). ---
export interface Avis {
  id: number;
  note: number;
  commentaire: string | null;
  date: Date;
  utilisateurId: number;
  jeuId: number;
  utilisateur: { pseudo: string };
}

// --- Le détail complet d'un jeu (page fiche). ---
export interface JeuDetail {
  id: number;
  titre: string;
  description: string | null;
  prix: number;
  dateSortie: Date;
  pegi: string;
  configRequise: string | null;
  editeurId: number;
  editeur: { id: number; nom: string; pays: string | null };
  genres: { genreId: number; genre: Genre }[];
  avis: Avis[];
  succes: { id: number; nom: string; description: string | null }[];
  promotions: { id: number; pourcentage: number; dateDebut: Date; dateFin: Date }[];
}

// --- Statistiques du tableau de bord. ---
export interface DashboardStats {
  nbJeux: number;
  nbUtilisateurs: number;
  nbEditeurs: number;
  nbAchats: number;
  prixMoyen: number | null;
  valeurCatalogue: number | null;
  noteMoyenneGlobale: number | null;
  repartitionParGenre: { genre: string; nbJeux: number }[];
}

// ============================================================================
//  DONNÉES ENVOYÉES vers le moteur (formulaires de création / modification).
// ============================================================================
export interface JeuInput {
  titre: string;
  description?: string | null;
  prix: number;
  dateSortie: string; // texte ISO "AAAA-MM-JJ" venant du champ <input type="date">
  pegi: string;
  configRequise?: string | null;
  editeurId: number;
  genreIds: number[];
}

export interface EditeurInput {
  nom: string;
  pays?: string | null;
}

export interface AvisInput {
  utilisateurId: number;
  jeuId: number;
  note: number;
  commentaire?: string | null;
}

// ============================================================================
//  NexusApi — le contrat de TOUT ce que window.nexus expose (défini dans
//  electron/preload.ts). Permet à TypeScript de vérifier nos appels.
// ============================================================================
export interface NexusApi {
  jeux: {
    list(): Promise<JeuListItem[]>;
    get(id: number): Promise<JeuDetail>;
    create(data: JeuInput): Promise<JeuDetail>;
    update(id: number, data: JeuInput): Promise<JeuDetail>;
    remove(id: number): Promise<JeuDetail>;
  };
  editeurs: {
    list(): Promise<EditeurListItem[]>;
    create(data: EditeurInput): Promise<EditeurListItem>;
    remove(id: number): Promise<EditeurListItem>;
  };
  genres: {
    list(): Promise<Genre[]>;
    create(data: { nom: string }): Promise<Genre>;
  };
  utilisateurs: {
    list(): Promise<UtilisateurListItem[]>;
  };
  avis: {
    listByJeu(jeuId: number): Promise<Avis[]>;
    create(data: AvisInput): Promise<Avis>;
  };
  wishlist: {
    listByUser(utilisateurId: number): Promise<unknown[]>;
    add(utilisateurId: number, jeuId: number): Promise<unknown>;
    remove(utilisateurId: number, jeuId: number): Promise<unknown>;
  };
  bibliotheque: {
    listByUser(utilisateurId: number): Promise<unknown[]>;
    acheter(data: { utilisateurId: number; jeuId: number; prixPaye: number }): Promise<unknown>;
  };
  dashboard: {
    stats(): Promise<DashboardStats>;
  };
}
