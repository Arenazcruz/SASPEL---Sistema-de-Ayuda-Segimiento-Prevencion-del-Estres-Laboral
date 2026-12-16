import { Component, input } from '@angular/core';

@Component({
  selector: 'app-cabecera-panel',
  template: `<section class="role-banner">
    <div class="hero-text"><ng-content /></div>
    <div class="hero-photo"><img [src]="'assets/bienestar/' + foto() + '.webp'" alt="" /></div>
  </section>`,
})
export class CabeceraPanel {
  readonly foto = input.required<string>();
}
