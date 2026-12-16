import { InputText } from 'primeng/inputtext';
import { EncabezadoModulo } from '../../shared/modulo/encabezado';
import {Component,inject} from '@angular/core';
import {DatePipe} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {AsignacionesInstrumentoViewModel} from './asignaciones.viewmodel';
@Component({
  selector: 'app-asignaciones-instrumento',
  imports: [InputText, EncabezadoModulo, DatePipe, FormsModule, RouterLink],
  providers: [AsignacionesInstrumentoViewModel],
  templateUrl: './asignaciones.html',
})
export class AsignacionesInstrumentoComponent {readonly vm=inject(AsignacionesInstrumentoViewModel);}
