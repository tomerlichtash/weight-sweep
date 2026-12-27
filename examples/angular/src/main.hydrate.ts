import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { App } from './app';

// The page came from the server: take it over instead of drawing it again.
bootstrapApplication(App, { providers: [provideClientHydration()] }).catch(console.error);
