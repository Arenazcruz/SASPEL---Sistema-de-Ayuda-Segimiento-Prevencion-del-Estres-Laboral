import { Component, input } from '@angular/core';
import { Brand } from '../brand/brand';

@Component({
  selector: 'app-encabezado-modulo',
  imports: [Brand],
  template: `<header class="module-heading">
    <div class="module-nav"><app-brand /><ng-content select="a" /></div>
    <div class="module-title">
      <img [src]="'assets/iconos/' + icono() + '.png'" alt="" width="54" height="54" />
      <ng-content select="h1" />
    </div>
  </header>`,
})
export class EncabezadoModulo {
  readonly icono = input.required<string>();
}
