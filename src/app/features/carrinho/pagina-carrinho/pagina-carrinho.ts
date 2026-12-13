import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AvisoService } from '../../../core/services/aviso.service';
import { mensagemErro } from '../../../core/services/erro-api';
import { Carrinho, ItemCarrinho, Previa } from '../../../model';
import { Alerta } from '../../../shared/alerta/alerta';
import { FotoReserva } from '../../../shared/diretiva-foto-reserva';
import { EstadoVazio } from '../../../shared/estado-vazio/estado-vazio';
import { QuantidadeControle } from '../../../shared/quantidade-controle/quantidade-controle';
import { FOTO_RESERVA } from '../../../shared/util/rotulos';
import { PedidoService } from '../../pedidos/services/pedido.service';
import { CarrinhoService } from '../services/carrinho.service';

/**
 * Carrinho (página 7 do protótipo). Itens, subtotais e total vêm sempre da API:
 * − / + fazem PUT, "Remover" faz DELETE e "Finalizar compra" confere a prévia e cria o pedido.
 */
@Component({
  selector: 'app-pagina-carrinho',
  imports: [RouterLink, CurrencyPipe, DatePipe, Alerta, QuantidadeControle, EstadoVazio, FotoReserva],
  templateUrl: './pagina-carrinho.html',
  styleUrl: './pagina-carrinho.css',
})
export class PaginaCarrinho implements OnInit {
  private router = inject(Router);
  private carrinhoService = inject(CarrinhoService);
  private pedidoService = inject(PedidoService);
  private avisoService = inject(AvisoService);

  readonly fotoReserva = FOTO_RESERVA;

  carrinho = signal<Carrinho | null>(null);
  carregando = signal(true);
  erroCarga = signal<string | null>(null);

  aviso = signal(this.avisoService.consumir()); // mensagem deixada pela tela anterior
  erroAcao = signal<string | null>(null);
  /** saida_id do item que está sendo alterado/removido (desabilita os botões dele). */
  ocupado = signal<number | null>(null);
  finalizando = signal(false);
  /** Prévia que voltou com pode_finalizar = false: lista os problemas e marca os itens. */
  previa = signal<Previa | null>(null);

  vazio = computed(() => (this.carrinho()?.itens.length ?? 0) === 0);

  /** "ou 10x de R$ X sem juros": só exibição (a API não trata pagamento). */
  parcela = computed(() => (this.carrinho()?.total ?? 0) / 10);

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.carregando.set(true);
    this.erroCarga.set(null);

    this.carrinhoService.carregarAtual().subscribe({
      next: (carrinho) => {
        this.carrinho.set(carrinho);
        this.carregando.set(false);
      },
      error: (e) => {
        this.erroCarga.set(mensagemErro(e, 'Não foi possível carregar o carrinho.'));
        this.carregando.set(false);
      },
    });
  }

  /** Motivo de um item estar indisponível, segundo a última prévia. */
  problemaDe(item: ItemCarrinho): string | null {
    const naPrevia = this.previa()?.itens.find((i) => i.saida_id === item.saida_id);
    return naPrevia && !naPrevia.disponivel ? (naPrevia.problema ?? 'Indisponível no momento.') : null;
  }

  /** Botões − / +: PUT /carrinhos/{id}/itens/{saidaId}. */
  alterarViajantes(item: ItemCarrinho, viajantes: number): void {
    const carrinho = this.carrinho();
    if (!carrinho || this.ocupado() !== null) {
      return;
    }
    this.iniciarAcao(item.saida_id);

    this.carrinhoService.alterarViajantes(carrinho.id, item.saida_id, viajantes).subscribe({
      next: (atualizado) => this.concluirAcao(atualizado),
      error: (e) => this.falharAcao(e, 'Não foi possível alterar os viajantes.'),
    });
  }

  /** "Remover": DELETE /carrinhos/{id}/itens/{saidaId}. */
  remover(item: ItemCarrinho): void {
    const carrinho = this.carrinho();
    if (!carrinho || this.ocupado() !== null) {
      return;
    }
    this.iniciarAcao(item.saida_id);

    this.carrinhoService.removerItem(carrinho.id, item.saida_id).subscribe({
      next: (atualizado) => {
        this.concluirAcao(atualizado);
        this.aviso.set({ tipo: 'info', texto: `${item.destino} foi removido do carrinho.` });
      },
      error: (e) => this.falharAcao(e, 'Não foi possível remover o item.'),
    });
  }

  /** "Finalizar compra": GET /pedidos/previa/{id} e, se puder, POST /pedidos. */
  finalizar(): void {
    const carrinho = this.carrinho();
    if (!carrinho || this.finalizando()) {
      return;
    }

    this.finalizando.set(true);
    this.erroAcao.set(null);
    this.aviso.set(null);
    this.previa.set(null);

    this.pedidoService.previa(carrinho.id).subscribe({
      next: (previa) => {
        if (!previa.pode_finalizar) {
          this.previa.set(previa);
          this.finalizando.set(false);
          return;
        }
        this.criarPedido(carrinho.id);
      },
      error: (e) => this.falharAcao(e, 'Não foi possível conferir o carrinho.'),
    });
  }

  private criarPedido(carrinhoId: number): void {
    this.pedidoService.finalizar(carrinhoId).subscribe({
      // deu certo: abre a tela "Viagem reservada!" desse pedido
      next: (pedido) => this.router.navigate(['/pedidos', pedido.id, 'confirmado']),
      // 409: as vagas acabaram entre a prévia e o pedido. A mensagem da API diz qual item
      // e o falharAcao relê o carrinho.
      error: (e) => this.falharAcao(e, 'Não foi possível finalizar a compra.'),
    });
  }

  private iniciarAcao(saidaId: number): void {
    this.ocupado.set(saidaId);
    this.erroAcao.set(null);
    this.aviso.set(null);
  }

  private concluirAcao(carrinho: Carrinho): void {
    this.carrinho.set(carrinho);
    this.previa.set(null); // o carrinho mudou: a prévia antiga não vale mais
    this.ocupado.set(null);
  }

  private falharAcao(e: unknown, padrao: string): void {
    this.erroAcao.set(mensagemErro(e, padrao));
    this.ocupado.set(null);
    this.finalizando.set(false);

    // 404 ou 409 indicam que o carrinho mudou (ou já virou pedido em outra aba).
    // Relê da API: carregarAtual() descarta o id se vier 404 ou status 'finalizado' (seção 5).
    if (e instanceof HttpErrorResponse && (e.status === 404 || e.status === 409)) {
      this.carrinhoService.carregarAtual().subscribe({
        next: (carrinho) => this.carrinho.set(carrinho),
        error: () => {}, // a mensagem principal já está na tela
      });
    }
  }
}
