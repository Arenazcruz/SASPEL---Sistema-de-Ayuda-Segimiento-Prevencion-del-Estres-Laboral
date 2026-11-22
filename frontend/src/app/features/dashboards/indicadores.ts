import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { IndicadoresViewModel } from './indicadores.viewmodel';

@Component({
  selector: 'app-indicadores',
  imports: [DatePipe],
  providers: [IndicadoresViewModel],
  templateUrl: './indicadores.html',
  styleUrl: './indicadores.scss',
})
export class IndicadoresComponent {
  readonly vm = inject(IndicadoresViewModel);
}
