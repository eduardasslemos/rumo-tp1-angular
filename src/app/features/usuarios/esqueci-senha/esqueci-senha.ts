import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Alerta } from '../../../shared/alerta/alerta';

/** Esqueci minha senha. SÓ FRONT: a API não tem esse recurso; nenhum e-mail é enviado. */
@Component({
  selector: 'app-esqueci-senha',
  imports: [ReactiveFormsModule, RouterLink, Alerta],
  template: `
    <div class="container pagina">
      <section class="cartao caixa" aria-labelledby="t-esqueci">
        <p class="sobrelinha">Recuperar acesso</p>
        <h1 id="t-esqueci">Esqueci minha <span class="destaque">senha</span></h1>
        <p class="suave">Informe o e-mail do seu cadastro para receber as instruções.</p>

        <form class="pilha" [formGroup]="form" (ngSubmit)="enviar()" novalidate>
          @if (mensagem()) {
            <app-alerta tipo="info">{{ mensagem() }}</app-alerta>
          }

          <div class="campo" [class.campo--erro]="invalido()">
            <label for="email">E-mail</label>
            <input id="email" type="email" formControlName="email" autocomplete="email"
              [attr.aria-invalid]="invalido()" aria-describedby="e-email">
            @if (invalido()) { <span id="e-email" class="campo__erro">Informe um e-mail válido.</span> }
          </div>

          <button type="submit" class="btn btn--escuro btn--bloco btn--grande">Enviar instruções</button>
        </form>

        <p class="voltar"><a class="link" routerLink="/entrar">Voltar para Entrar</a></p>
      </section>
    </div>
  `,
  styles: `
    .caixa { max-width: 560px; margin: 24px auto; padding: 48px 44px; }
    h1 { font-size: 2.4rem; margin: 10px 0 12px; }
    .suave { margin-bottom: 28px; }
    .voltar { text-align: center; margin-top: 26px; }
    @media (max-width: 760px) { .caixa { padding: 28px 20px; } }
  `,
})
export class EsqueciSenha {
  private fb = inject(FormBuilder);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  tentouEnviar = signal(false);
  mensagem = signal<string | null>(null);

  invalido(): boolean {
    const controle = this.form.controls.email;
    return controle.invalid && (controle.touched || this.tentouEnviar());
  }

  enviar(): void {
    this.tentouEnviar.set(true);
    this.mensagem.set(null);
    if (this.form.invalid) {
      return;
    }
    this.mensagem.set('Se o e-mail estiver cadastrado, você receberá as instruções (simulação).');
    this.tentouEnviar.set(false);
    this.form.reset();
  }
}
