import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { distinctUntilChanged, map, Subscription } from 'rxjs';
import { apiError } from '../../superadmin.service';
import { ContentKind } from '../content/content.models';
import { Instrument } from '../instruments/instruments.models';
import { InstrumentsService } from '../instruments/instruments.service';

export type EditorSection = Exclude<ContentKind, 'options'>;

@Injectable()
export class InstrumentEditorViewModel {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(InstrumentsService);
  private readonly destroy = inject(DestroyRef);
  private request?: Subscription;
  readonly instrument = signal<Instrument | null>(null);
  readonly error = signal('');
  readonly sections: ReadonlyArray<{ kind: EditorSection; label: string }> = [
    { kind: 'scales', label: 'Escalas y opciones' },
    { kind: 'questions', label: 'Preguntas' },
    { kind: 'ranges', label: 'Rangos' },
  ];
  readonly active = signal<EditorSection>('scales');
  readonly visited = signal<ReadonlySet<EditorSection>>(new Set(['scales']));
  readonly preferredScale = signal<string | null>(null);

  constructor() {
    this.route.paramMap
      .pipe(
        map((params) => params.get('id')!),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe((id) => this.load(id));
  }

  load(id = this.route.snapshot.paramMap.get('id')!) {
    this.request?.unsubscribe();
    this.instrument.set(null);
    this.error.set('');
    this.active.set('scales');
    this.visited.set(new Set(['scales']));
    this.preferredScale.set(null);
    this.request = this.api
      .get(id)
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (item) => this.instrument.set(item),
        error: (error) => this.error.set(apiError(error)),
      });
  }

  show(kind: EditorSection) {
    if (!this.visited().has(kind)) this.visited.update((seen) => new Set([...seen, kind]));
    this.active.set(kind);
  }
}
