import { Component, input, output } from '@angular/core';

/**
 * Faixa de aviso no padrão do protótipo (sucesso, erro ou info).
 * Uso: <app-alerta tipo="erro">Mensagem</app-alerta>
 */
@Component({
  selector: 'app-alerta',
  templateUrl: './alerta.html',
  styleUrl: './alerta.css',
})
export class Alerta {
  tipo = input<'sucesso' | 'erro' | 'info'>('info');
  /** Mostra o botão de fechar e emite (fechar) ao clicar. */
  fechavel = input(false);
  fechar = output<void>();
}
