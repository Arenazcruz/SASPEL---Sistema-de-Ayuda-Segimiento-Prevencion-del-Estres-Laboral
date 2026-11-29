import { ButtonDirective } from 'primeng/button';
import { CabeceraPanel } from '../../shared/panel/cabecera-panel';
import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { NuevoTrabajadorDashboardViewModel } from './dashboard.viewmodel';

@Component({
  selector: 'app-nuevo-trabajador-dashboard',
  imports: [ButtonDirective, CabeceraPanel, DatePipe],
  providers: [NuevoTrabajadorDashboardViewModel],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class NuevoTrabajadorDashboard {
  readonly vm = inject(NuevoTrabajadorDashboardViewModel);
}
