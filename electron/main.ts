// ============================================================================
//  main.ts — LE PROCESSUS PRINCIPAL d'Electron (la "cuisine").
//  C'est le tout premier code qui s'exécute. Son rôle :
//    1. créer la fenêtre de l'application (BrowserWindow) ;
//    2. y charger l'interface Angular ;
//    3. répondre aux demandes de l'interface via l'IPC (voir plus bas).
//  Il a accès à Node.js et à la base de données ; l'interface, elle, n'y a
//  PAS accès directement (c'est plus sûr). Tout passe par le "preload".
// ============================================================================

import { app, BrowserWindow } from 'electron';
import * as path from 'node:path';
import { registerIpcHandlers } from './ipc-handlers';

// NG_DEV vaut "1" quand on lance "npm run dev" (mode développement rapide
// avec le serveur Angular). Sinon on est en mode normal (fichiers compilés).
const isDev = process.env.NG_DEV === '1';

// On garde une référence à la fenêtre pour éviter qu'elle soit "ramassée"
// par le nettoyage automatique de la mémoire (garbage collector).
let mainWindow: BrowserWindow | null = null;

// Fonction qui crée et configure la fenêtre principale.
function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      // "preload" = le petit script passe-plat chargé AVANT l'interface.
      // C'est lui (et lui seul) qui expose des fonctions sûres à Angular.
      preload: path.join(__dirname, 'preload.js'),
      // contextIsolation = barrière de sécurité entre Electron et la page.
      contextIsolation: true,
      // nodeIntegration = false : l'interface n'a PAS un accès direct à Node.
      nodeIntegration: false,
    },
  });

  // Relaye dans le terminal du moteur les messages "console.log" de l'interface
  // Angular (utile pour déboguer, et pour vérifier que l'interface communique
  // bien avec le moteur).
  mainWindow.webContents.on('console-message', (details: { message?: string }) => {
    if (details?.message) console.log('[renderer]', details.message);
  });

  if (isDev) {
    // Mode développement : on charge le serveur Angular qui tourne en direct.
    void mainWindow.loadURL('http://localhost:4200');
    mainWindow.webContents.openDevTools(); // ouvre les outils de débogage
  } else {
    // Mode normal : on charge l'interface Angular déjà compilée en fichiers.
    void mainWindow.loadFile(
      path.join(app.getAppPath(), 'dist', 'nexusgames', 'browser', 'index.html'),
    );
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// app.whenReady() : Electron est prêt -> on branche les opérations (IPC) puis
// on crée la fenêtre.
void app.whenReady().then(() => {
  registerIpcHandlers(); // branche tous les canaux jeux:list, jeux:create, etc.
  createWindow();

  // Sur macOS, on recrée une fenêtre si on clique sur l'icône sans fenêtre.
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// Quand toutes les fenêtres sont fermées : on quitte (sauf sur macOS, où les
// applis restent souvent actives dans le dock — c'est la convention Apple).
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ----------------------------------------------------------------------------
//  IPC = "Inter-Process Communication" (communication entre les processus).
//  L'interface Angular ne touche jamais la base directement : elle envoie un
//  message au main (ex. "jeux:list"), qui interroge Prisma et répond. Tous ces
//  canaux sont définis dans ipc-handlers.ts (branchés via registerIpcHandlers
//  ci-dessus) et exposés à l'interface par electron/preload.ts.
// ----------------------------------------------------------------------------
