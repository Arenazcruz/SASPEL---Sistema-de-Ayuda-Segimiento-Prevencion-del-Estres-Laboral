import { InputText } from 'primeng/inputtext';
import { EncabezadoModulo } from '../../shared/modulo/encabezado';
import {Component,inject} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {PerfilViewModel} from './perfil.viewmodel';
import {AuthService} from '../../core/auth/auth.service';
@Component({
  selector: 'app-perfil',
  imports: [InputText, EncabezadoModulo, FormsModule, RouterLink],
  providers: [PerfilViewModel],
  templateUrl: './perfil.html',
})
export class PerfilComponent {readonly vm=inject(PerfilViewModel);readonly auth=inject(AuthService);}
