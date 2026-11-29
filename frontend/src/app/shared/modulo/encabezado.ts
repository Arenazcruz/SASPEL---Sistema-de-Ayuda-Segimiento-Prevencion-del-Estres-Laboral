import { Component, computed, input } from '@angular/core';
const ICONS:Record<string,string>={agenda:'calendar',aviso:'bell',bienestar:'heart',evolucion:'chart-line',instrumento:'clipboard',personas:'users',registro:'file-edit',seguimiento:'sliders-h'};
@Component({
  selector:'app-encabezado-modulo',
  template:`<div class="module-heading"><div class="module-title"><span class="module-symbol"><i [class]="'pi pi-'+icon()" aria-hidden="true"></i></span><ng-content select="h1"/></div><div class="module-return"><ng-content select="a"/></div></div>`
})
export class EncabezadoModulo{readonly icono=input.required<string>();readonly icon=computed(()=>ICONS[this.icono()]??'folder');}
