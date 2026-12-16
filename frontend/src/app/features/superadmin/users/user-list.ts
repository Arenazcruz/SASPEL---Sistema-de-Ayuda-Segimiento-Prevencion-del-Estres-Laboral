import { Select } from 'primeng/select';
import { DialogoRegistro } from '../../../shared/modulo/dialogo-registro';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { Paginacion } from '../../../shared/modulo/paginacion';
import { TableModule } from 'primeng/table';
import { InputText } from 'primeng/inputtext';
import { ButtonDirective } from 'primeng/button';
/**
 * Pantalla única de usuarios. UserListViewModel carga
 * personas y catálogos; user-list.html presenta búsqueda, paginación y activación.
 */
import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { RoleBadge } from '../shared/role-badge';
import { UserListViewModel } from './user-list.viewmodel';

@Component({
  selector: 'app-user-list',
  imports: [
    Select,
    DialogoRegistro,
    Paginacion,
    TableModule,
    InputText,
    ButtonDirective,
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    RouterOutlet,
    RoleBadge,
  ],
  providers: [UserListViewModel],
  templateUrl: './user-list.html',
  styleUrl: './user-list.scss',
})
export class UserList {
  readonly vm = inject(UserListViewModel);
  readonly roleOptions = [
    { label: 'Todos los roles', value: '' },
    ...(this.vm.context.global
      ? [{ label: 'Administradores y Superadmins', value: 'ADMINISTRADORES' }]
      : []),
    ...this.vm.roles.map(([value, label]) => ({ value, label })),
  ];
  readonly activeOptions = [
    { label: 'Todos', value: '' },
    { label: 'Activo', value: 'true' },
    { label: 'Inactivo', value: 'false' },
  ];
  readonly areaOptions = computed(() => [
    { value: '', label: 'Todas' },
    ...this.vm.areas().map((a) => ({ value: a.id, label: a.nombre })),
  ]);
  readonly cargoOptions = computed(() => [
    { value: '', label: 'Todos' },
    ...this.vm.cargos().map((c) => ({ value: c.id, label: c.nombre })),
  ]);
  readonly base = this.vm.panel + '/personas';
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly dialogOpen = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(() => !!this.route.firstChild),
    ),
    { initialValue: !!this.route.firstChild },
  );
  private readonly content = signal<{
    vm?: { saving?: () => boolean; busy?: () => boolean };
  } | null>(null);
  readonly dialogBusy = computed(
    () => !!(this.content()?.vm?.saving?.() || this.content()?.vm?.busy?.()),
  );
  onActivate(content: unknown) {
    this.content.set(content as ReturnType<typeof this.content>);
  }
  closeDialog() {
    if (!this.dialogBusy())
      void this.router.navigate([this.base], { queryParamsHandling: 'preserve' });
  }
  onDeactivate() {
    this.content.set(null);
    queueMicrotask(() => {
      if (this.router.url.split('?')[0] === this.base) this.vm.reload();
    });
  }
}
