# 🎮 NexusGames

Application de bureau (type **Steam / GOG**) de vente de jeux vidéo, réalisée
pour le cours **Projet de développement SGBD**.

> **Stack imposée :** Electron (bureau) · Angular (interface) · Prisma (ORM) ·
> SQLite (base de données locale).

---

## 📋 Prérequis

- **Node.js** version 20 ou supérieure (testé avec Node 24).
  Vérifier avec : `node -v`
- **npm** (installé avec Node.js). Vérifier avec : `npm -v`

Aucune autre installation n'est nécessaire : la base de données est un simple
fichier SQLite créé automatiquement.

---

## 🚀 Installation et lancement

Dans un terminal, placez-vous dans le dossier du projet, puis :

```bash
# 1) Installer les dépendances (une seule fois)
npm install

# 2) Lancer l'application
npm run start
```

C'est tout. La commande `npm run start` effectue automatiquement, dans l'ordre :

1. `prisma generate` — génère le client d'accès à la base ;
2. `prisma db push` — crée le fichier base de données `prisma/dev.db` et ses tables ;
3. `prisma db seed` — insère des données de test (uniquement si la base est vide) ;
4. `ng build` — compile l'interface Angular ;
5. `tsc` — compile le code Electron (main + preload) ;
6. `electron .` — ouvre la fenêtre de l'application.

> 💡 Le premier lancement télécharge le binaire d'Electron (~200 Mo) : c'est
> normal et cela n'arrive qu'une fois.

### Comptes de démonstration

Trois utilisateurs sont créés par le seed (mot de passe identique pour tous) :

| Pseudo  | Email             | Mot de passe  |
|---------|-------------------|---------------|
| alice   | alice@nexus.com   | `password123` |
| bob     | bob@nexus.com     | `password123` |
| charlie | charlie@nexus.com | `password123` |

(Les mots de passe sont stockés **hachés** avec bcrypt, jamais en clair.)

---

## 🧰 Les commandes (scripts npm) disponibles

| Commande            | Rôle                                                            |
|---------------------|----------------------------------------------------------------|
| `npm run start`     | Lance l'application complète (commande principale).            |
| `npm run dev`       | Mode développement (rechargement à chaud de l'interface).     |
| `npm run setup`     | Prépare seulement la base (generate + db push + seed).         |
| `npm run db:seed`   | (Re)remplit la base de test (idempotent : pas de doublons).    |
| `npm run build:angular`  | Compile uniquement l'interface Angular.                   |
| `npm run build:electron` | Compile uniquement le code Electron.                      |

> Pour **repartir d'une base vide**, supprimez le fichier `prisma/dev.db` puis
> relancez `npm run start`.

---

## 🗂️ Structure du projet

```
nexusgames/
├── electron/                 # LE MOTEUR (processus principal Electron, Node.js)
│   ├── main.ts               #   crée la fenêtre, charge l'interface, branche l'IPC
│   ├── preload.ts            #   "passe-plat" sécurisé : expose window.nexus
│   ├── db.ts                 #   connexion unique (singleton) à Prisma/SQLite
│   ├── ipc-handlers.ts       #   toutes les opérations (CRUD) protégées par try/catch
│   └── types.ts              #   formats des données envoyées par l'interface
├── prisma/
│   ├── schema.prisma         # LE PLAN de la base (11 tables, relations, enum)
│   ├── seed.ts               # script de remplissage avec des données de test
│   └── dev.db                # la base SQLite (générée, non versionnée)
├── src/                      # L'INTERFACE (Angular, le "renderer")
│   ├── app/
│   │   ├── components/jeu-card/        # carte d'un jeu (input/output)
│   │   ├── pages/                      # les écrans (dashboard, jeux, fiche, éditeurs)
│   │   ├── services/nexus.service.ts   # accès aux données (logique métier)
│   │   ├── models/                     # interfaces TypeScript + typage de window.nexus
│   │   ├── app.routes.ts               # le routage (les adresses des pages)
│   │   └── app.ts / app.html           # la coquille (barre de navigation)
│   ├── index.html
│   └── styles.css            # thème global (sombre, type Steam)
├── docs/
│   ├── schema-nexusgames.drawio   # schéma de la base (ouvrir sur app.diagrams.net)
│   └── PREPARATION_ORAL.md        # dossier de préparation à la défense orale
├── package.json
└── README.md
```

---

## 🏛️ Architecture (main / preload / renderer)

L'interface Angular **n'accède jamais directement** à la base de données. Elle
communique avec le moteur via un canal sécurisé (**IPC**) :

```
Angular (renderer)  ->  window.nexus  ->  preload (contextBridge)
   ->  ipcRenderer.invoke  ->  ipcMain.handle (main)  ->  Prisma  ->  SQLite
   ->  ... et la réponse fait le chemin inverse jusqu'à l'écran.
```

Cette séparation (processus **main** / **preload** / **renderer**) est
l'architecture de sécurité recommandée par Electron.

---

## 🗄️ Modèle de données (résumé)

11 tables, dont **3 tables de jonction** pour les relations plusieurs-à-plusieurs.

```mermaid
erDiagram
  Editeur     ||--o{ Jeu            : "publie (1:N)"
  Jeu         ||--o{ JeuGenre       : ""
  Genre       ||--o{ JeuGenre       : "(N:M)"
  Jeu         ||--o{ Avis           : ""
  Utilisateur ||--o{ Avis           : ""
  Jeu         ||--o{ Achat          : ""
  Utilisateur ||--o{ Achat          : ""
  Jeu         ||--o{ Wishlist       : ""
  Utilisateur ||--o{ Wishlist       : "(N:M)"
  Jeu         ||--o{ Succes         : "(1:N)"
  Succes      ||--o{ SuccesDebloque : ""
  Utilisateur ||--o{ SuccesDebloque : "(N:M)"
  Jeu         ||--o{ Promotion      : "(1:N)"
```

Le schéma détaillé est dans [`docs/schema-nexusgames.drawio`](docs/schema-nexusgames.drawio).

---

## 🛠️ Technologies

| Brique      | Version  | Rôle                                      |
|-------------|----------|-------------------------------------------|
| Electron    | 42       | Application de bureau                      |
| Angular     | 21       | Interface utilisateur (renderer)          |
| Prisma      | 6        | ORM (accès à la base sans écrire de SQL)  |
| SQLite      | —        | Base de données locale (fichier)          |
| bcryptjs    | 3        | Hachage des mots de passe                 |
| TypeScript  | 5.9      | Langage (mode strict activé)              |
