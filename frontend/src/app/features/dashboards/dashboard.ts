import { CabeceraPanel } from '../../shared/panel/cabecera-panel';
import {IndicadoresComponent} from './indicadores';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardViewModel } from './dashboard.viewmodel';

@Component({
  selector: 'app-dashboard',
  imports: [CabeceraPanel, IndicadoresComponent, RouterLink],
  providers: [DashboardViewModel],
  templateUrl: './dashboard.html',
})
export class Dashboard {
  readonly vm = inject(DashboardViewModel);
}
