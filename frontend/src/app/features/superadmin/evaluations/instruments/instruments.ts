import { DialogoRegistro } from '../../../../shared/modulo/dialogo-registro';
import { Paginacion } from '../../../../shared/modulo/paginacion';
import { TableModule } from 'primeng/table';
import { InputText } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { ButtonDirective } from 'primeng/button';
import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { InstrumentsViewModel } from './instruments.viewmodel';

@Component({
  selector: 'app-instruments',
  imports: [DialogoRegistro, Paginacion, TableModule, InputText, Textarea, ButtonDirective, DatePipe, ReactiveFormsModule],
  providers: [InstrumentsViewModel],
  templateUrl: './instruments.html',
  styleUrl: './instruments.scss',
})
export class Instruments {
  readonly vm = inject(InstrumentsViewModel);
  close() { this.vm.close(); }
}
