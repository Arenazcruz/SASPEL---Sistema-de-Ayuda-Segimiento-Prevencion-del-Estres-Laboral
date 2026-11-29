import { Component } from '@angular/core';
import { Skeleton } from 'primeng/skeleton';
@Component({
  selector: 'app-carga',
  imports: [Skeleton],
  template: `<div class="loading-block">
    <p role="status"><ng-content /></p>
    <div aria-hidden="true">
      <p-skeleton width="75%" height=".65rem" /><p-skeleton width="45%" height=".65rem" />
    </div>
  </div>`,
})
export class Carga {}
