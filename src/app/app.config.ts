import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
// withHashLocation : met les adresses sous la forme .../#/jeux au lieu de
// .../jeux. C'est INDISPENSABLE dans Electron : quand l'app est chargée depuis
// un fichier local (et non un serveur web), seul le routage "par hash"
// fonctionne de façon fiable.
import { provideRouter, withHashLocation } from '@angular/router';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withHashLocation())
  ]
};
