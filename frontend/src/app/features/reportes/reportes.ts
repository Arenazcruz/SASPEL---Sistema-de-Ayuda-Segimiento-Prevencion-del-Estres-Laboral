import { EncabezadoModulo } from '../../shared/modulo/encabezado';
import {Component,inject} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {ReportesViewModel} from './reportes.viewmodel';
@Component({
  selector: 'app-reportes',
  imports: [EncabezadoModulo, FormsModule, RouterLink],
  providers: [ReportesViewModel],
  templateUrl: './reportes.html',
})
export class ReportesComponent {readonly vm=inject(ReportesViewModel);}
