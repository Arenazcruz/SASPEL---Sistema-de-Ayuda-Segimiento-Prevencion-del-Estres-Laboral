import {IndicadoresComponent} from '../dashboards/indicadores';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Brand } from '../../shared/brand/brand';
import { MisTrabajadoresViewModel } from './trabajadores.viewmodel';

@Component({
  selector: 'app-psicologo-dashboard',
  imports: [IndicadoresComponent, Brand, RouterLink],
  providers: [MisTrabajadoresViewModel],
  templateUrl: './dashboard.html',
  styleUrl: '../../shared/resultados/consulta.scss',
})
export class PsicologoDashboard {
  readonly vm = inject(MisTrabajadoresViewModel);
}
