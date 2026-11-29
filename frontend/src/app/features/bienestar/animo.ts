import { InputText } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { ButtonDirective } from 'primeng/button';
import { EncabezadoModulo } from '../../shared/modulo/encabezado';
import {Component,inject} from '@angular/core';
import {DatePipe} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {AnimoViewModel} from './animo.viewmodel';
@Component({
  selector: 'app-animo',
  imports: [InputText, Textarea, ButtonDirective, EncabezadoModulo, DatePipe, FormsModule, RouterLink],
  providers: [AnimoViewModel],
  templateUrl: './animo.html',
})
export class AnimoComponent {readonly vm=inject(AnimoViewModel);}
