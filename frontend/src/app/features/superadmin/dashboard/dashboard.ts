import { Carga } from '../../../shared/modulo/carga';
import { TableModule } from 'primeng/table';
import { IndicadoresComponent } from '../../dashboards/indicadores';
/**
 * Inicio de Superadmin: SuperadminDashboardViewModel carga estadísticas y recientes con
 * SuperadminService y el componente los presenta. No calcula totales localmente; revisar cards
 * para etiquetas y repositorio Django summary para criterios.
 */
import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Summary } from '../superadmin.models';
import { apiError, SuperadminService } from '../superadmin.service';
import { RoleBadge } from '../shared/role-badge';
import { ADMINISTRATION_CONTEXT } from '../administration-context';

@Injectable()
/**
 * Estado de estadísticas y carga; cards vincula claves del DTO con etiquetas visibles.
 */
export class SuperadminDashboardViewModel {
  private readonly api = inject(SuperadminService);
  private readonly destroyRef = inject(DestroyRef);
  readonly summary = signal<Summary | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly cards: [keyof Omit<Summary, 'recent_users'>, string][] = [
    ['users_total', 'Usuarios totales'],
    ['new_workers', 'Nuevos trabajadores'],
    ['workers', 'Trabajadores'],
    ['psychologists', 'Psicólogos'],
    ['admins', 'Administradores'],
    ['superadmins', 'Superadmins'],
    ['active_users', 'Usuarios activos'],
    ['inactive_users', 'Usuarios inactivos'],
  ];
  constructor() {
    if (!inject(ADMINISTRATION_CONTEXT).global) this.cards.splice(4, 2);
    this.load();
  }
  /**
   * Suscribe summary del servicio y actualiza cifras, carga o error. Se usa al iniciar y al
   * reintentar; no calcula estadísticas.
   */
  load() {
    this.loading.set(true);
    this.error.set('');
    this.api
      .summary()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (value) => this.summary.set(value),
        error: (error) => this.error.set(apiError(error)),
      });
  }
}

@Component({
  selector: 'app-superadmin-dashboard',
  imports: [Carga, TableModule, IndicadoresComponent, DatePipe, RouterLink, RoleBadge],
  providers: [SuperadminDashboardViewModel],
  template: `
    <section class="management-heading" [class.system-heading]="context.global">
      <div class="management-mark">
        <i [class]="context.global ? 'pi pi-shield' : 'pi pi-building'" aria-hidden="true"></i>
      </div>
      <div>
        <p class="eyebrow">CRECER IFD</p>
        <h1>{{ context.global ? 'Control del sistema' : 'Administración institucional' }}</h1>
        <p>
          {{
            context.global
              ? 'Supervisa los accesos, las políticas y la actividad de SASPEL.'
              : 'Gestiona el personal, los vínculos profesionales y los recursos de la institución.'
          }}
        </p>
      </div>
      <a class="button" routerLink="personas/nuevo"
        ><i class="pi pi-user-plus" aria-hidden="true"></i>Nuevo usuario</a
      >
    </section>
    @if (!context.global) { <app-indicadores titulo="Resumen institucional" /> }
    <nav class="management-shortcuts" aria-label="Tareas de gestión">
      <a routerLink="personas/asignaciones-profesionales"
        ><i class="pi pi-users" aria-hidden="true"></i>Revisar asignaciones</a
      >
      <a routerLink="evaluaciones/instrumentos"
        ><i class="pi pi-clipboard" aria-hidden="true"></i>Gestionar instrumentos</a
      >
      @if (context.global) {
        <a routerLink="/dashboard/administracion/politicas"
          ><i class="pi pi-file-edit" aria-hidden="true"></i>Revisar políticas</a
        >
      } @else {
        <a routerLink="/dashboard/reportes"
          ><i class="pi pi-chart-bar" aria-hidden="true"></i>Consultar reportes</a
        >
      }
    </nav>
    @if (!context.global) {
      <nav aria-label="Estructura y control institucional" class="management-shortcuts">
        <a routerLink="institucion/areas"><i class="pi pi-building" aria-hidden="true"></i>Áreas de la institución</a>
        <a routerLink="institucion/cargos"><i class="pi pi-briefcase" aria-hidden="true"></i>Cargos</a>
        <a routerLink="/dashboard/administracion/auditoria"><i class="pi pi-history" aria-hidden="true"></i>Auditoria</a>
      </nav>
    }
    @if (context.global) { <app-indicadores /> }
    @if (vm.error()) {
      <div class="sa-error" role="alert">
        {{ vm.error() }} <button (click)="vm.load()">Reintentar</button>
      </div>
    }
    @if (vm.loading()) {
      <app-carga>Cargando estadísticas…</app-carga>
    }
    @if (vm.summary(); as summary) {
      <div class="people-summary">
        <section aria-labelledby="people-title">
          <h2 id="people-title">Personas de la institución</h2>
          <dl class="people-totals">
            @for (card of vm.cards; track card[0]) {
              <div>
                <dt>{{ card[1] }}</dt>
                <dd>{{ summary[card[0]] }}</dd>
              </div>
            }
          </dl>
        </section>
        <section class="recent-users" aria-labelledby="recent-title">
          <div class="sa-heading">
            <h2 id="recent-title">Usuarios registrados recientemente</h2>
            <a routerLink="personas" class="text-link">Ver usuarios →</a>
          </div>
          <div class="sa-table-wrap" tabindex="0" role="region" aria-labelledby="recent-title">
            <p-table [value]="summary.recent_users || []"
              ><ng-template #header
                ><tr>
                  <th scope="col">Nombre</th>
                  <th scope="col">Correo</th>
                  <th scope="col">Rol</th>
                  <th scope="col">Registro</th>
                </tr></ng-template
              >
              <ng-template #body let-user
                ><tr>
                  <td>
                    <a [routerLink]="['personas', user.id]">{{
                      user.nombre_completo || user.email
                    }}</a>
                  </td>
                  <td>{{ user.email }}</td>
                  <td><app-role-badge [role]="user.role" /></td>
                  <td>{{ user.fecha_registro | date: 'dd/MM/yyyy HH:mm' }}</td>
                </tr></ng-template
              >
              <ng-template #emptymessage
                ><tr>
                  <td colspan="4">No hay usuarios registrados.</td>
                </tr></ng-template
              ></p-table
            >
          </div>
        </section>
      </div>
    }
  `,
})
/**
 * Presenta las tarjetas y recientes del ViewModel y enlaces a personas.
 */
export class SuperadminDashboard {
  readonly context = inject(ADMINISTRATION_CONTEXT);
  readonly vm = inject(SuperadminDashboardViewModel);
}
