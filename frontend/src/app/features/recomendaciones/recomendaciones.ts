import { Textarea } from 'primeng/textarea';
import { EncabezadoModulo } from '../../shared/modulo/encabezado';
import {Component,inject} from '@angular/core';
import {DatePipe} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {RecomendacionesViewModel} from './recomendaciones.viewmodel';
@Component({
  selector: 'app-recomendaciones',
  imports: [Textarea, EncabezadoModulo, DatePipe, FormsModule, RouterLink],
  providers: [RecomendacionesViewModel],
  templateUrl: './recomendaciones.html',
})
export class RecomendacionesComponent {readonly vm=inject(RecomendacionesViewModel);}
