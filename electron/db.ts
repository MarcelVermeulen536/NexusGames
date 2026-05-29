// ============================================================================
//  db.ts — LA CONNEXION UNIQUE à la base de données (un "singleton").
//  "Singleton" = on ne crée qu'UN seul objet PrismaClient pour toute l'appli,
//  et on le réutilise partout. Analogie : une seule porte d'entrée vers la
//  base, plutôt qu'en ouvrir une nouvelle à chaque demande (ce qui gaspillerait
//  des ressources).
// ============================================================================

import { app } from 'electron';
import * as path from 'node:path';
import { PrismaClient } from '@prisma/client';

// On calcule le chemin ABSOLU vers le fichier SQLite (prisma/dev.db).
// app.getAppPath() = le dossier racine de l'application. On y ajoute
// "prisma/dev.db". Utiliser un chemin absolu évite que Prisma cherche la base
// au mauvais endroit selon l'endroit d'où l'appli est lancée.
const cheminBase = path.join(app.getAppPath(), 'prisma', 'dev.db');

// L'unique instance partagée du Prisma Client.
export const prisma = new PrismaClient({
  datasources: {
    db: { url: `file:${cheminBase}` },
  },
});
