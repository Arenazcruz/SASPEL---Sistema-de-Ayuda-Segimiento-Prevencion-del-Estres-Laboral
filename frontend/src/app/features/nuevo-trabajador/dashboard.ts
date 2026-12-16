import { ButtonDirective } from 'primeng/button';
import { Carga } from '../../shared/modulo/carga';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { NuevoTrabajadorDashboardViewModel } from './dashboard.viewmodel';

@Component({
  selector: 'app-nuevo-trabajador-dashboard',
  imports: [RouterLink, ButtonDirective, Carga, DatePipe],
  providers: [NuevoTrabajadorDashboardViewModel],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class NuevoTrabajadorDashboard {
  readonly vm = inject(NuevoTrabajadorDashboardViewModel);
}
