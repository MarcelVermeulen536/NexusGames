// ============================================================================
//  seed.ts — REMPLIT la base avec des données de test réalistes pour NexusGames.
//  (seed = "semer" : on sème des données de départ.)
//
//  Lancé par la commande : npm run db:seed  (qui exécute "tsx prisma/seed.ts").
//
//  IMPORTANT : ce script est "idempotent" = on peut le relancer sans créer de
//  doublons. S'il détecte que la base contient déjà des utilisateurs, il
//  s'arrête. Ainsi, tes modifications faites dans l'appli ne sont pas effacées
//  à chaque "npm run start".
// ============================================================================

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

// On crée une instance du Prisma Client : c'est notre "porte d'entrée" vers la
// base. Toutes les lectures/écritures passent par cet objet "prisma".
const prisma = new PrismaClient();

async function main(): Promise<void> {
  // ---- Garde-fou d'idempotence : la base est-elle déjà remplie ? ----
  const nombreUtilisateurs = await prisma.utilisateur.count();
  if (nombreUtilisateurs > 0) {
    console.log('[seed] La base contient déjà des données -> rien à faire.');
    return;
  }

  console.log('[seed] Base vide : insertion des données de test...');

  // ==========================================================================
  //  1) LES ÉDITEURS (sociétés qui éditent les jeux)
  //  createMany insère plusieurs lignes d'un coup. On les retrouvera ensuite
  //  par leur "nom" (qui est @unique) au moment de créer les jeux.
  // ==========================================================================
  await prisma.editeur.createMany({
    data: [
      { nom: 'CD Projekt', pays: 'Pologne' },
      { nom: 'Rockstar Games', pays: 'États-Unis' },
      { nom: 'Nintendo', pays: 'Japon' },
      { nom: 'Valve', pays: 'États-Unis' },
      { nom: 'FromSoftware', pays: 'Japon' },
      { nom: 'Mojang', pays: 'Suède' },
    ],
  });

  // ==========================================================================
  //  2) LES GENRES
  // ==========================================================================
  await prisma.genre.createMany({
    data: [
      { nom: 'Action' },
      { nom: 'RPG' },
      { nom: 'Aventure' },
      { nom: 'FPS' },
      { nom: 'Stratégie' },
      { nom: 'Indé' },
      { nom: 'Survie' },
    ],
  });

  // ==========================================================================
  //  3) LES JEUX (avec, en une seule écriture "imbriquée" :
  //     - le lien vers l'éditeur (connect = "relie à un éditeur existant") ;
  //     - les genres via la table de jonction JeuGenre ;
  //     - les succès (1:N) ;
  //     - les promotions (1:N).
  //  C'est ce qu'on appelle un "nested write" (écriture imbriquée) : Prisma
  //  crée le jeu ET ses données liées en une seule opération.
  // ==========================================================================

  // Petite fonction utilitaire pour fabriquer la liste de genres au format
  // attendu par la table de jonction : chaque élément relie le jeu à un genre
  // existant (connecté par son "nom" unique).
  const lierGenres = (noms: string[]) => ({
    create: noms.map((nom) => ({ genre: { connect: { nom } } })),
  });

  // --- Jeu 1 : The Witcher 3 ---
  await prisma.jeu.create({
    data: {
      titre: 'The Witcher 3: Wild Hunt',
      description: 'Un RPG en monde ouvert où vous incarnez le sorceleur Geralt.',
      prix: 39.99,
      dateSortie: new Date('2015-05-19'),
      pegi: 'PEGI_18',
      configRequise: 'Windows 10, 8 Go RAM, GTX 770',
      editeur: { connect: { nom: 'CD Projekt' } },
      genres: lierGenres(['RPG', 'Aventure', 'Action']),
      succes: {
        create: [
          { nom: 'Tueur de monstres', description: 'Tuer 100 monstres.' },
          { nom: 'Fin de la traque', description: 'Terminer le scénario principal.' },
        ],
      },
      promotions: {
        create: [
          {
            pourcentage: 75,
            dateDebut: new Date('2026-05-20'),
            dateFin: new Date('2026-06-10'),
          },
        ],
      },
    },
  });

  // --- Jeu 2 : Cyberpunk 2077 ---
  await prisma.jeu.create({
    data: {
      titre: 'Cyberpunk 2077',
      description: 'RPG futuriste à Night City.',
      prix: 59.99,
      dateSortie: new Date('2020-12-10'),
      pegi: 'PEGI_18',
      configRequise: 'Windows 10, 12 Go RAM, GTX 1060',
      editeur: { connect: { nom: 'CD Projekt' } },
      genres: lierGenres(['RPG', 'Action', 'FPS']),
      succes: { create: [{ nom: 'Bienvenue à Night City', description: 'Finir le prologue.' }] },
      promotions: {
        create: [
          {
            pourcentage: 50,
            dateDebut: new Date('2026-05-25'),
            dateFin: new Date('2026-06-05'),
          },
        ],
      },
    },
  });

  // --- Jeu 3 : Grand Theft Auto V ---
  await prisma.jeu.create({
    data: {
      titre: 'Grand Theft Auto V',
      description: 'Action en monde ouvert à Los Santos.',
      prix: 29.99,
      dateSortie: new Date('2013-09-17'),
      pegi: 'PEGI_18',
      editeur: { connect: { nom: 'Rockstar Games' } },
      genres: lierGenres(['Action', 'Aventure']),
      succes: { create: [{ nom: 'Welcome to Los Santos', description: 'Terminer la première mission.' }] },
      promotions: {
        create: [
          {
            pourcentage: 60,
            dateDebut: new Date('2026-05-15'),
            dateFin: new Date('2026-06-15'),
          },
        ],
      },
    },
  });

  // --- Jeu 4 : Red Dead Redemption 2 ---
  await prisma.jeu.create({
    data: {
      titre: 'Red Dead Redemption 2',
      description: 'Western en monde ouvert.',
      prix: 59.99,
      dateSortie: new Date('2018-10-26'),
      pegi: 'PEGI_18',
      editeur: { connect: { nom: 'Rockstar Games' } },
      genres: lierGenres(['Action', 'Aventure']),
      succes: { create: [{ nom: 'Hors-la-loi', description: 'Atteindre le chapitre 2.' }] },
    },
  });

  // --- Jeu 5 : Zelda BOTW ---
  await prisma.jeu.create({
    data: {
      titre: 'The Legend of Zelda: Breath of the Wild',
      description: 'Aventure en monde ouvert à Hyrule.',
      prix: 69.99,
      dateSortie: new Date('2017-03-03'),
      pegi: 'PEGI_12',
      editeur: { connect: { nom: 'Nintendo' } },
      genres: lierGenres(['Aventure', 'Action']),
      succes: { create: [{ nom: 'Réveil', description: 'Sortir du Plateau du Prélude.' }] },
    },
  });

  // --- Jeu 6 : Counter-Strike 2 (gratuit) ---
  await prisma.jeu.create({
    data: {
      titre: 'Counter-Strike 2',
      description: 'FPS compétitif en équipe.',
      prix: 0.0,
      dateSortie: new Date('2023-09-27'),
      pegi: 'PEGI_18',
      editeur: { connect: { nom: 'Valve' } },
      genres: lierGenres(['FPS', 'Action']),
      succes: { create: [{ nom: 'Premier sang', description: 'Réaliser votre première élimination.' }] },
    },
  });

  // --- Jeu 7 : Elden Ring ---
  await prisma.jeu.create({
    data: {
      titre: 'Elden Ring',
      description: 'Action-RPG exigeant dans l’Entre-terre.',
      prix: 59.99,
      dateSortie: new Date('2022-02-25'),
      pegi: 'PEGI_16',
      editeur: { connect: { nom: 'FromSoftware' } },
      genres: lierGenres(['RPG', 'Action', 'Aventure']),
      succes: {
        create: [
          { nom: 'Seigneur des Éclats', description: 'Vaincre un boss majeur.' },
          { nom: 'Sans-éclat', description: 'Mourir 50 fois.' },
        ],
      },
      promotions: {
        create: [
          {
            pourcentage: 20,
            dateDebut: new Date('2026-05-01'),
            dateFin: new Date('2026-05-31'),
          },
        ],
      },
    },
  });

  // --- Jeu 8 : Dark Souls III ---
  await prisma.jeu.create({
    data: {
      titre: 'Dark Souls III',
      description: 'Action-RPG sombre et difficile.',
      prix: 39.99,
      dateSortie: new Date('2016-03-24'),
      pegi: 'PEGI_16',
      editeur: { connect: { nom: 'FromSoftware' } },
      genres: lierGenres(['RPG', 'Action']),
      succes: { create: [{ nom: 'Cendres', description: 'Allumer le premier feu.' }] },
    },
  });

  // --- Jeu 9 : Minecraft ---
  await prisma.jeu.create({
    data: {
      titre: 'Minecraft',
      description: 'Construction et survie dans un monde de blocs.',
      prix: 23.95,
      dateSortie: new Date('2011-11-18'),
      pegi: 'PEGI_7',
      editeur: { connect: { nom: 'Mojang' } },
      genres: lierGenres(['Survie', 'Aventure', 'Indé']),
      succes: { create: [{ nom: 'Du bois !', description: 'Récolter votre premier bloc de bois.' }] },
    },
  });

  // ==========================================================================
  //  4) LES UTILISATEURS (mots de passe HACHÉS avec bcrypt)
  //  bcrypt.hashSync(motDePasse, 10) : transforme le mot de passe en une suite
  //  illisible et irréversible. Le "10" est le "coût" (plus c'est haut, plus
  //  c'est lent à casser). Mot de passe de démo pour tous : "password123".
  // ==========================================================================
  const motDePasseHash = bcrypt.hashSync('password123', 10);
  await prisma.utilisateur.createMany({
    data: [
      { pseudo: 'alice', email: 'alice@nexus.com', motDePasseHash, pays: 'France', enLigne: true },
      { pseudo: 'bob', email: 'bob@nexus.com', motDePasseHash, pays: 'Belgique', enLigne: false },
      { pseudo: 'charlie', email: 'charlie@nexus.com', motDePasseHash, pays: 'Canada', enLigne: true },
    ],
  });

  // ==========================================================================
  //  5) ACHATS / AVIS / WISHLIST / SUCCÈS DÉBLOQUÉS
  //  Ces tables relient des utilisateurs et des jeux : il nous faut donc leurs
  //  "id". On les récupère depuis la base (ils ont été générés automatiquement).
  // ==========================================================================

  // Petits raccourcis pour retrouver un id par son champ unique.
  const idUtilisateur = async (pseudo: string): Promise<number> =>
    (await prisma.utilisateur.findUniqueOrThrow({ where: { pseudo } })).id;
  const idJeu = async (titre: string): Promise<number> =>
    (await prisma.jeu.findFirstOrThrow({ where: { titre } })).id;

  const alice = await idUtilisateur('alice');
  const bob = await idUtilisateur('bob');
  const charlie = await idUtilisateur('charlie');

  const witcher = await idJeu('The Witcher 3: Wild Hunt');
  const cyberpunk = await idJeu('Cyberpunk 2077');
  const gta = await idJeu('Grand Theft Auto V');
  const elden = await idJeu('Elden Ring');
  const minecraft = await idJeu('Minecraft');

  // --- Achats (= bibliothèque) ---
  await prisma.achat.createMany({
    data: [
      { utilisateurId: alice, jeuId: witcher, prixPaye: 39.99 },
      { utilisateurId: alice, jeuId: elden, prixPaye: 47.99 },
      { utilisateurId: bob, jeuId: gta, prixPaye: 11.99 },
      { utilisateurId: bob, jeuId: minecraft, prixPaye: 23.95 },
      { utilisateurId: charlie, jeuId: cyberpunk, prixPaye: 29.99 },
    ],
  });

  // --- Avis (note de 1 à 5) ---
  await prisma.avis.createMany({
    data: [
      { utilisateurId: alice, jeuId: witcher, note: 5, commentaire: 'Un chef-d’œuvre absolu.' },
      { utilisateurId: alice, jeuId: elden, note: 5, commentaire: 'Difficile mais génial.' },
      { utilisateurId: bob, jeuId: minecraft, note: 4, commentaire: 'Infini et créatif.' },
      { utilisateurId: charlie, jeuId: cyberpunk, note: 3, commentaire: 'Bien après les correctifs.' },
    ],
  });

  // --- Wishlist (liste de souhaits) ---
  await prisma.wishlist.createMany({
    data: [
      { utilisateurId: alice, jeuId: cyberpunk },
      { utilisateurId: bob, jeuId: elden },
      { utilisateurId: charlie, jeuId: witcher },
    ],
  });

  // --- Succès débloqués : Alice a débloqué un succès de The Witcher 3 ---
  const succesWitcher = await prisma.succes.findFirstOrThrow({
    where: { jeuId: witcher, nom: 'Tueur de monstres' },
  });
  await prisma.succesDebloque.create({
    data: { utilisateurId: alice, succesId: succesWitcher.id },
  });

  console.log('[seed] Données de test insérées avec succès. ✅');
}

// On lance main(), puis on ferme proprement la connexion à la base.
main()
  .then(async () => {
    await prisma.$disconnect();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error('[seed] Erreur :', error);
    await prisma.$disconnect();
    process.exit(1);
  });
