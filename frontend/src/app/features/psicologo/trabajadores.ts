import { ButtonDirective } from 'primeng/button';
import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MisTrabajadoresViewModel } from './trabajadores.viewmodel';

@Component({
  selector: 'app-psicologo-trabajadores',
  imports: [ButtonDirective, DatePipe, RouterLink],
  providers: [MisTrabajadoresViewModel],
  template: `
    <div class="page-body content module-page worker-directory" [attr.aria-busy]="vm.loading()">
      <div class="module-title"><span class="module-symbol"><i class="pi pi-users" aria-hidden="true"></i></span><div><p class="eyebrow">ASIGNACIONES PROFESIONALES ACTIVAS</p><h1>Mis trabajadores</h1></div></div>
      @if (vm.loading()) {
        <p role="status">Cargando trabajadores…</p>
      } @else if (vm.error()) {
        <p class="error" role="alert">{{ vm.error() }}</p>
        <button pButton class="button button-outline" type="button" (click)="vm.load()">Reintentar</button>
      } @else if (vm.datos(); as datos) {
        @if (!datos.trabajadores.length) {
          <p class="card" role="status">No tienes trabajadores asignados actualmente.</p>
        } @else {
          <div class="results">
            @for (trabajador of datos.trabajadores; track trabajador.id) {
              <article class="card">
                <div class="person-heading"><span class="person-glyph"><i class="pi pi-user" aria-hidden="true"></i></span><div><h2>{{ trabajador.nombre_completo }}</h2><p>{{ trabajador.email }}</p></div></div><div class="person-meta">
                <p>Área: {{ trabajador.area || 'Sin área registrada' }}</p>
                <p>Cargo: {{ trabajador.cargo || 'Sin cargo registrado' }}</p>
                <p>
                  Asignación: {{ trabajador.fecha_asignacion | date: 'dd/MM/yyyy' }} ·
                  {{ trabajador.estado }}
                </p>
                </div><div class="worker-actions">
                <a
                  class="button button-outline"
                  [routerLink]="['/dashboard/psicologo/trabajadores', trabajador.id, 'resultados']"
                  [attr.aria-label]="'Ver resultados de ' + trabajador.nombre_completo"
                  >Ver resultados</a
                >
                <a class="button button-outline" [routerLink]="['/dashboard/psicologo/trabajadores', trabajador.id, 'seguimiento']">Ver seguimiento</a>
                <a class="button button-outline" [routerLink]="['/dashboard/psicologo/trabajadores', trabajador.id, 'animo']">Ver ánimo</a>
                <a class="button button-outline" [routerLink]="['/dashboard/psicologo/trabajadores', trabajador.id, 'factores']">Ver factores</a>
                <a class="button button-outline" [routerLink]="['/dashboard/psicologo/trabajadores', trabajador.id, 'instrumentos']">Asignar instrumentos</a>
                <a class="button button-outline" [routerLink]="['/dashboard/psicologo/trabajadores', trabajador.id, 'evolucion']">Ver evolución</a>
                </div>
              </article>
            }
          </div>
        }
      }
    </div>
  `,
  styleUrl: '../../shared/resultados/consulta.scss',
})
export class PsicologoTrabajadores {
  readonly vm = inject(MisTrabajadoresViewModel);
}
