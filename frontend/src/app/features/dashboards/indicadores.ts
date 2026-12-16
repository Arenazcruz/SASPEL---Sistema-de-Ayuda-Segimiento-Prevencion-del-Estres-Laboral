import { RouterLink } from '@angular/router';
import { Component, inject, input } from '@angular/core';
import { Carga } from '../../shared/modulo/carga';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { IndicadoresViewModel } from './indicadores.viewmodel';

@Component({
  selector: 'app-indicadores',
  imports: [DatePipe, Carga, RouterLink, NgTemplateOutlet],
  providers: [IndicadoresViewModel],
  templateUrl: './indicadores.html',
  styleUrl: './indicadores.scss',
})
export class IndicadoresComponent {
  readonly titulo = input('Indicadores operativos');
  readonly vm = inject(IndicadoresViewModel);
}
