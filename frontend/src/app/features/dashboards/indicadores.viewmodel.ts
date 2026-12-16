import { DestroyRef, inject, Injectable, signal, computed } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { Subscription, finalize } from 'rxjs';
import { API_URL } from '../../core/auth/api-url';
export interface Indicadores {
  rol: string;
  actualizado: string;
  indicadores: { clave: string; etiqueta: string; valor: number }[];
}
// El orden refleja la tarea principal de cada rol. Las cifras siempre vienen de la API.
const prioridades: Record<string, Record<string, [string, string]>> = {
  ADMIN: {
    asignaciones_pendientes: [
      'Asignar profesional',
      '/dashboard/admin/personas/asignaciones-profesionales',
    ],
    instrumentos: ['Gestionar instrumentos', '/dashboard/admin/evaluaciones/instrumentos'],
    usuarios: ['Ver personal', '/dashboard/admin/personas'],
  },
  PSICOLOGO: {
    citas_solicitadas: ['Revisar solicitudes', '/dashboard/psicologo/citas'],
    trabajadores: ['Abrir directorio', '/dashboard/psicologo/trabajadores'],
    notificaciones: ['Leer notificaciones', '/dashboard/notificaciones'],
  },
  TRABAJADOR: {
    citas_proximas: ['Consultar mis citas', '/dashboard/trabajador/citas'],
    resultados: ['Ver mis resultados', '/dashboard/trabajador/resultados'],
    notificaciones: ['Leer notificaciones', '/dashboard/notificaciones'],
  },
};
@Injectable()
export class IndicadoresViewModel {
  private http = inject(HttpClient);
  private base = inject(API_URL);
  private destroy = inject(DestroyRef);
  private reading?: Subscription;
  readonly datos = signal<Indicadores | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly vacio = computed(() => this.datos()?.indicadores.every((x) => x.valor === 0) ?? false);
  readonly prioridades = computed(() => {
    const data = this.datos();
    if (!data) return [];
    return Object.entries(prioridades[data.rol] ?? {}).flatMap(([clave, [accion, ruta]]) => {
      const indicador = data.indicadores.find((i) => i.clave === clave);
      return indicador ? [{ ...indicador, accion, ruta }] : [];
    });
  });
  readonly restantes = computed(
    () =>
      this.datos()?.indicadores.filter(
        (i) => !this.prioridades().some((p) => p.clave === i.clave),
      ) ?? [],
  );
  constructor() {
    this.load();
  }
  load() {
    this.reading?.unsubscribe();
    this.datos.set(null);
    this.loading.set(true);
    this.error.set('');
    this.reading = this.http
      .get<Indicadores>(this.base + '/dashboard/')
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (d) => this.datos.set(d),
        error: () =>
          this.error.set(
            'No se pudieron cargar los indicadores. Reintenta para comprobar tu acceso.',
          ),
      });
  }
}
