/**
 * Marco del panel con sidebar, cabecera e identidad de AuthService. Controla expansión de
 * grupos, modo compacto y menú móvil; enlaces en superadmin-layout.html y estilos en
 * superadmin-layout.scss. El contenido se monta en RouterOutlet.
 */
import { afterNextRender, Component, ElementRef, inject, Injector, signal, viewChild } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import {ADMINISTRATION_CONTEXT} from '../administration-context';
import { Brand } from '../../../shared/brand/brand';

// Personas reúne el listado unificado de usuarios y las asignaciones profesionales.
export const PERSON_LINKS = [
  ['Usuarios', 'personas'],
  ['Asignaciones profesionales', 'personas/asignaciones-profesionales'],
];

@Component({
  selector: 'app-superadmin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Brand],
  host: { '(window:resize)': 'adaptMenu()' },
  templateUrl: './superadmin-layout.html',
  styleUrl: './superadmin-layout.scss',
})
export class SuperadminLayout {
  readonly auth = inject(AuthService);
  readonly collapsed = signal(false);
  readonly mobileOpen = signal(false);
  readonly peopleOpen = signal(true);
  readonly institutionOpen = signal(true);
  readonly evaluationsOpen = signal(true);
  readonly links = PERSON_LINKS;
  readonly context = inject(ADMINISTRATION_CONTEXT);
  readonly base = this.context.panel;

  private readonly injector = inject(Injector);
  private readonly drawerClose = viewChild.required<ElementRef<HTMLButtonElement>>('drawerClose');
  private readonly mobileToggle = viewChild.required<ElementRef<HTMLButtonElement>>('mobileToggle');
  private readonly desktopToggle = viewChild.required<ElementRef<HTMLButtonElement>>('desktopToggle');
  private readonly mainContent = viewChild.required<ElementRef<HTMLElement>>('mainContent');

  openMenu(): void {
    this.mobileOpen.set(true);
    afterNextRender(() => this.drawerClose().nativeElement.focus(), { injector: this.injector });
  }

  closeMenu(target: 'trigger' | 'main' = 'trigger'): void {
    if (!this.mobileOpen()) return;
    this.mobileOpen.set(false);
    afterNextRender(() => {
      const trigger = this.mobileToggle().nativeElement;
      const menuButton = trigger.getClientRects().length ? trigger : this.desktopToggle().nativeElement;
      (target === 'main' ? this.mainContent().nativeElement : menuButton).focus();
    }, { injector: this.injector });
  }

  adaptMenu(): void {
    if (window.innerWidth > 900 && this.mobileOpen()) this.closeMenu();
  }

  keepMenuFocus(event: KeyboardEvent): void {
    if (!this.mobileOpen() || event.key !== 'Tab') return;
    const menu = event.currentTarget as HTMLElement;
    const controls = menu.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)');
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey ? event.target === first : event.target === last) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }
}
