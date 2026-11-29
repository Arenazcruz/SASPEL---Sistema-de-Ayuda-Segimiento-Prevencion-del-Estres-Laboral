/**
 * Registra rutas, manejo global de errores y HttpClient con authInterceptor. Revisar aquí
 * proveedores globales; quitar el interceptor afecta JWT y renovación en todos los servicios.
 */
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';

import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './core/auth/auth.interceptor';

import { providePrimeNG } from 'primeng/config';
import { SaspelTheme, spanish } from './shared/workspace/saspel-theme';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    providePrimeNG({ theme: {preset:SaspelTheme, options:{darkModeSelector:false,cssLayer:{name:'primeng',order:'primeng, saspel'}}}, translation:spanish }),
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
};
