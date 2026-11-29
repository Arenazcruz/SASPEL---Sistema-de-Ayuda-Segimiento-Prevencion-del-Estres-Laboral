import { Component, input } from '@angular/core';

@Component({
  selector: 'app-encabezado-modulo',
  template: `<div class="module-heading">
    <div class="module-title">
      <img [src]="'assets/iconos/' + icono() + '.png'" alt="" width="54" height="54" />
      <ng-content select="h1" />
    </div>
    <div class="module-return"><ng-content select="a" /></div>
  </div>`,
})
export class EncabezadoModulo {
  readonly icono = input.required<string>();
}
