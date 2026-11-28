import { Component, output } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-barra-cuenta',
  imports: [RouterLink],
  template: `<header class="account-header">
    <div class="workspace-top wrap">
      <div class="account-brand"><ng-content select="[marca]" /></div>
      <nav class="workspace-nav" aria-label="Cuenta">
        <a routerLink="/dashboard/perfil">Mi perfil</a>
        <a routerLink="/dashboard/notificaciones">Notificaciones</a>
      </nav>
      <ng-content select=".identity" />
      <button class="button button-outline button-small session-exit" type="button" (click)="cerrarSesion.emit()">Cerrar sesión</button>
    </div>
  </header>`,
})
export class BarraCuenta {
  readonly cerrarSesion = output<void>();
}
