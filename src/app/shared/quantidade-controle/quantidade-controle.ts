import { Component, input, output } from '@angular/core';

/** Contador − N + do protótipo (viajantes). Não faz conta de dinheiro: só emite o novo número. */
@Component({
  selector: 'app-quantidade-controle',
  templateUrl: './quantidade-controle.html',
  styleUrl: './quantidade-controle.css',
})
export class QuantidadeControle {
  valor = input.required<number>();
  min = input(1);
  max = input(99);
  desabilitado = input(false);
  rotulo = input('viajantes');
  mudou = output<number>();

  diminuir(): void {
    if (this.valor() > this.min()) {
      this.mudou.emit(this.valor() - 1);
    }
  }

  aumentar(): void {
    if (this.valor() < this.max()) {
      this.mudou.emit(this.valor() + 1);
    }
  }
}
