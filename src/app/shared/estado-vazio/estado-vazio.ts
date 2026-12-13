import { Component, input } from '@angular/core';

/** Bloco para "nada por aqui": título, texto e, por <ng-content>, um botão de ação. */
@Component({
  selector: 'app-estado-vazio',
  template: `
    <div class="vazio cartao">
      <h2>{{ titulo() }}</h2>
      @if (texto()) {
        <p>{{ texto() }}</p>
      }
      <ng-content />
    </div>
  `,
  styles: `
    .vazio { text-align: center; padding: 56px 24px; }
    .vazio h2 { font-size: 1.6rem; margin: 0 0 8px; }
    .vazio p { color: var(--tinta-suave); margin: 0 auto 22px; max-width: 46ch; }
  `,
})
export class EstadoVazio {
  titulo = input.required<string>();
  texto = input('');
}
