// ============================================================================
//  ipc-handlers.ts — TOUTES les opérations que l'interface peut demander.
//  Chaque "canal" (channel) a un nom du style "entite:action" (ex : "jeux:list").
//  L'interface appelle window.nexus.jeux.list() -> ipcRenderer.invoke('jeux:list')
//  -> arrive ICI -> on interroge Prisma -> on renvoie le résultat.
//
//  GESTION DES ERREURS : la fonction gérer() ci-dessous enveloppe chaque
//  opération dans un try/catch. Si Prisma échoue (ex : doublon, contrainte
//  violée), on journalise l'erreur côté moteur et on la renvoie proprement à
//  l'interface. => Tous les appels IPC/Prisma sont protégés (exigence du PDF).
// ============================================================================

import { ipcMain } from 'electron';
import { prisma } from './db';
import type { JeuInput, EditeurInput, GenreInput, AvisInput, AchatInput } from './types';

// ----------------------------------------------------------------------------
//  Petit utilitaire : enregistre un canal IPC en l'entourant d'un try/catch.
//  "channel" = le nom ; "operation" = la fonction qui fait le vrai travail.
// ----------------------------------------------------------------------------
function gérer(
  channel: string,
  operation: (...args: unknown[]) => Promise<unknown>,
): void {
  ipcMain.handle(channel, async (_event, ...args: unknown[]) => {
    try {
      return await operation(...args);
    } catch (erreur) {
      // On journalise l'erreur complète côté moteur (utile pour déboguer)...
      console.error(`[IPC ${channel}] Erreur :`, erreur);
      // ...et on renvoie un message clair à l'interface (qui le try/catch aussi).
      const message = erreur instanceof Error ? erreur.message : 'Erreur inconnue';
      throw new Error(`Opération "${channel}" échouée : ${message}`);
    }
  });
}

// ----------------------------------------------------------------------------
//  Aide : un jeu "à plat" et facile à afficher pour la liste (on calcule la
//  note moyenne, on aplatit les genres en tableau de noms, on repère une promo
//  active aujourd'hui).
// ----------------------------------------------------------------------------
function aujourdhui(): Date {
  return new Date();
}

// ============================================================================
//  registerIpcHandlers() : on appelle cette fonction une fois au démarrage
//  (depuis main.ts) pour brancher tous les canaux.
// ============================================================================
export function registerIpcHandlers(): void {
  // ==========================================================================
  //  JEUX — CRUD COMPLET (Créer, Lire, Modifier, Supprimer) + statistiques.
  //  C'est l'entité vitrine : elle démontre le CRUD complet exigé par le PDF.
  // ==========================================================================

  // -- LIRE : liste de tous les jeux, avec données liées + stats calculées. --
  gérer('jeux:list', async () => {
    const jeux = await prisma.jeu.findMany({
      orderBy: { dateSortie: 'desc' },
      include: {
        editeur: true, // JOIN vers l'éditeur (include)
        genres: { include: { genre: true } }, // JOIN vers les genres (via jonction)
        avis: { select: { note: true } }, // pour calculer la note moyenne
        promotions: true, // pour repérer une promo active
        _count: { select: { achats: true, avis: true } }, // comptages (agrégat)
      },
    });

    const maintenant = aujourdhui();
    // On transforme le résultat Prisma en objet simple et pratique à afficher.
    return jeux.map((jeu) => {
      const notes = jeu.avis.map((a) => a.note);
      const noteMoyenne =
        notes.length > 0 ? notes.reduce((s, n) => s + n, 0) / notes.length : null;
      const promo = jeu.promotions.find(
        (p) => p.dateDebut <= maintenant && p.dateFin >= maintenant,
      );
      return {
        id: jeu.id,
        titre: jeu.titre,
        description: jeu.description,
        prix: jeu.prix,
        dateSortie: jeu.dateSortie,
        pegi: jeu.pegi,
        configRequise: jeu.configRequise,
        editeurId: jeu.editeurId,
        editeurNom: jeu.editeur.nom,
        genres: jeu.genres.map((g) => g.genre.nom),
        genreIds: jeu.genres.map((g) => g.genreId),
        nbAchats: jeu._count.achats,
        nbAvis: jeu._count.avis,
        noteMoyenne,
        promoPourcentage: promo ? promo.pourcentage : null,
        prixPromo: promo ? Math.round(jeu.prix * (1 - promo.pourcentage / 100) * 100) / 100 : null,
      };
    });
  });

  // -- LIRE : un jeu précis avec tout son détail (pour la page fiche). --
  gérer('jeux:get', async (id) => {
    return prisma.jeu.findUniqueOrThrow({
      where: { id: id as number },
      include: {
        editeur: true,
        genres: { include: { genre: true } },
        avis: { include: { utilisateur: { select: { pseudo: true } } } },
        succes: true,
        promotions: true,
      },
    });
  });

  // -- CRÉER : un nouveau jeu (+ ses genres) dans une TRANSACTION explicite. --
  //
  //  TRANSACTION (prisma.$transaction) : garantit que PLUSIEURS opérations
  //  réussissent TOUTES ENSEMBLE, ou AUCUNE. Sans transaction, si la 2e
  //  opération échoue (ex : un identifiant de genre invalide), la 1re (le jeu)
  //  serait DÉJÀ enregistrée : la base se retrouverait dans un état incohérent
  //  (un jeu sans ses genres). La transaction annule alors tout (rollback).
  //  Ici, deux opérations enchaînées : (1) créer le jeu, (2) créer ses liens de
  //  genre dans la table de jonction. "tx" est le client de la transaction :
  //  toutes les écritures faites avec "tx" forment un seul bloc tout-ou-rien.
  gérer('jeux:create', async (data) => {
    const input = data as JeuInput;
    return prisma.$transaction(async (tx) => {
      // Opération 1 : créer le jeu (sans les genres pour l'instant).
      const jeu = await tx.jeu.create({
        data: {
          titre: input.titre,
          description: input.description ?? null,
          prix: input.prix,
          dateSortie: new Date(input.dateSortie),
          pegi: input.pegi as never, // valeur de l'enum Pegi (ex : "PEGI_16")
          configRequise: input.configRequise ?? null,
          editeur: { connect: { id: input.editeurId } },
        },
      });
      // Opération 2 : créer les liens vers les genres (relation N:M).
      if (input.genreIds.length > 0) {
        await tx.jeuGenre.createMany({
          data: input.genreIds.map((genreId) => ({ jeuId: jeu.id, genreId })),
        });
      }
      // Si l'une des deux opérations échoue, AUCUNE n'est conservée (rollback).
      return jeu;
    });
  });

  // -- MODIFIER : un jeu existant. Pour les genres (N:M), on efface les liens
  //    existants puis on recrée la nouvelle sélection (le tout dans une
  //    "transaction" = un bloc tout-ou-rien : soit tout réussit, soit rien). --
  gérer('jeux:update', async (id, data) => {
    const jeuId = id as number;
    const input = data as JeuInput;
    return prisma.$transaction(async (tx) => {
      await tx.jeuGenre.deleteMany({ where: { jeuId } });
      return tx.jeu.update({
        where: { id: jeuId },
        data: {
          titre: input.titre,
          description: input.description ?? null,
          prix: input.prix,
          dateSortie: new Date(input.dateSortie),
          pegi: input.pegi as never,
          configRequise: input.configRequise ?? null,
          editeur: { connect: { id: input.editeurId } },
          genres: {
            create: input.genreIds.map((genreId) => ({ genre: { connect: { id: genreId } } })),
          },
        },
      });
    });
  });

  // -- SUPPRIMER : un jeu (ses avis, succès, promos, liens... partent en
  //    cascade grâce au onDelete: Cascade défini dans le schéma). --
  gérer('jeux:delete', async (id) => {
    return prisma.jeu.delete({ where: { id: id as number } });
  });

  // ==========================================================================
  //  ÉDITEURS — lister / créer / supprimer.
  // ==========================================================================
  gérer('editeurs:list', async () => {
    return prisma.editeur.findMany({
      orderBy: { nom: 'asc' },
      include: { _count: { select: { jeux: true } } }, // nb de jeux par éditeur
    });
  });
  gérer('editeurs:create', async (data) => {
    const input = data as EditeurInput;
    return prisma.editeur.create({ data: { nom: input.nom, pays: input.pays ?? null } });
  });
  gérer('editeurs:delete', async (id) => {
    // Rappel : onDelete Restrict -> échouera si l'éditeur a encore des jeux.
    return prisma.editeur.delete({ where: { id: id as number } });
  });

  // ==========================================================================
  //  GENRES — lister / créer.
  // ==========================================================================
  gérer('genres:list', async () => {
    return prisma.genre.findMany({ orderBy: { nom: 'asc' } });
  });
  gérer('genres:create', async (data) => {
    const input = data as GenreInput;
    return prisma.genre.create({ data: { nom: input.nom } });
  });

  // ==========================================================================
  //  UTILISATEURS — lister (SANS jamais renvoyer le hash du mot de passe).
  // ==========================================================================
  gérer('utilisateurs:list', async () => {
    return prisma.utilisateur.findMany({
      orderBy: { pseudo: 'asc' },
      // "select" : on choisit explicitement les champs renvoyés. On EXCLUT
      // motDePasseHash : un mot de passe (même haché) ne doit pas circuler.
      select: {
        id: true,
        pseudo: true,
        email: true,
        pays: true,
        enLigne: true,
        dateInscription: true,
        _count: { select: { achats: true, avis: true } },
      },
    });
  });

  // ==========================================================================
  //  AVIS — lister par jeu / créer.
  // ==========================================================================
  gérer('avis:listByJeu', async (jeuId) => {
    return prisma.avis.findMany({
      where: { jeuId: jeuId as number },
      orderBy: { date: 'desc' },
      include: { utilisateur: { select: { pseudo: true } } },
    });
  });
  gérer('avis:create', async (data) => {
    const input = data as AvisInput;
    return prisma.avis.create({
      data: {
        utilisateurId: input.utilisateurId,
        jeuId: input.jeuId,
        note: input.note,
        commentaire: input.commentaire ?? null,
      },
    });
  });

  // ==========================================================================
  //  WISHLIST — lister par utilisateur / ajouter / retirer.
  // ==========================================================================
  gérer('wishlist:listByUser', async (utilisateurId) => {
    return prisma.wishlist.findMany({
      where: { utilisateurId: utilisateurId as number },
      include: { jeu: { include: { editeur: true } } },
      orderBy: { dateAjout: 'desc' },
    });
  });
  gérer('wishlist:add', async (utilisateurId, jeuId) => {
    return prisma.wishlist.create({
      data: { utilisateurId: utilisateurId as number, jeuId: jeuId as number },
    });
  });
  gérer('wishlist:remove', async (utilisateurId, jeuId) => {
    return prisma.wishlist.delete({
      where: {
        // clé primaire composée -> on la cible avec utilisateurId_jeuId
        utilisateurId_jeuId: { utilisateurId: utilisateurId as number, jeuId: jeuId as number },
      },
    });
  });

  // ==========================================================================
  //  BIBLIOTHÈQUE / ACHATS — lister la bibliothèque d'un joueur / acheter.
  // ==========================================================================
  gérer('bibliotheque:listByUser', async (utilisateurId) => {
    return prisma.achat.findMany({
      where: { utilisateurId: utilisateurId as number },
      include: { jeu: { include: { editeur: true } } },
      orderBy: { dateAchat: 'desc' },
    });
  });
  gérer('achats:create', async (data) => {
    const input = data as AchatInput;
    return prisma.achat.create({
      data: {
        utilisateurId: input.utilisateurId,
        jeuId: input.jeuId,
        prixPaye: input.prixPaye,
      },
    });
  });

  // ==========================================================================
  //  TABLEAU DE BORD — statistiques globales (agrégats VISIBLES dans l'UI,
  //  exigés par le PDF : count, aggregate, groupBy).
  // ==========================================================================
  gérer('dashboard:stats', async () => {
    // count() : comptages simples.
    const nbJeux = await prisma.jeu.count();
    const nbUtilisateurs = await prisma.utilisateur.count();
    const nbEditeurs = await prisma.editeur.count();
    const nbAchats = await prisma.achat.count();

    // aggregate() : moyenne et somme.
    const aggJeux = await prisma.jeu.aggregate({ _avg: { prix: true }, _sum: { prix: true } });
    const aggAvis = await prisma.avis.aggregate({ _avg: { note: true } });

    // groupBy() : nombre de jeux PAR genre (via la table de jonction JeuGenre).
    const parGenreBrut = await prisma.jeuGenre.groupBy({
      by: ['genreId'],
      _count: { jeuId: true },
    });
    // On remplace l'id du genre par son nom pour l'affichage.
    const genres = await prisma.genre.findMany();
    const repartitionParGenre = parGenreBrut
      .map((ligne) => ({
        genre: genres.find((g) => g.id === ligne.genreId)?.nom ?? '?',
        nbJeux: ligne._count.jeuId,
      }))
      .sort((a, b) => b.nbJeux - a.nbJeux);

    return {
      nbJeux,
      nbUtilisateurs,
      nbEditeurs,
      nbAchats,
      prixMoyen: aggJeux._avg.prix,
      valeurCatalogue: aggJeux._sum.prix,
      noteMoyenneGlobale: aggAvis._avg.note,
      repartitionParGenre,
    };
  });
}
