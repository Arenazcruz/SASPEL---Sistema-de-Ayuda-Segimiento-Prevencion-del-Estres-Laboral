import { BarraCuenta } from '../../shared/panel/barra-cuenta';
import { CabeceraPanel } from '../../shared/panel/cabecera-panel';
import {IndicadoresComponent} from './indicadores';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Brand } from '../../shared/brand/brand';
import { DashboardViewModel } from './dashboard.viewmodel';

@Component({
  selector: 'app-dashboard',
  imports: [BarraCuenta, CabeceraPanel, IndicadoresComponent, RouterLink, Brand],
  providers: [DashboardViewModel],
  templateUrl: './dashboard.html',
})
export class Dashboard {
  readonly vm = inject(DashboardViewModel);
}
