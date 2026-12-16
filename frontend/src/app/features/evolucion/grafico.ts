import { Component, computed, input } from '@angular/core';
import { UIChart } from 'primeng/chart';
import type { ChartData, ChartOptions } from 'chart.js';
import { SerieEvolucion } from './evolucion.models';
const shortDate = new Intl.DateTimeFormat('es-BO', {
  day: 'numeric',
  month: 'short',
  year: '2-digit',
});
@Component({
  selector: 'app-grafico-evolucion',
  imports: [UIChart],
  styles: [':host { display: block; min-width: 0; max-width: 100%; overflow: hidden; }'],
  template: `<p-chart
    type="line"
    [data]="data()"
    [options]="options"
    height="14rem"
    [ariaLabel]="'Puntajes en orden temporal de ' + serie().nombre"
  />`,
})
export class GraficoEvolucion {
  readonly serie = input.required<SerieEvolucion>();
  readonly data = computed<ChartData<'line'>>(() => ({
    datasets: [
      {
        label: this.serie().nombre,
        data: this.serie().puntos.map((p) => ({
          x: new Date(p.fecha).getTime(),
          y: Number(p.puntaje),
        })),
        borderColor: '#007534',
        backgroundColor: '#e4f1e8',
        pointBackgroundColor: '#007534',
        pointRadius: 4,
        borderWidth: 2,
        fill: false,
      },
    ],
  }));
  readonly options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    parsing: false,
    scales: {
      x: {
        type: 'linear',
        ticks: { maxTicksLimit: 5, callback: (value) => shortDate.format(Number(value)) },
      },
      y: { ticks: { maxTicksLimit: 5 } },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          title: (items) => (items.length ? shortDate.format(Number(items[0].parsed.x)) : ''),
        },
      },
    },
  };
}
