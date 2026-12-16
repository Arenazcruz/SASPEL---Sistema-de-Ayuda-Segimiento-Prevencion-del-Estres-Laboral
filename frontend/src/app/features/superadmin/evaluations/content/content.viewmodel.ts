import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { concatMap, finalize, forkJoin, from, Observable, of, Subject, Subscription } from 'rxjs';
import { apiError, validationErrorMessage } from '../../superadmin.service';
import { Instrument } from '../instruments/instruments.models';
import {
  CONTENT_CONFIG,
  ContentKind,
  ContentMode,
  ContentPage,
  ContentRow,
  ContentScope,
  ContentValue,
} from './content.models';
import { InstrumentContentService } from './content.service';

@Injectable()
export class InstrumentContentViewModel {
  private readonly api = inject(InstrumentContentService);
  private readonly destroy = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  readonly rootKind = signal<ContentKind>(this.route.snapshot.data['kind'] ?? 'scales');
  private instrument?: Instrument;
  private preferredScale: string | null = null;
  private appliedScale: string | null = null;
  readonly scaleChosen = new Subject<string>();
  readonly scale = signal<ContentRow | null>(null);
  readonly kind = computed<ContentKind>(() => (this.scale() ? 'options' : this.rootKind()));
  readonly config = computed(() => CONTENT_CONFIG[this.kind()]);
  readonly instrumentId = signal(this.route.snapshot.queryParamMap.get('instrumento') ?? '');
  readonly instruments = signal<Instrument[]>([]);
  readonly scales = signal<ContentRow[]>([]);
  readonly hasActiveScales = computed(() => this.scales().some((row) => row.activo));
  readonly ready = signal(false);
  readonly page = signal<ContentPage | null>(null);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly catalogError = signal('');
  readonly notice = signal('');
  readonly mode = signal<ContentMode | null>(null);
  readonly selected = signal<ContentRow | null>(null);
  readonly detailLoading = signal(false);
  readonly modalError = signal('');
  readonly batch = signal(false);
  readonly batchProgress = signal('');
  readonly focusRequest = signal(0);
  readonly formTitle = computed(() => {
    if (this.batch()) return 'Pegar preguntas';
    const verb =
      this.mode() === 'create' ? 'Crear' : this.mode() === 'edit' ? 'Editar' : 'Detalle de';
    return verb + ' ' + this.config().singular;
  });
  readonly needsInstrument = computed(
    () => this.kind() === 'questions' || this.kind() === 'ranges',
  );
  readonly canManage = computed(
    () => this.ready() && (!this.needsInstrument() || !!this.instrumentId()),
  );
  readonly filters = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    activo: new FormControl('', { nonNullable: true }),
  });
  form = new FormGroup<Record<string, FormControl<ContentValue>>>({});
  private listRequest?: Subscription;
  private detailRequest?: Subscription;
  private catalogRequest?: Subscription;
  private scalesRequest?: Subscription;
  private suggestedOrder = 1;
  private currentPage = 1;
  private applied = { search: '', activo: '' };

  start(section?: ContentKind, instrument?: Instrument) {
    this.instrument = instrument;
    if (section) this.rootKind.set(section);
    if (instrument) this.instrumentId.set(instrument.id);
    this.loadCatalogs();
  }

  loadCatalogs() {
    this.catalogRequest?.unsubscribe();
    this.ready.set(false);
    this.catalogError.set('');
    this.catalogRequest = forkJoin({
      instruments: this.instrument
        ? of([this.instrument])
        : this.rootKind() === 'scales'
          ? of([] as Instrument[])
          : this.api.instruments(),
      scales: this.rootKind() === 'questions' ? this.api.scales() : of([] as ContentRow[]),
    })
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: ({ instruments, scales }) => {
          this.instruments.set(instruments);
          this.scales.set(scales);
          if (this.instrumentId() && !instruments.some((item) => item.id === this.instrumentId()))
            this.instrumentId.set('');
          this.ready.set(true);
          this.reload();
        },
        error: (error) => this.catalogError.set(apiError(error)),
      });
  }
  refreshScales() {
    if (!this.ready()) return;
    this.scalesRequest?.unsubscribe();
    this.scalesRequest = this.api
      .scales()
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (rows) => {
          this.scales.set(rows);
          this.catalogError.set('');
          const field = this.form.get('escala_id');
          if (
            this.mode() === 'create' &&
            field?.value &&
            !rows.some((s) => s.activo && s.id === field.value)
          ) {
            field.setValue(null);
          }
          this.applyPreferredScale();
        },
        error: (error) => this.catalogError.set(apiError(error)),
      });
  }
  preferScale(id: string | null) {
    this.preferredScale = id;
    this.applyPreferredScale();
  }
  private applyPreferredScale() {
    if (this.mode() !== 'create' || this.kind() !== 'questions') return;
    if (this.appliedScale === this.preferredScale) return;
    const scale = this.scales().find((row) => row.id === this.preferredScale && row.activo);
    if (
      scale &&
      this.form.get('escala_id')?.pristine &&
      this.form.get('tipo_respuesta')?.pristine
    ) {
      this.form.patchValue({ tipo_respuesta: 'ESCALA', escala_id: scale.id });
      this.appliedScale = scale.id;
    }
  }
  scope(): ContentScope {
    return { kind: this.kind(), parentId: this.scale()?.id ?? (this.instrumentId() || undefined) };
  }
  chooseInstrument(id: string) {
    if (this.busy() || this.saving()) return;
    this.close();
    this.instrumentId.set(id);
    this.currentPage = 1;
    this.notice.set('');
    this.reload();
  }
  openOptions(scale: ContentRow, firstOption = false) {
    if (this.busy() || this.saving()) return;
    this.close();
    this.scale.set(scale);
    if (this.instrument && scale.activo) this.scaleChosen.next(scale.id);
    this.resetList();
    if (firstOption) {
      this.mode.set('create');
      this.modalError.set('');
      this.suggestedOrder = 1;
      this.makeForm();
    }
  }
  backToScales() {
    if (this.busy() || this.saving()) return;
    this.close();
    this.scale.set(null);
    this.resetList();
  }
  private resetList() {
    this.filters.reset({ search: '', activo: '' });
    this.applied = { search: '', activo: '' };
    this.currentPage = 1;
    this.notice.set('');
    this.reload();
  }
  search() {
    if (this.busy() || this.saving()) return;
    this.applied = {
      ...this.filters.getRawValue(),
      search: this.filters.controls.search.value.trim(),
    };
    this.currentPage = 1;
    this.reload();
  }
  goTo(page: number) {
    if (page < 1 || this.loading() || this.busy() || this.saving()) return;
    this.currentPage = page;
    this.reload();
  }
  reload() {
    this.listRequest?.unsubscribe();
    this.page.set(null);
    this.error.set('');
    if (!this.canManage()) return;
    this.loading.set(true);
    this.listRequest = this.api
      .list(this.scope(), { ...this.applied, page: this.currentPage })
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (page) => {
          this.page.set(page);
          if (!page.results.length && page.page > 1) {
            this.currentPage = Math.max(1, Math.ceil(page.count / page.page_size));
            queueMicrotask(() => {
              if (!this.destroy.destroyed) this.reload();
            });
          }
        },
        error: (error) => this.error.set(apiError(error)),
      });
  }
  open(mode: ContentMode, row?: ContentRow, batch = false) {
    if (!this.canManage() || this.busy() || this.saving() || this.loading()) return;
    this.detailRequest?.unsubscribe();
    this.mode.set(mode);
    this.batch.set(batch && mode === 'create' && this.kind() === 'questions');
    this.batchProgress.set('');
    this.selected.set(null);
    this.modalError.set('');
    this.makeForm();
    if (mode === 'create') {
      if (this.instrument && this.form.contains('orden')) this.suggestNextOrder();
      return;
    }
    if (!row) return;
    this.detailLoading.set(true);
    this.detailRequest = this.api
      .get(this.scope(), row.id)
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.detailLoading.set(false)),
      )
      .subscribe({
        next: (item) => {
          this.selected.set(item);
          this.makeForm(item);
        },
        error: (error) => this.modalError.set(apiError(error)),
      });
  }
  private suggestNextOrder() {
    const unfiltered = this.applied.search || this.applied.activo ? null : this.page();
    this.detailLoading.set(true);
    this.suggestedOrder = 1;
    this.detailRequest = this.api
      .nextOrder(this.scope(), unfiltered)
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.detailLoading.set(false)),
      )
      .subscribe({
        next: (order) => {
          this.suggestedOrder = order;
          this.form.get('orden')!.setValue(order);
        },
        error: () =>
          this.modalError.set('No se pudo consultar el último orden. Indica una posición libre.'),
      });
  }
  private makeForm(row?: ContentRow) {
    const controls: Record<string, FormControl<ContentValue>> = {};
    for (const field of this.config().fields) {
      const validators = [];
      if (field.required) validators.push(Validators.required);
      if (field.required && ['text', 'textarea'].includes(field.type))
        validators.push(Validators.pattern(/\S/));
      if (field.maxLength) validators.push(Validators.maxLength(field.maxLength));
      if (field.min !== undefined) validators.push(Validators.min(field.min));
      if (field.max !== undefined) validators.push(Validators.max(field.max));
      if (field.type === 'number') validators.push(Validators.pattern(/^-?\d+$/));
      controls[field.name] = new FormControl<ContentValue>(
        row ? (row[field.name as keyof ContentRow] ?? field.initial) : field.initial,
        validators,
      );
    }
    this.form = new FormGroup(controls);
    this.form.setValidators((form) => {
      const value = form.getRawValue();
      if (
        this.kind() === 'questions' &&
        value['tipo_respuesta'] === 'ESCALA' &&
        !value['escala_id']
      )
        return { scaleRequired: true };
      if (
        this.kind() === 'ranges' &&
        Number(value['puntaje_minimo']) > Number(value['puntaje_maximo'])
      )
        return { range: true };
      return null;
    });
    this.appliedScale = null;
    if (!row && this.kind() === 'questions' && this.instrument && !this.instrument.es_inicial) {
      this.form.patchValue({ tipo_respuesta: 'ESCALA' });
    }
    if (!row) this.applyPreferredScale();
    this.form.updateValueAndValidity();
    this.focusRequest.update((n) => n + 1);
  }
  close() {
    if (this.saving()) return;
    this.detailRequest?.unsubscribe();
    this.batch.set(false);
    this.batchProgress.set('');
    this.mode.set(null);
    this.selected.set(null);
  }
  scaleAllowed(row: ContentRow) {
    return row.activo || row.id === this.selected()?.escala_id;
  }
  scaleName(id: string | null | undefined) {
    return this.scales().find((row) => row.id === id)?.nombre ?? 'Sin escala';
  }
  fieldError(name: string) {
    const control = this.form.get(name);
    if (!control?.touched || !control.errors) return '';
    if (control.errors['server']) return String(control.errors['server']);
    if (control.errors['min'] || control.errors['max'] || control.errors['pattern'])
      return 'Revisa el formato o el intervalo permitido.';
    if (control.errors['maxlength'])
      return `Máximo ${control.errors['maxlength'].requiredLength} caracteres.`;
    return 'Este campo es obligatorio.';
  }
  save(another = false) {
    if (this.saving() || this.detailLoading() || !['create', 'edit'].includes(this.mode() ?? ''))
      return;
    if (this.mode() === 'edit' && !this.selected()) return;
    const data = this.form.getRawValue();
    for (const [name, value] of Object.entries(data))
      if (typeof value === 'string') data[name] = value.trim();
    if (this.kind() === 'questions' && data['tipo_respuesta'] !== 'ESCALA')
      data['escala_id'] = null;
    this.form.patchValue(data);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    if (this.batch()) {
      this.saveQuestions(data);
      return;
    }
    this.saving.set(true);
    this.modalError.set('');
    const request =
      this.mode() === 'create'
        ? this.api.create(this.scope(), data)
        : this.api.update(this.scope(), this.selected()!.id, data);
    request
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (row) => {
          this.saving.set(false);
          if (this.instrument && this.kind() === 'scales' && this.mode() === 'create') {
            this.openOptions(row, true);
            this.notice.set('Escala creada. Añade sus opciones de respuesta.');
            return;
          }
          if (another && this.mode() === 'create' && this.form.contains('orden')) {
            this.suggestedOrder = Math.max(
              this.suggestedOrder,
              (row.orden ?? Number(data['orden'])) + 1,
            );
            this.makeForm();
            this.form.get('orden')!.setValue(this.suggestedOrder);
            if (this.kind() === 'questions') {
              this.form.patchValue({
                tipo_respuesta: data['tipo_respuesta'],
                escala_id: data['escala_id'],
                obligatoria: data['obligatoria'],
              });
            }
          } else {
            this.close();
          }
          this.notice.set('Registro guardado.');
          this.reload();
        },
        error: (error) => this.showSaveError(error),
      });
  }
  private saveQuestions(data: Record<string, ContentValue>) {
    const lines = String(data['texto'])
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const start = Number(data['orden']);
    const lastOrder = this.config().fields.find((field) => field.name === 'orden')!.max!;
    if (start + lines.length - 1 > lastOrder) {
      this.modalError.set(`El orden de la última pregunta supera el máximo de ${lastOrder}.`);
      return;
    }
    const scope = this.scope();
    let saved = 0;
    this.saving.set(true);
    this.notice.set('');
    this.modalError.set('');
    this.batchProgress.set(`Guardando 1 de ${lines.length}…`);
    from(lines)
      .pipe(
        concatMap((texto, i) => this.api.create(scope, { ...data, texto, orden: start + i })),
        takeUntilDestroyed(this.destroy),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          saved++;
          if (saved < lines.length)
            this.batchProgress.set(`Guardando ${saved + 1} de ${lines.length}…`);
        },
        complete: () => {
          if (saved !== lines.length || this.destroy.destroyed) return;
          this.saving.set(false);
          this.close();
          this.notice.set(saved === 1 ? '1 pregunta guardada.' : `${saved} preguntas guardadas.`);
          this.reload();
        },
        error: (error) => {
          this.form.patchValue({ texto: lines.slice(saved).join('\n'), orden: start + saved });
          this.batchProgress.set('');
          this.showSaveError(error);
          this.modalError.update(
            (message) =>
              `Se guardaron ${saved} de ${lines.length} preguntas. Revisa la primera línea pendiente. ${message}`,
          );
          this.reload();
        },
      });
  }
  private showSaveError(error: HttpErrorResponse) {
    if (error.status === 400 && error.error && typeof error.error === 'object') {
      for (const [name, messages] of Object.entries(error.error)) {
        this.form.get(name)?.setErrors({ server: validationErrorMessage(messages) });
      }
    }
    this.modalError.set(apiError(error));
  }
  toggle(row: ContentRow) {
    if (this.busy() || this.saving() || this.loading()) return;
    this.mutate(
      this.api.active(this.scope(), row.id, !row.activo),
      row.activo ? 'Registro desactivado.' : 'Registro activado.',
    );
  }
  move(row: ContentRow, direction: 'up' | 'down') {
    if (this.busy() || this.saving() || this.loading()) return;
    this.mutate(this.api.move(this.scope(), row.id, direction), 'Orden actualizado.');
  }
  private mutate(request: Observable<ContentRow>, message: string) {
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    request
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.notice.set(message);
          this.reload();
        },
        error: (error) => this.error.set(apiError(error)),
      });
  }
}
