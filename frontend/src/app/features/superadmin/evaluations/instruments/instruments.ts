import { DialogoRegistro } from '../../../../shared/modulo/dialogo-registro';
import { Paginacion } from '../../../../shared/modulo/paginacion';
import { TableModule } from 'primeng/table';
import { InputText } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { ButtonDirective } from 'primeng/button';
import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ADMINISTRATION_CONTEXT } from '../../administration-context';
import { InstrumentsViewModel } from './instruments.viewmodel';

@Component({
  selector: 'app-instruments',
  imports: [
    DialogoRegistro,
    Paginacion,
    TableModule,
    InputText,
    Textarea,
    ButtonDirective,
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
  ],
  providers: [InstrumentsViewModel],
  templateUrl: './instruments.html',
  styleUrl: './instruments.scss',
})
export class Instruments {
  readonly vm = inject(InstrumentsViewModel);
  private readonly router = inject(Router);
  readonly catalogPath = inject(ADMINISTRATION_CONTEXT).panel + '/evaluaciones/instrumentos';
  save() {
    if (this.vm.mode() === 'create') {
      this.vm.save((item) => void this.router.navigate([this.catalogPath, item.id, 'configurar']));
    } else {
      this.vm.save();
    }
  }
  close() {
    this.vm.close();
  }
}
