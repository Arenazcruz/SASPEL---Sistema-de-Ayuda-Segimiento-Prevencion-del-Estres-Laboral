import { Tag } from 'primeng/tag';
import { InputText } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { ButtonDirective } from 'primeng/button';
import { EncabezadoModulo } from '../../shared/modulo/encabezado';
import {Component,inject} from '@angular/core';
import {DatePipe} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {CitasViewModel} from './citas.viewmodel';
@Component({
  selector: 'app-citas',
  imports: [Tag, InputText, Textarea, ButtonDirective, EncabezadoModulo, FormsModule, RouterLink, DatePipe],
  providers: [CitasViewModel],
  templateUrl: './citas.html',
})
export class Citas {readonly vm=inject(CitasViewModel);}
