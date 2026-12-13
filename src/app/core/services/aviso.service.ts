import { Injectable, signal } from '@angular/core';

export type TipoAviso = 'sucesso' | 'erro' | 'info';
export interface Aviso { tipo: TipoAviso; texto: string; }

/**
 * Guarda um aviso para a PRÓXIMA tela (ex.: "Gramado foi adicionado ao carrinho.").
 * A tela de destino chama consumir() ao abrir e mostra o texto numa faixa.
 */
@Injectable({ providedIn: 'root' })
export class AvisoService {
  private _pendente = signal<Aviso | null>(null);

  definir(texto: string, tipo: TipoAviso = 'sucesso'): void {
    this._pendente.set({ tipo, texto });
  }

  consumir(): Aviso | null {
    const aviso = this._pendente();
    this._pendente.set(null);
    return aviso;
  }
}
