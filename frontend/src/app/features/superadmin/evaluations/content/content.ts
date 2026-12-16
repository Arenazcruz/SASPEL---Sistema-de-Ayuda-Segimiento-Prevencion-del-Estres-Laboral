import { DialogoRegistro } from '../../../../shared/modulo/dialogo-registro';
import { Paginacion } from '../../../../shared/modulo/paginacion';
import { TableModule } from 'primeng/table';
import { InputText } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { ButtonDirective } from 'primeng/button';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  OnChanges,
  OnInit,
  viewChild,
} from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { InstrumentContentViewModel } from './content.viewmodel';
import { Instrument } from '../instruments/instruments.models';
import { ContentKind } from './content.models';

@Component({
  selector: 'app-instrument-content',
  imports: [
    DialogoRegistro,
    Paginacion,
    TableModule,
    InputText,
    Textarea,
    ButtonDirective,
    DatePipe,
    NgTemplateOutlet,
    ReactiveFormsModule,
  ],
  providers: [InstrumentContentViewModel],
  templateUrl: './content.html',
  styleUrls: ['../instruments/instruments.scss', './content.scss'],
})
export class InstrumentContent implements OnInit, OnChanges {
  readonly vm = inject(InstrumentContentViewModel);
  readonly instrument = input<Instrument>();
  readonly section = input<ContentKind>();
  readonly preferredScale = input<string | null>(null);
  readonly scaleChosen = outputFromObservable(this.vm.scaleChosen);
  readonly listLocked = computed(
    () => this.vm.busy() || this.vm.saving() || (!!this.instrument() && !!this.vm.mode()),
  );
  private readonly inlineForm = viewChild<ElementRef<HTMLElement>>('inlineForm');
  private readonly actions = viewChild<ElementRef<HTMLElement>>('actions');
  private lastFormFocus = 0;

  constructor() {
    afterRenderEffect(() => {
      if (!this.instrument()) return;
      const request = this.vm.focusRequest();
      const host = this.inlineForm()?.nativeElement;
      if (!host) {
        const actions = this.actions()?.nativeElement;
        if (this.lastFormFocus && actions && !actions.closest('[hidden]') && !this.vm.loading()) {
          this.lastFormFocus = 0;
          actions.querySelector<HTMLButtonElement>('button:enabled')?.focus();
        }
        return;
      }
      if (host.closest('[hidden]') || this.vm.detailLoading() || request === this.lastFormFocus)
        return;
      this.lastFormFocus = request;
      host.querySelector<HTMLElement>('textarea, input, select, button')?.focus();
    });
  }
  ngOnInit() {
    this.vm.start(this.section(), this.instrument());
  }
  ngOnChanges() {
    this.vm.preferScale(this.preferredScale());
  }
  close() {
    this.vm.close();
  }
}
