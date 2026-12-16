import { Tag } from 'primeng/tag';
import { Textarea } from 'primeng/textarea';
import { ButtonDirective } from 'primeng/button';
import { EncabezadoModulo } from '../../shared/modulo/encabezado';
import {Component,inject} from '@angular/core';
import {DatePipe} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {NotificacionesViewModel} from './notificaciones.viewmodel';
@Component({
  selector: 'app-notificaciones',
  imports: [Tag, Textarea, ButtonDirective, EncabezadoModulo, DatePipe, FormsModule, RouterLink],
  providers: [NotificacionesViewModel],
  templateUrl: './notificaciones.html',
})
export class NotificacionesComponent {readonly vm=inject(NotificacionesViewModel);}
