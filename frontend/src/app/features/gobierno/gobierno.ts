import { InputText } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { EncabezadoModulo } from '../../shared/modulo/encabezado';
import {Component,inject} from '@angular/core';
import {DatePipe} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {GobiernoViewModel} from './gobierno.viewmodel';
import {AuthService} from '../../core/auth/auth.service';
@Component({
  selector: 'app-gobierno',
  imports: [InputText, Textarea, EncabezadoModulo, DatePipe, FormsModule, RouterLink],
  providers: [GobiernoViewModel],
  templateUrl: './gobierno.html',
})
export class GobiernoComponent {readonly vm=inject(GobiernoViewModel);readonly auth=inject(AuthService);}
