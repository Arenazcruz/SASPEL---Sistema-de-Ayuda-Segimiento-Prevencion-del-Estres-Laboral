import { InputText } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { Component, ElementRef, inject, input, output } from '@angular/core';
import { PreguntaEvaluacion, ValorRespuesta } from './evaluacion.models';

/** Presentación de una pregunta sin dependencias de rol, sesión ni servicios. */
@Component({
  imports:[InputText, Textarea],
  selector: 'app-evaluacion-pregunta',
  template: `
    <fieldset
      [disabled]="disabled()"
      [attr.id]="'pregunta-' + pregunta().id"
      [attr.aria-describedby]="pendiente() ? 'pendiente-' + pregunta().id : null"
    >
      <legend>
        {{ pregunta().orden }}. {{ pregunta().texto }}
        @if (pregunta().obligatoria) {
          <span class="required">Obligatoria</span>
        }
      </legend>
      @switch (pregunta().tipo_respuesta) {
        @case ('ESCALA') {
          @for (opcion of pregunta().opciones; track opcion.id) {
            <label class="choice"
              ><input
                type="radio"
                [name]="pregunta().id"
                [checked]="valor() === opcion.id"
                (change)="valorChange.emit(opcion.id)"
              />{{ opcion.etiqueta }}</label
            >
          }
        }
        @case ('TEXTO') {
          <textarea pTextarea
            rows="4"
            maxlength="20000"
            [attr.aria-label]="pregunta().texto"
            [value]="valor() ?? ''"
            (input)="texto($event)"
          ></textarea>
        }
        @case ('NUMERO') {
          <input pInputText
            type="number"
            step="0.0001"
            min="-99999999.9999"
            max="99999999.9999"
            [attr.aria-label]="pregunta().texto"
            [value]="valor() ?? ''"
            (input)="texto($event)"
          />
        }
        @case ('BOOLEANO') {
          <label class="choice"
            ><input
              type="radio"
              [name]="pregunta().id"
              [checked]="valor() === true"
              (change)="valorChange.emit(true)"
            />Sí</label
          >
          <label class="choice"
            ><input
              type="radio"
              [name]="pregunta().id"
              [checked]="valor() === false"
              (change)="valorChange.emit(false)"
            />No</label
          >
        }
      }
      @if (valor() !== null && valor() !== '') {
        <button class="clear" type="button" (click)="valorChange.emit(null)">
          Borrar respuesta
        </button>
      }
      @if (pendiente()) {
        <p class="missing" role="alert" [id]="'pendiente-' + pregunta().id">
          Responde esta pregunta obligatoria.
        </p>
      }
    </fieldset>
  `,
  styles: [
    `
      fieldset {
        min-width: 0; margin: 0 0 var(--space-5); padding: var(--space-3) var(--space-4) var(--space-4);
        border: 1px solid var(--line); border-radius: var(--radius-panel); background: var(--surface);
      }
      legend {
        padding-inline: var(--space-1); font-weight: 650; line-height: 1.5;
        white-space: pre-wrap; overflow-wrap: anywhere;
      }
      .required { display: inline-block; margin-inline-start: var(--space-2); font-size: var(--type-caption); font-weight: 400; color: var(--muted); }
      .choice {
        display: flex; align-items: center; gap: var(--space-3); min-height: var(--control-height);
        padding: var(--space-2) var(--space-3); border-bottom: 1px solid var(--line); cursor: pointer;
        overflow-wrap: anywhere;
      }
      .choice:has(:enabled):hover { background: var(--surface-soft); }
      .choice:has(input:checked) { background: var(--mint); color: var(--forest); font-weight: 650; box-shadow: inset 3px 0 var(--green); }
      .choice:has(:focus-visible) { outline: 2px solid var(--focus); outline-offset: -2px; }
      .choice:has(:disabled) { cursor: not-allowed; color: var(--disabled-text); }
      input[type='radio'] { width: 1.125rem; height: 1.125rem; flex: none; margin: 0; }
      textarea { resize: vertical; }
      .clear {
        min-height: 2rem; margin-top: var(--space-2); padding-inline: var(--space-1);
        background: transparent; border: 0; color: var(--green); text-decoration: underline;
      }
      .clear:enabled:hover { color: var(--action-hover); }
      .clear:disabled { color: var(--disabled-text); }
      .missing { margin: var(--space-3) 0 0; color: var(--danger); font-size: var(--type-label); }
    `,
  ],
})
export class EvaluacionPregunta {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly pregunta = input.required<PreguntaEvaluacion>();
  readonly valor = input<ValorRespuesta>(null);
  readonly disabled = input(false);
  readonly pendiente = input(false);
  readonly valorChange = output<ValorRespuesta>();
  focus(): void {
    this.element.nativeElement
      .querySelector<HTMLElement>('input:not(:disabled), textarea:not(:disabled)')
      ?.focus();
  }
  texto(event: Event): void {
    this.valorChange.emit((event.target as HTMLInputElement).value || null);
  }
}
