import { InputText } from 'primeng/inputtext';
import { ButtonDirective } from 'primeng/button';
import { Component, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { PrimerAccesoPasswordViewModel } from './password.viewmodel';

@Component({
  selector: 'app-primer-acceso-password',
  imports: [InputText, ButtonDirective, ReactiveFormsModule],
  providers: [PrimerAccesoPasswordViewModel],
  templateUrl: './password.html',
  styleUrl: './primer-acceso.scss',
})
export class PrimerAccesoPassword {
  readonly vm = inject(PrimerAccesoPasswordViewModel);
}
