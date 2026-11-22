import { Component } from '@angular/core';

@Component({
  selector: 'app-brand',
  template: `<span class="brand">
    <img src="assets/branding/crecer-ifd.png" alt="CRECER IFD" />
    <span class="wordmark">SASPEL<small>Bienestar laboral</small></span>
  </span>`,
  styles: [`
    :host { display: inline-flex; max-width: 100%; }
    .brand { display: inline-flex; align-items: center; gap: 10px; line-height: 1; }
    img { box-sizing: content-box; width: clamp(75px, 8vw, 102px); height: auto; background: #fff; border-radius: 4px; padding: 4px; }
    .wordmark { border-left: 1px solid currentColor; padding-left: 10px; font-size: clamp(17px, 2vw, 22px); font-weight: 750; letter-spacing: .025em; }
    small { display: block; margin-top: 4px; font-size: 10px; font-weight: 500; letter-spacing: 0; }
  `],
})
export class Brand {}
