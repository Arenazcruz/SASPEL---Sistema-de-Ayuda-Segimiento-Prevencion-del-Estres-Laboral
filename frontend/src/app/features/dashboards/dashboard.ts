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
  readonly sections = [
    { title: 'Evaluación y seguimiento', tasks: [
      {label:'Mis resultados',path:'resultados',icon:'file-check'},
      {label:'Mi evolución del estrés',path:'evolucion',icon:'chart-line'},
      {label:'Mis citas',path:'citas',icon:'calendar'}
    ]},
    { title:'Mi bienestar diario', tasks:[
      {label:'Mi estado de ánimo',path:'animo',icon:'heart'},
      {label:'Mis factores psicosociales',path:'factores',icon:'sliders-h'},
      {label:'Mis recomendaciones',path:'recomendaciones',icon:'comments'}
    ]}
  ];
}
