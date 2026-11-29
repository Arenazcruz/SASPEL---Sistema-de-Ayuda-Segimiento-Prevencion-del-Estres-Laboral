import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ButtonDirective } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { Carga } from '../../shared/modulo/carga';
import { EncabezadoModulo } from '../../shared/modulo/encabezado';
import { Paginacion } from '../../shared/modulo/paginacion';
import { ReportesViewModel } from './reportes.viewmodel';
@Component({selector:'app-reportes',imports:[EncabezadoModulo,FormsModule,RouterLink,ButtonDirective,DatePicker,InputText,Message,Select,TableModule,Carga,Paginacion],providers:[ReportesViewModel],templateUrl:'./reportes.html'})
export class ReportesComponent {
  readonly vm=inject(ReportesViewModel);
  readonly types=[{label:'Usuarios',value:'usuarios'},{label:'Instrumentos',value:'instrumentos'},{label:'Citas',value:'citas'},{label:'Seguimiento',value:'seguimiento'}];
  readonly states=this.options(['ACTIVO','INACTIVO']);
  readonly appointmentStates=this.options(['SOLICITADA','CONFIRMADA','COMPLETADA','CANCELADA','RECHAZADA','REPROGRAMADA']);
  private options(values:string[]){return [{label:'Todos',value:''},...values.map(value=>({value,label:value[0]+value.slice(1).toLowerCase()}))]}
}
