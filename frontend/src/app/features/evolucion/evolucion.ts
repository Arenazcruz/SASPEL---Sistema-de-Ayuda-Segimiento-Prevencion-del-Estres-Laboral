import { InputText } from 'primeng/inputtext';
import { EncabezadoModulo } from '../../shared/modulo/encabezado';
import {Component,inject} from '@angular/core';
import {DatePipe} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {EvolucionViewModel} from './evolucion.viewmodel';
@Component({
  selector: 'app-evolucion',
  imports: [InputText, EncabezadoModulo, DatePipe, FormsModule, RouterLink],
  providers: [EvolucionViewModel],
  templateUrl: './evolucion.html',
})
export class EvolucionComponent {readonly vm=inject(EvolucionViewModel);}
