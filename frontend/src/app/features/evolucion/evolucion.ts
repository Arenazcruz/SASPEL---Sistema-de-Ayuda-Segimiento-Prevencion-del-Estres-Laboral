import { EncabezadoModulo } from '../../shared/modulo/encabezado';
import { GraficoEvolucion } from './grafico';
import { DatePicker } from 'primeng/datepicker';
import { Carga } from '../../shared/modulo/carga';
import {Component,inject} from '@angular/core';
import {DatePipe} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {EvolucionViewModel} from './evolucion.viewmodel';
@Component({
  selector: 'app-evolucion',
  imports: [GraficoEvolucion, DatePicker, Carga, EncabezadoModulo, DatePipe, FormsModule, RouterLink],
  providers: [EvolucionViewModel],
  templateUrl: './evolucion.html',
})
export class EvolucionComponent {readonly vm=inject(EvolucionViewModel);}
