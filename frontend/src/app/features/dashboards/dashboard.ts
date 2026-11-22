import {IndicadoresComponent} from './indicadores';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Brand } from '../../shared/brand/brand';
import { DashboardViewModel } from './dashboard.viewmodel';

@Component({
  selector: 'app-dashboard',
  imports: [IndicadoresComponent, RouterLink, Brand],
  providers: [DashboardViewModel],
  templateUrl: './dashboard.html',
})
export class Dashboard {
  readonly vm = inject(DashboardViewModel);
}
