import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Alerta } from '../../../shared/alerta/alerta';
import { FotoReserva } from '../../../shared/diretiva-foto-reserva';

/**
 * Entrar (página 5 do protótipo). SÓ FRONT: a API não tem login (seção 9 da documentação).
 * A tela valida os campos e avisa que o login está indisponível. Não chama a API,
 * não troca o usuário atual e não guarda a senha em lugar nenhum.
 */
@Component({
  selector: 'app-entrar',
  imports: [ReactiveFormsModule, RouterLink, Alerta, FotoReserva],
  templateUrl: './entrar.html',
  styleUrl: './entrar.css',
})
export class Entrar {
  private fb = inject(FormBuilder);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', [Validators.required]],
  });

  tentouEnviar = signal(false);
  mensagem = signal<string | null>(null);

  invalido(campo: 'email' | 'senha'): boolean {
    const controle = this.form.controls[campo];
    return controle.invalid && (controle.touched || this.tentouEnviar());
  }

  entrar(): void {
    this.tentouEnviar.set(true);
    this.mensagem.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.mensagem.set('Login indisponível: a API ainda não tem autenticação.');
    this.form.controls.senha.reset('');
    this.tentouEnviar.set(false);
  }
}
