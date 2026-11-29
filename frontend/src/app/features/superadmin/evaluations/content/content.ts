import { DialogoRegistro } from '../../../../shared/modulo/dialogo-registro';
import { Paginacion } from '../../../../shared/modulo/paginacion';
import { TableModule } from 'primeng/table';
import { InputText } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { ButtonDirective } from 'primeng/button';
import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { InstrumentContentViewModel } from './content.viewmodel';

@Component({
  selector: 'app-instrument-content',
  imports: [DialogoRegistro, Paginacion, TableModule, InputText, Textarea, ButtonDirective, DatePipe, ReactiveFormsModule],
  providers: [InstrumentContentViewModel],
  templateUrl: './content.html',
  styleUrls: ['../instruments/instruments.scss', './content.scss'],
})
export class InstrumentContent {
  readonly vm = inject(InstrumentContentViewModel);
  close() { this.vm.close(); }
}
