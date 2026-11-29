import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ROLE_DASHBOARDS } from '../../core/auth/auth.models';
import { Menu } from 'primeng/menu';
import { Tooltip } from 'primeng/tooltip';
import { Brand } from '../brand/brand';
import { locationFor, navigation, ROLE_LABEL } from './navigation';

@Component({
  selector: 'app-workspace-layout',
  imports: [RouterOutlet, RouterLink, Brand, Menu, Tooltip],
  host: { '(window:resize)': 'adaptMenu()', 'data-workspace': '' },
  templateUrl: './workspace-layout.html',
})
export class WorkspaceLayout {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly navigations = this.router.events.pipe(
    filter((e): e is NavigationEnd => e instanceof NavigationEnd),
  );
  private readonly url = toSignal(this.navigations.pipe(map((e) => e.urlAfterRedirects)), {
    initialValue: this.router.url,
  });
  readonly role = computed(() => this.auth.user()?.role ?? 'NUEVO_TRABAJADOR');
  readonly base = computed(() => ROLE_DASHBOARDS[this.role()]);
  readonly roleLabel = computed(() => ROLE_LABEL[this.role()]);
  readonly administrative = computed(() => ['ADMIN', 'SUPERADMIN'].includes(this.role()));
  readonly groups = computed(() => navigation(this.role()));
  readonly current = computed(() => locationFor(this.url(), this.role(), this.groups()));
  readonly fullName = computed(() =>
    [this.auth.user()?.first_name, this.auth.user()?.last_name].filter(Boolean).join(' '),
  );
  readonly initials = computed(
    () =>
      [this.auth.user()?.first_name?.[0], this.auth.user()?.last_name?.[0]]
        .filter(Boolean)
        .join('')
        .toUpperCase() || 'S',
  );
  readonly accountItems = [
    { label: 'Ver mi perfil', icon: 'pi pi-user', routerLink: '/dashboard/perfil' },
    { label: 'Cerrar sesión', icon: 'pi pi-sign-out', command: () => this.auth.logout() },
  ];
  readonly collapsed = signal(false);
  readonly mobileOpen = signal(false);
  readonly hiddenGroups = signal<Set<string>>(new Set());
  private readonly drawerClose = viewChild.required<ElementRef<HTMLButtonElement>>('drawerClose');
  private readonly mobileToggle = viewChild.required<ElementRef<HTMLButtonElement>>('mobileToggle');
  private readonly desktopToggle =
    viewChild.required<ElementRef<HTMLButtonElement>>('desktopToggle');
  readonly mainContent = viewChild.required<ElementRef<HTMLElement>>('mainContent');
  constructor() {
    this.navigations.pipe(takeUntilDestroyed()).subscribe(() => this.closeMenu('main'));
  }
  toggleGroup(id: string) {
    this.hiddenGroups.update((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  openMenu() {
    this.mobileOpen.set(true);
    afterNextRender(() => this.drawerClose().nativeElement.focus(), { injector: this.injector });
  }
  closeMenu(target: 'trigger' | 'main' = 'trigger') {
    if (!this.mobileOpen()) return;
    this.mobileOpen.set(false);
    afterNextRender(
      () => {
        const mobile = this.mobileToggle().nativeElement;
        const trigger = mobile.getClientRects().length
          ? mobile
          : this.desktopToggle().nativeElement;
        (target === 'main' ? this.mainContent().nativeElement : trigger).focus();
      },
      { injector: this.injector },
    );
  }
  adaptMenu() {
    if (window.innerWidth > 900 && this.mobileOpen()) this.closeMenu();
  }
  keepMenuFocus(event: KeyboardEvent) {
    if (!this.mobileOpen() || event.key !== 'Tab') return;
    const items = (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>(
      'a[href],button:not(:disabled)',
    );
    const first = items[0],
      last = items[items.length - 1];
    if (event.shiftKey ? event.target === first : event.target === last) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }
}
