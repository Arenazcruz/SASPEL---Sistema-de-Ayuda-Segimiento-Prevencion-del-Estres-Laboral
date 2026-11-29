import { InputText } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { ButtonDirective } from 'primeng/button';
import { EncabezadoModulo } from '../../shared/modulo/encabezado';
import {Component,inject} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {CatalogoFactoresViewModel} from './catalogo-factores.viewmodel';
@Component({
  selector: 'app-catalogo-factores',
  imports: [InputText, Textarea, ButtonDirective, EncabezadoModulo, FormsModule, RouterLink],
  providers: [CatalogoFactoresViewModel],
  templateUrl: './catalogo-factores.html',
})
export class CatalogoFactoresComponent {readonly vm=inject(CatalogoFactoresViewModel);}
