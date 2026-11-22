import { BarraCuenta } from '../../shared/panel/barra-cuenta';
import { CabeceraPanel } from '../../shared/panel/cabecera-panel';
import {IndicadoresComponent} from '../dashboards/indicadores';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Brand } from '../../shared/brand/brand';
import { MisTrabajadoresViewModel } from './trabajadores.viewmodel';

@Component({
  selector: 'app-psicologo-dashboard',
  imports: [BarraCuenta, CabeceraPanel, IndicadoresComponent, Brand, RouterLink],
  providers: [MisTrabajadoresViewModel],
  templateUrl: './dashboard.html',
  styleUrl: '../../shared/resultados/consulta.scss',
})
export class PsicologoDashboard {
  readonly vm = inject(MisTrabajadoresViewModel);
}
