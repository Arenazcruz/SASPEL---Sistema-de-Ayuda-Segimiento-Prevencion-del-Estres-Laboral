import { Component, output } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-barra-cuenta',
  imports: [RouterLink],
  template: `<header class="workspace-top wrap">
    <ng-content select="[marca]" />
    <nav class="workspace-nav" aria-label="Cuenta">
      <a routerLink="/dashboard/perfil">Mi perfil</a>
      <a routerLink="/dashboard/notificaciones">Notificaciones</a>
      <ng-content select=".identity" />
      <button
        type="button"
        class="button button-outline button-small"
        (click)="cerrarSesion.emit()"
      >
        Cerrar sesión
      </button>
    </nav>
  </header>`,
})
export class BarraCuenta {
  readonly cerrarSesion = output<void>();
}
