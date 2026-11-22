import { BarraCuenta } from '../../shared/panel/barra-cuenta';
import { CabeceraPanel } from '../../shared/panel/cabecera-panel';
import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Brand } from '../../shared/brand/brand';
import { NuevoTrabajadorDashboardViewModel } from './dashboard.viewmodel';

@Component({
  selector: 'app-nuevo-trabajador-dashboard',
  imports: [BarraCuenta, CabeceraPanel, Brand, DatePipe],
  providers: [NuevoTrabajadorDashboardViewModel],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class NuevoTrabajadorDashboard {
  readonly vm = inject(NuevoTrabajadorDashboardViewModel);
}
