import { Component } from '@angular/core';

@Component({
  selector: 'app-welcome-art',
  template: `<figure>
    <img class="office" src="assets/branding/institucion.webp" alt="Edificio de CRECER IFD en La Paz" fetchpriority="high" />
    <img class="wellbeing" src="assets/bienestar/pausa.webp" alt="" />
  </figure>`,
  styleUrl: './welcome-art.scss',
})
export class WelcomeArt {}
