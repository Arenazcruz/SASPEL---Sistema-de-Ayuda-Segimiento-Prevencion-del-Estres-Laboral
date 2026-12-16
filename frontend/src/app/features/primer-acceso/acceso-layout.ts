import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { Brand } from '../../shared/brand/brand';

@Component({
  selector: 'app-acceso-layout',
  imports: [Brand, RouterOutlet],
  templateUrl: './acceso-layout.html',
  styleUrl: './acceso-layout.scss',
})
export class AccesoLayout {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly passwordStep = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects.split('?')[0].endsWith('/password')),
    ),
    { initialValue: this.router.url.split('?')[0].endsWith('/password') },
  );
}
