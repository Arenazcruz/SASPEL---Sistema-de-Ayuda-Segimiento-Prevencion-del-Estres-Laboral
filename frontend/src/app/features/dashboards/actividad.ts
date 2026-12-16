import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AgendaProfesionalViewModel, EvaluacionesPendientesViewModel } from './actividad.viewmodel';
import { Carga } from '../../shared/modulo/carga';

@Component({
  selector: 'app-evaluaciones-pendientes',
  imports: [RouterLink, DatePipe, Carga],
  providers: [EvaluacionesPendientesViewModel],
  template: ` <section class="activity-panel" aria-labelledby="pending-title">
    <header>
      <h2 id="pending-title">Evaluaciones pendientes</h2>
      <a routerLink="/dashboard/trabajador/instrumentos">Mis instrumentos →</a>
    </header>
    @if (vm.consulta.isLoading()) {
      <app-carga>Consultando tus evaluaciones…</app-carga>
    } @else if (vm.consulta.error()) {
      <p role="alert">No pudimos consultar tus evaluaciones.</p>
      <button class="button button-outline" (click)="vm.consulta.reload()">Reintentar</button>
    } @else {
      @for (a of vm.pendientes().slice(0, 3); track a.id) {
        <div class="activity-row">
          <div>
            <strong>{{ a.nombre }}</strong>
            <small
              >{{ a.estado === 'EN_PROGRESO' ? 'En progreso' : 'Pendiente' }} ·
              {{
                a.fecha_limite
                  ? 'Hasta el ' + (a.fecha_limite | date: 'dd/MM/yyyy')
                  : 'Sin fecha límite'
              }}</small
            >
          </div>
          <a
            class="button button-outline"
            [routerLink]="['/dashboard/trabajador/evaluacion', a.id]"
          >
            {{ a.estado === 'EN_PROGRESO' ? 'Continuar' : 'Responder' }}</a
          >
        </div>
      } @empty {
        <p>Tus evaluaciones están al día. Las nuevas asignaciones aparecerán aquí.</p>
      }
      @if (vm.pendientes().length > 3) {
        <a routerLink="/dashboard/trabajador/instrumentos"
          >Ver las {{ vm.pendientes().length }} pendientes →</a
        >
      }
    }
  </section>`,
})
export class EvaluacionesPendientes {
  readonly vm = inject(EvaluacionesPendientesViewModel);
}

@Component({
  selector: 'app-proximas-citas',
  imports: [RouterLink, DatePipe, Carga],
  providers: [AgendaProfesionalViewModel],
  template: ` <section class="activity-panel" aria-labelledby="agenda-title">
    <header>
      <h2 id="agenda-title">Próximas citas confirmadas</h2>
      <a routerLink="/dashboard/psicologo/citas">Abrir agenda →</a>
    </header>
    @if (vm.consulta.isLoading()) {
      <app-carga>Consultando tu agenda…</app-carga>
    } @else if (vm.consulta.error()) {
      <p role="alert">No pudimos consultar tus citas.</p>
      <button class="button button-outline" (click)="vm.consulta.reload()">Reintentar</button>
    } @else {
      @for (c of vm.proximas(); track c.id) {
        <div class="activity-row">
          <time [attr.datetime]="c.fecha_inicio">{{
            c.fecha_inicio | date: 'dd/MM/yyyy · HH:mm'
          }}</time>
          <strong>{{ c.trabajador }}</strong>
        </div>
      } @empty {
        <p>No tienes citas confirmadas por venir.</p>
      }
    }
  </section>`,
})
export class ProximasCitas {
  readonly vm = inject(AgendaProfesionalViewModel);
}
