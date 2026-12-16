import { InputText } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { EncabezadoModulo } from '../../shared/modulo/encabezado';
import { Component, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { GobiernoViewModel } from './gobierno.viewmodel';
import { AuthService } from '../../core/auth/auth.service';
@Component({
  selector: 'app-gobierno',
  imports: [InputText, Textarea, EncabezadoModulo, DatePipe, FormsModule, RouterLink],
  providers: [GobiernoViewModel],
  templateUrl: './gobierno.html',
  styleUrl: './gobierno.scss',
})
export class GobiernoComponent {
  readonly vm = inject(GobiernoViewModel);
  readonly auth = inject(AuthService);
  readonly gruposDeEventos = computed(() => {
    const eventos = this.vm.eventos()?.results ?? [];
    const visibles = 5;
    return eventos.length > visibles
      ? [eventos.slice(0, visibles), eventos.slice(visibles)]
      : [eventos];
  });

  alDesplazar(lista: HTMLElement) {
    if (
      lista.scrollTop > 0 &&
      lista.scrollHeight - lista.clientHeight - lista.scrollTop <= 2 &&
      !this.vm.errorMas()
    ) {
      this.vm.cargarMas();
    }
  }
}
