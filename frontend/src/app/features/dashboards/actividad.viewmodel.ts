import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, Observable } from 'rxjs';
import { CitasService } from '../citas/citas.service';
import { AsignacionesInstrumentoService } from '../instrumentos/asignaciones.service';

// Cada bloque puede cargarse y reintentarse aunque los demás servicios estén temporalmente caídos.
function consultaPanel<T>(leer: () => Observable<T>) {
  const destroy = inject(DestroyRef);
  const value = signal<T | null>(null);
  const isLoading = signal(false);
  const error = signal(false);
  function reload() {
    if (isLoading()) return;
    isLoading.set(true);
    error.set(false);
    leer()
      .pipe(
        takeUntilDestroyed(destroy),
        finalize(() => isLoading.set(false)),
      )
      .subscribe({
        next: (data) => value.set(data),
        error: () => error.set(true),
      });
  }
  reload();
  return { value, isLoading, error, reload };
}

@Injectable()
export class EvaluacionesPendientesViewModel {
  private readonly api = inject(AsignacionesInstrumentoService);
  readonly consulta = consultaPanel(() => this.api.listar(null));
  readonly pendientes = computed(
    () =>
      this.consulta
        .value()
        ?.asignaciones.filter(
          (a) => a.activo && (a.estado === 'PENDIENTE' || a.estado === 'EN_PROGRESO'),
        )
        .sort(
          (a, b) =>
            Number(b.estado === 'EN_PROGRESO') - Number(a.estado === 'EN_PROGRESO') ||
            (a.fecha_limite ? Date.parse(a.fecha_limite) : Infinity) -
              (b.fecha_limite ? Date.parse(b.fecha_limite) : Infinity),
        ) ?? [],
  );
}

@Injectable()
export class AgendaProfesionalViewModel {
  private readonly api = inject(CitasService);
  readonly consulta = consultaPanel(() => this.api.listar());
  readonly proximas = computed(() => {
    const ahora = Date.now();
    return (
      this.consulta
        .value()
        ?.filter((c) => c.estado === 'CONFIRMADA' && Date.parse(c.fecha_inicio) >= ahora)
        .sort((a, b) => Date.parse(a.fecha_inicio) - Date.parse(b.fecha_inicio))
        .slice(0, 3) ?? []
    );
  });
}
