import { InputText } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { ButtonDirective } from 'primeng/button';
import { EncabezadoModulo } from '../../../shared/modulo/encabezado';
import {Component,inject} from '@angular/core';
import {DatePipe} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {SeguimientoViewModel} from './seguimiento.viewmodel';
@Component({
  selector: 'app-seguimiento',
  imports: [InputText, Textarea, ButtonDirective, EncabezadoModulo, DatePipe, FormsModule, RouterLink],
  providers: [SeguimientoViewModel],
  templateUrl: './seguimiento.html',
})
export class SeguimientoComponent {readonly vm=inject(SeguimientoViewModel);}
