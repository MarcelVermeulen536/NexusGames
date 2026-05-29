# 🎓 Dossier de préparation à l'oral — NexusGames

> **À lire et à comprendre avant la défense.** L'oral compte pour **70 %** de la
> note : le jury va surtout vérifier que tu **comprends** ce que tu as fait et
> que tu peux **expliquer tes choix** (et faire le lien avec le SQL).
>
> Ce document est écrit simplement. Chaque terme technique est expliqué avec une
> analogie. Lis-le en ayant le code ouvert à côté.

---

## Table des matières
1. [Le projet en 30 secondes](#1-le-projet-en-30-secondes)
2. [Les 4 technologies et POURQUOI](#2-les-4-technologies-et-pourquoi)
3. [L'architecture : main / preload / renderer](#3-larchitecture--main--preload--renderer)
4. [LE FLUX COMPLET (le plus important)](#4-le-flux-complet-le-plus-important)
5. [Le schéma de la base : tables, clés, relations](#5-le-schéma-de-la-base--tables-clés-relations)
6. [Prisma ↔ SQL : la traduction](#6-prisma--sql--la-traduction)
7. [Les notions Angular (où et pourquoi)](#7-les-notions-angular-où-et-pourquoi)
8. [Le hachage des mots de passe](#8-le-hachage-des-mots-de-passe)
9. [Questions probables du jury + réponses modèles](#9-questions-probables-du-jury--réponses-modèles)
10. [Glossaire](#10-glossaire)

---

## 1. Le projet en 30 secondes

> « NexusGames est une **application de bureau** de vente de jeux vidéo, dans
> l'esprit de Steam. Elle est faite avec **Electron** (pour en faire un logiciel
> de bureau), **Angular** (pour l'interface), **Prisma** (pour parler à la base
> de données sans écrire de SQL à la main) et **SQLite** (la base, un simple
> fichier local). On peut consulter un catalogue de jeux, les créer / modifier /
> supprimer, voir des statistiques, gérer les éditeurs et laisser des avis. »

---

## 2. Les 4 technologies et POURQUOI

| Techno | C'est quoi (analogie) | Pourquoi ici |
|---|---|---|
| **Electron** | Un navigateur web emballé en logiciel de bureau. Steam, Discord, VS Code sont faits ainsi. | Imposé par le sujet ; permet de faire une appli de bureau avec des technos web. |
| **Angular** | La boîte à outils qui dessine l'interface (boutons, listes, formulaires). | Imposé ; framework moderne à base de composants. |
| **Prisma** | Un **traducteur** entre mon code et la base. J'écris `prisma.jeu.findMany()`, il génère le `SELECT` SQL. On appelle ça un **ORM** (Object-Relational Mapping). | Imposé ; évite d'écrire le SQL à la main et sécurise les requêtes. |
| **SQLite** | Une base de données entière contenue dans **un seul fichier** (`dev.db`). Pas de serveur à installer. | Imposé ; parfait pour une appli locale sans cloud. |

**Phrase pour l'oral :** « Prisma est un ORM : il fait le pont entre le monde
"objets" de mon code et le monde "tables" de la base. Je manipule des objets
JavaScript, et lui génère et exécute le SQL correspondant. »

---

## 3. L'architecture : main / preload / renderer

Electron sépare le code en **3 zones**. Analogie du **restaurant** :

| Zone | Rôle | Analogie | Fichier(s) |
|---|---|---|---|
| **Main** | Le processus principal. A accès à Node.js et à la **base de données**. | La **cuisine** (invisible au client). | `electron/main.ts`, `electron/ipc-handlers.ts`, `electron/db.ts` |
| **Preload** | Un pont **sécurisé** qui expose une liste limitée de fonctions à l'interface. | Le **passe-plat** entre cuisine et salle. | `electron/preload.ts` |
| **Renderer** | L'interface visible = l'application **Angular**. N'a **PAS** accès direct à la base. | La **salle** vue par le client. | tout `src/` |

**Pourquoi cette séparation ?** Pour la **sécurité**. Si l'interface (qui affiche
du contenu) avait un accès direct au système de fichiers et à la base, une faille
serait dangereuse. On isole donc : l'interface doit **demander** au main, via le
preload. C'est `contextIsolation: true` + `nodeIntegration: false` dans
`main.ts`.

**Phrase pour l'oral :** « Le renderer ne touche jamais la base directement. Il
passe par `window.nexus` (exposé par le preload via `contextBridge`), qui envoie
un message au main. C'est l'architecture de sécurité recommandée par Electron. »

---

## 4. LE FLUX COMPLET (le plus important)

> Le sujet demande explicitement de savoir décrire « ce qui se passe quand on
> clique sur un bouton, de A à Z ». Voici **2 exemples concrets**. Apprends-les.

### Exemple A — Supprimer un jeu (le plus parlant)

1. **Clic** sur le bouton « Supprimer » d'une carte de jeu.
2. Le composant enfant **`JeuCard`** émet un événement : `supprimer.emit(jeu().id)`
   → c'est un **`output()`** (l'enfant prévient le parent).
3. Le composant parent **`JeuxList`** écoute `(supprimer)="supprimer($event)"`.
   Sa méthode demande une **confirmation**, puis appelle le **service**.
4. Le **service** `NexusService.supprimerJeu(id)` appelle `window.nexus.jeux.remove(id)`.
5. `window.nexus` vient du **preload** : `ipcRenderer.invoke('jeux:delete', id)`
   envoie le message au main et attend la réponse (**IPC**).
6. Dans le **main**, `ipcMain.handle('jeux:delete', ...)` reçoit le message et
   exécute `prisma.jeu.delete({ where: { id } })` (le tout dans un **try/catch**).
7. **Prisma** traduit ça en `DELETE FROM Jeu WHERE id = ?` et l'exécute sur **SQLite**.
8. Grâce au **`onDelete: Cascade`** du schéma, SQLite supprime aussi automatiquement
   les avis, succès, promotions et liens de genre de ce jeu (effet domino).
9. La réponse remonte le chemin inverse jusqu'au service.
10. `JeuxList` appelle `charger()` qui relit la liste ; le **signal** `jeux` est
    mis à jour, et Angular **rafraîchit l'écran automatiquement**.

### Exemple B — Ajouter un avis

1. Sur la fiche d'un jeu, on choisit un utilisateur + une note, on tape un
   commentaire, on clique « Publier ».
2. Le **formulaire réactif** `formAvis` est validé (`Validators`).
3. `JeuDetail.ajouterAvis()` appelle `nexus.creerAvis({...})`.
4. → preload `window.nexus.avis.create(data)` → `ipcRenderer.invoke('avis:create', data)`.
5. → main `ipcMain.handle('avis:create')` → `prisma.avis.create({ data })`
   → `INSERT INTO Avis (...) VALUES (...)`.
6. Retour ; on recharge les avis ; la **note moyenne** (un **`computed`**) se
   recalcule toute seule et s'affiche.

---

## 5. Le schéma de la base : tables, clés, relations

**11 tables.** Fichier : `prisma/schema.prisma`. Schéma visuel :
`docs/schema-nexusgames.drawio`.

### Les tables
| Table | Rôle |
|---|---|
| **Editeur** | sociétés qui éditent les jeux |
| **Jeu** | le catalogue |
| **Genre** | Action, RPG, etc. |
| **JeuGenre** | *table de jonction* Jeu ↔ Genre (N:M) |
| **Utilisateur** | comptes joueurs |
| **Achat** | bibliothèque + historique d'achat |
| **Avis** | notes et commentaires |
| **Wishlist** | *table de jonction* Utilisateur ↔ Jeu (N:M) |
| **Succes** | succès définis par jeu |
| **SuccesDebloque** | *table de jonction* Utilisateur ↔ Succes (N:M) |
| **Promotion** | soldes sur un jeu |

### Les 3 notions de clés (À MAÎTRISER)
- **Clé primaire (`@id`)** : le **numéro unique** de chaque ligne (sa carte
  d'identité). Ex : `id Int @id @default(autoincrement())`.
- **Clé étrangère** : une colonne qui **pointe vers l'`id` d'une autre table**.
  Ex : `editeurId` dans `Jeu` pointe vers `Editeur.id`. Analogie : le numéro de
  client noté sur une commande.
- **Clé primaire composée (`@@id([a, b])`)** : dans une table de jonction, la
  clé primaire est **la paire** des deux clés étrangères. Ex :
  `@@id([jeuId, genreId])` : un jeu ne peut pas avoir deux fois le même genre.

### Les relations
- **1:N (un-à-plusieurs)** : *un* éditeur a *plusieurs* jeux, mais *un* jeu a *un
  seul* éditeur. **Règle d'or : la clé étrangère se met du côté « plusieurs »**
  (donc `editeurId` est dans `Jeu`).
- **N:M (plusieurs-à-plusieurs)** : *un* jeu a *plusieurs* genres ET *un* genre
  concerne *plusieurs* jeux. **Impossible avec une seule colonne** → on crée une
  **table de jonction** (`JeuGenre`) qui stocke les paires.

### Le `onDelete` (un choix métier)
Que faire des « enfants » quand on supprime le « parent » ?
- **`Restrict`** (sur `Jeu.editeur`) : **interdit** de supprimer un éditeur qui a
  encore des jeux. *Pourquoi ?* Pour ne pas effacer tout un catalogue par erreur.
- **`Cascade`** (partout ailleurs) : supprime **automatiquement** les enfants.
  *Pourquoi ?* Si on supprime un jeu, ses avis/succès/promos n'ont plus de sens :
  on évite des données « orphelines » (qui pointeraient dans le vide).

---

## 6. Prisma ↔ SQL : la traduction

> Le sujet le dit noir sur blanc : « on vous demandera de faire le lien avec le
> SQL équivalent ». Mémorise ce tableau.

### Dans le schéma
| Prisma | SQL généré |
|---|---|
| `id Int @id @default(autoincrement())` | `id INTEGER PRIMARY KEY AUTOINCREMENT` |
| `nom String @unique` | `nom TEXT NOT NULL UNIQUE` |
| `pays String?` | `pays TEXT` (nullable, donc sans `NOT NULL`) |
| `editeurId Int` + `@relation(...)` | `FOREIGN KEY (editeurId) REFERENCES Editeur(id)` |
| `onDelete: Cascade` | `ON DELETE CASCADE` |
| `onDelete: Restrict` | `ON DELETE RESTRICT` |
| `@@id([jeuId, genreId])` | `PRIMARY KEY (jeuId, genreId)` |
| `enum Pegi {...}` (sous SQLite) | colonne `TEXT` à valeurs contrôlées |

### Dans le code (Prisma Client)
| Code Prisma | SQL équivalent |
|---|---|
| `prisma.jeu.findMany()` | `SELECT * FROM Jeu` |
| `prisma.jeu.findUnique({ where: { id } })` | `SELECT * FROM Jeu WHERE id = ?` |
| `prisma.jeu.create({ data })` | `INSERT INTO Jeu (...) VALUES (...)` |
| `prisma.jeu.update({ where, data })` | `UPDATE Jeu SET ... WHERE id = ?` |
| `prisma.jeu.delete({ where })` | `DELETE FROM Jeu WHERE id = ?` |
| `include: { editeur: true }` | `JOIN Editeur ON ...` (jointure) |
| `prisma.jeu.count()` | `SELECT COUNT(*) FROM Jeu` |
| `aggregate({ _avg: { prix } })` | `SELECT AVG(prix) FROM Jeu` |
| `groupBy({ by: ['genreId'], _count })` | `SELECT genreId, COUNT(*) FROM ... GROUP BY genreId` |

**Exemple à montrer :** dans `ipc-handlers.ts`, le canal `jeux:list` utilise
`include` (= des **JOIN**) pour récupérer l'éditeur et les genres en même temps
que le jeu, et `_count` pour compter les avis/achats. Le canal `dashboard:stats`
utilise `count`, `aggregate` et `groupBy`.

---

## 7. Les notions Angular (où et pourquoi)

| Notion | Définition simple | Où dans le code |
|---|---|---|
| **Composant standalone** | Un bloc d'interface autonome (sa logique + son HTML + son CSS). | `dashboard`, `jeux-list`, `jeu-card`, `jeu-detail`, `editeurs` |
| **Interface (TypeScript)** | Un contrat qui décrit la forme d'un objet. | `models/nexus-models.ts` |
| **`signal()`** | Une « boîte » réactive : quand sa valeur change, l'écran se met à jour tout seul. On lit avec `x()`, on écrit avec `x.set(...)`. | `jeux`, `stats`, `chargement`… |
| **`computed()`** | Une valeur **calculée** à partir d'autres signaux, recalculée automatiquement. | `jeuxFiltres` (recherche), `noteMoyenne` |
| **`effect()`** *(bonus)* | Exécute du code à chaque changement d'un signal (effet de bord). | `dashboard.ts` (le `console.log` des stats) |
| **`@for` / `@if`** | Boucle / condition dans le HTML. `track` aide Angular à suivre les éléments. | tous les gabarits |
| **Service + `inject()`** | Une classe réutilisable (la logique) qu'on récupère avec `inject()`. | `NexusService` |
| **Singleton (`providedIn:'root'`)** | Une **seule** instance du service pour toute l'appli. | `NexusService` |
| **`input()`** | L'enfant **reçoit** une donnée du parent. | `JeuCard.jeu` |
| **`output()`** | L'enfant **émet** un événement vers le parent. | `JeuCard.voirDetail/modifier/supprimer` |
| **Formulaire réactif** | Un formulaire piloté par le code, avec validation. | formulaire de jeu, formulaire d'avis |
| **Routage** | Associer une adresse (`/jeux`) à une page. | `app.routes.ts` + `<router-outlet>` |
| **`routerLink`** | Un lien de navigation interne. | barre de navigation, bouton « retour » |

**Pourquoi mettre la logique dans un service ?** Pour la **réutilisation** et la
**séparation des responsabilités** : les composants s'occupent de l'affichage,
le service s'occupe de l'accès aux données. Si demain on change la façon
d'accéder aux données, on ne modifie qu'un seul fichier.

---

## 8. Le hachage des mots de passe

- On ne stocke **JAMAIS** un mot de passe en clair. On stocke son **hachage**.
- Un **hachage** = le résultat d'une fonction mathématique **à sens unique** :
  on peut transformer `password123` en une suite illisible, mais **on ne peut pas
  faire l'inverse**. (Analogie : mixer un fruit en smoothie — impossible de
  reconstituer le fruit.)
- On utilise la librairie **bcrypt** : `bcrypt.hashSync('password123', 10)`. Le
  `10` est le **coût** (plus il est élevé, plus c'est lent à attaquer).
- À la connexion, on **re-hache** ce que tape l'utilisateur et on **compare** les
  deux empreintes (`bcrypt.compareSync`).
- Voir `prisma/seed.ts` et le champ `motDePasseHash` dans le schéma. Le moteur ne
  renvoie **jamais** ce champ à l'interface (voir le `select` du canal
  `utilisateurs:list`).

---

## 9. Questions probables du jury + réponses modèles

**Q : Pourquoi SQLite et pas MySQL/PostgreSQL ?**
R : C'est imposé par le sujet, et c'est adapté : la base tient dans un seul
fichier local, sans serveur ni cloud — parfait pour une appli de bureau.

**Q : C'est quoi un ORM ? Pourquoi Prisma ?**
R : Un ORM fait le pont entre les objets de mon code et les tables de la base.
J'écris du code typé (`prisma.jeu.create(...)`), Prisma génère le SQL, vérifie
les types et protège des injections SQL. Le schéma sert aussi de documentation.

**Q : Montre-moi une relation 1:N et son SQL.**
R : `Editeur` → `Jeu`. La clé étrangère `editeurId` est dans `Jeu` (côté
« plusieurs »). En SQL : `FOREIGN KEY (editeurId) REFERENCES Editeur(id)`.

**Q : Pourquoi une table de jonction pour Jeu ↔ Genre ?**
R : Parce qu'un jeu a plusieurs genres ET un genre concerne plusieurs jeux
(N:M). Une colonne ne peut pas contenir plusieurs valeurs : il faut une table
intermédiaire (`JeuGenre`) qui stocke les paires, avec une clé primaire composée
`@@id([jeuId, genreId])`.

**Q : Que se passe-t-il si je supprime un jeu qui a des avis ?**
R : Les avis sont supprimés automatiquement grâce à `onDelete: Cascade`. À
l'inverse, supprimer un éditeur qui a des jeux est **refusé** (`Restrict`).

**Q : Comment l'interface communique avec la base ?**
R : Jamais directement. Elle appelle `window.nexus.*` (exposé par le preload via
`contextBridge`), qui fait un `ipcRenderer.invoke`. Le main reçoit avec
`ipcMain.handle`, exécute la requête Prisma, et renvoie le résultat. C'est l'IPC.

**Q : Où sont gérées les erreurs ?**
R : Chaque opération du main est enveloppée dans la fonction `gérer()`, qui
contient un `try/catch` : toute erreur Prisma est journalisée et renvoyée
proprement à l'interface, qui l'affiche. Côté Angular, les appels sont aussi en
`try/catch` et l'erreur est mise dans un signal `erreur`.

**Q : C'est quoi un signal ? La différence avec une variable normale ?**
R : Un signal est une variable **réactive** : quand sa valeur change, Angular
sait quoi rafraîchir à l'écran, automatiquement. Une variable normale ne
déclenche pas de mise à jour.

**Q : Montre un agrégat visible dans l'interface.**
R : Le tableau de bord : nombre de jeux (`count`), prix moyen (`aggregate _avg`),
et la répartition des jeux par genre (`groupBy`).

**Q : Comment se lance le projet ?**
R : `npm install` puis `npm run start`. Cette commande génère le client Prisma,
crée la base, insère les données de test, compile Angular et Electron, puis ouvre
la fenêtre.

**Q : Le mot de passe est-il sécurisé ?**
R : Oui, il est haché avec bcrypt (fonction à sens unique). On ne stocke jamais
le mot de passe en clair, et on ne le renvoie jamais à l'interface.

---

## 10. Glossaire

- **SGBD** : Système de Gestion de Base de Données (le logiciel qui gère la base).
- **ORM** : outil qui traduit entre objets du code et tables de la base (Prisma).
- **Table / modèle** : un type de donnée stocké (Jeu, Utilisateur…).
- **Enregistrement / ligne** : un exemplaire précis (le jeu « Elden Ring »).
- **Champ / colonne** : une caractéristique (titre, prix…).
- **Clé primaire** : identifiant unique d'une ligne.
- **Clé étrangère** : colonne pointant vers la clé primaire d'une autre table.
- **Relation 1:N** : un parent, plusieurs enfants.
- **Relation N:M** : plusieurs des deux côtés → table de jonction.
- **Table de jonction (pivot)** : table reliant deux tables en N:M.
- **JOIN / include** : récupérer des données liées de plusieurs tables ensemble.
- **Agrégat** : un calcul d'ensemble (COUNT, AVG, SUM…).
- **Transaction** : un ensemble d'opérations « tout ou rien ».
- **Cascade / Restrict** : comportements à la suppression d'un parent.
- **CRUD** : Create, Read, Update, Delete (les 4 opérations de base).
- **IPC** : communication entre les processus main et renderer d'Electron.
- **contextBridge** : pont sécurisé du preload qui expose `window.nexus`.
- **Composant** : bloc d'interface réutilisable (Angular).
- **Service** : classe contenant la logique, partagée via l'injection.
- **Injection de dépendances (DI)** : Angular fournit les services aux composants.
- **Singleton** : objet dont il n'existe qu'une seule instance.
- **Signal** : variable réactive (déclenche la mise à jour de l'écran).
- **Computed** : signal calculé à partir d'autres signaux.
- **Effect** : code exécuté quand un signal change (effet de bord).
- **Hachage** : transformation à sens unique d'un mot de passe (bcrypt).
- **Seed** : script qui remplit la base de données de test.
