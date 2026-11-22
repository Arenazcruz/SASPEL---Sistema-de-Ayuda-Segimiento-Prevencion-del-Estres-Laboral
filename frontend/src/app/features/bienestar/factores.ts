import { EncabezadoModulo } from '../../shared/modulo/encabezado';
import {Component,inject} from '@angular/core';
import {DatePipe} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {FactoresViewModel} from './factores.viewmodel';
@Component({
  selector: 'app-factores',
  imports: [EncabezadoModulo, DatePipe, FormsModule, RouterLink],
  providers: [FactoresViewModel],
  templateUrl: './factores.html',
})
export class FactoresComponent {readonly vm=inject(FactoresViewModel);}
