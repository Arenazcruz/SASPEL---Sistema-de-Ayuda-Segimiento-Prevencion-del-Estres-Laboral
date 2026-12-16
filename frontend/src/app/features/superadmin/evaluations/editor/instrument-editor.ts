import { Component, computed, inject, viewChildren } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ADMINISTRATION_CONTEXT } from '../../administration-context';
import { InstrumentContent } from '../content/content';
import { EditorSection, InstrumentEditorViewModel } from './instrument-editor.viewmodel';

@Component({
  selector: 'app-instrument-editor',
  imports: [RouterLink, InstrumentContent],
  providers: [InstrumentEditorViewModel],
  templateUrl: './instrument-editor.html',
  styleUrl: './instrument-editor.scss',
})
export class InstrumentEditor {
  readonly vm = inject(InstrumentEditorViewModel);
  readonly catalogPath = inject(ADMINISTRATION_CONTEXT).panel + '/evaluaciones/instrumentos';
  private readonly panels = viewChildren(InstrumentContent);
  readonly writing = computed(() => this.panels().some(({ vm }) => vm.saving() || vm.busy()));

  select(kind: EditorSection) {
    if (this.writing() || kind === this.vm.active()) return;
    if (kind === 'questions') {
      this.panels()
        .find((panel) => panel.section() === kind)
        ?.vm.refreshScales();
    }
    this.vm.show(kind);
  }
}
