import { Component, input, output } from '@angular/core';
import { Paginator } from 'primeng/paginator';

@Component({
  selector: 'app-paginacion',
  imports: [Paginator],
  template: `<div class="record-pages" [inert]="busy()">
    <span>{{ total() }} {{ noun() }} · Página {{ page() }}</span>
    <p-paginator
      [first]="(page() - 1) * size()"
      [rows]="size()"
      [totalRecords]="total()"
      [pageLinkSize]="3"
      [showFirstLastIcon]="false"
      (onPageChange)="navigate(($event.page ?? 0) + 1)"
    />
  </div>`,
})
export class Paginacion {
  readonly page = input.required<number>();
  readonly size = input.required<number>();
  readonly total = input.required<number>();
  readonly noun = input('registros');
  readonly busy = input(false);
  readonly changePage = output<number>();
  navigate(page: number) {
    if (!this.busy() && page !== this.page()) this.changePage.emit(page);
  }
}
