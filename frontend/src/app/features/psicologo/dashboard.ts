import { ProximasCitas } from '../dashboards/actividad';
import { ButtonDirective } from 'primeng/button';
import { Carga } from '../../shared/modulo/carga';
import {IndicadoresComponent} from '../dashboards/indicadores';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MisTrabajadoresViewModel } from './trabajadores.viewmodel';

@Component({
  selector: 'app-psicologo-dashboard',
  imports: [ProximasCitas, ButtonDirective, Carga, IndicadoresComponent, RouterLink],
  providers: [MisTrabajadoresViewModel],
  templateUrl: './dashboard.html',
})
export class PsicologoDashboard {
  readonly vm = inject(MisTrabajadoresViewModel);
}
