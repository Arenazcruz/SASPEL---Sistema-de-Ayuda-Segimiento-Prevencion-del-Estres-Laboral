import { ButtonDirective } from 'primeng/button';
import { CabeceraPanel } from '../../shared/panel/cabecera-panel';
import {IndicadoresComponent} from '../dashboards/indicadores';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MisTrabajadoresViewModel } from './trabajadores.viewmodel';

@Component({
  selector: 'app-psicologo-dashboard',
  imports: [ButtonDirective, CabeceraPanel, IndicadoresComponent, RouterLink],
  providers: [MisTrabajadoresViewModel],
  templateUrl: './dashboard.html',
  styleUrl: '../../shared/resultados/consulta.scss',
})
export class PsicologoDashboard {
  readonly vm = inject(MisTrabajadoresViewModel);
}
