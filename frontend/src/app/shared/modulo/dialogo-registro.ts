import { Component, effect, input, output } from '@angular/core';
import { Dialog } from 'primeng/dialog';

@Component({
  selector: 'app-dialogo-registro',
  imports: [Dialog],
  template: `<p-dialog
    [visible]="open()"
    [modal]="true"
    [header]="title()"
    styleClass="record-dialog"
    appendTo="self"
    [draggable]="false"
    [resizable]="false"
    [blockScroll]="true"
    [closeOnEscape]="!busy()"
    [closable]="!busy()"
    [dismissableMask]="false"
    closeAriaLabel="Cerrar modal"
    [style]="{ width: '52rem' }"
    (visibleChange)="requestClose($event)"
    (onHide)="restoreFocus()"
    ><ng-content
  /></p-dialog>`,
})
export class DialogoRegistro {
  readonly open = input.required<boolean>();
  readonly title = input.required<string>();
  readonly busy = input(false);
  readonly dismissed = output<void>();
  private trigger: HTMLElement | null = null;
  constructor() {
    effect(() => {
      if (this.open() && document.activeElement instanceof HTMLElement)
        this.trigger = document.activeElement;
    });
  }
  requestClose(visible: boolean) {
    if (!visible && !this.busy()) this.dismissed.emit();
  }
  restoreFocus() {
    if (!this.open() && this.trigger?.isConnected) this.trigger.focus();
  }
}
