import {DestroyRef,inject,Injectable,signal} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {finalize} from 'rxjs';
import {EvolucionService} from './evolucion.service';
import {Evolucion} from './evolucion.models';
import {apiError} from '../superadmin/superadmin.service';
@Injectable()
export class EvolucionViewModel {
 private api=inject(EvolucionService);private destroy=inject(DestroyRef);
 readonly trabajador=inject(ActivatedRoute).snapshot.paramMap.get('trabajadorId');
 readonly datos=signal<Evolucion|null>(null);readonly busy=signal(false);readonly error=signal('');desde='';hasta='';
 readonly tendencias:Record<string,string>={SIN_COMPARACION:'Un resultado: todavía no hay comparación',AUMENTO:'Aumento del puntaje',DISMINUCION:'Disminución del puntaje',SIN_CAMBIO:'Sin cambio de puntaje'};
 constructor(){this.load();}
 load(){if(this.busy())return;if(this.desde&&this.hasta&&this.desde>this.hasta){this.error.set('Revisa el orden de las fechas.');return;}this.busy.set(true);this.datos.set(null);this.error.set('');this.api.consultar(this.trabajador,this.desde,this.hasta).pipe(takeUntilDestroyed(this.destroy),finalize(()=>this.busy.set(false))).subscribe({next:r=>this.datos.set(r),error:e=>this.error.set(apiError(e))});}
}
