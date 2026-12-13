import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { mensagemErro } from '../../../core/services/erro-api';
import { SessaoService } from '../../../core/services/sessao.service';
import { ItemPedido, PacoteResumo, Pedido } from '../../../model';
import { Alerta } from '../../../shared/alerta/alerta';
import { FotoReserva } from '../../../shared/diretiva-foto-reserva';
import { EstadoVazio } from '../../../shared/estado-vazio/estado-vazio';
import { DataHoraPipe } from '../../../shared/pipes/data-hora-pipe';
import { diasAte, hojeIso } from '../../../shared/util/datas';
import { FOTO_RESERVA } from '../../../shared/util/rotulos';
import { PacoteService } from '../../pacotes/services/pacote.service';
import { PedidoService } from '../services/pedido.service';

/** Minhas viagens (página 4 do protótipo): GET /usuarios/{id}/pedidos. */
@Component({
  selector: 'app-minhas-viagens',
  imports: [RouterLink, CurrencyPipe, DatePipe, DataHoraPipe, Alerta, EstadoVazio, FotoReserva],
  templateUrl: './minhas-viagens.html',
  styleUrl: './minhas-viagens.css',
})
export class MinhasViagens implements OnInit {
  private router = inject(Router);
  private sessao = inject(SessaoService);
  private pedidoService = inject(PedidoService);
  private pacoteService = inject(PacoteService);

  pedidos = signal<Pedido[]>([]);
  /** Catálogo, usado só para achar foto e cidade de saída pelo nome do destino. */
  private catalogo = signal<PacoteResumo[]>([]);
  carregando = signal(true);
  erro = signal<string | null>(null);

  private pacoteDe(destino: string): PacoteResumo | undefined {
    return this.catalogo().find((p) => p.destino === destino);
  }

  /** Os itens do pedido não têm foto: usa a foto_capa do pacote com o mesmo destino. */
  private fotoDe(destino: string): string {
    return this.pacoteDe(destino)?.foto_capa ?? FOTO_RESERVA;
  }

  /** "Sua próxima viagem": a menor data_saida de hoje em diante entre os itens de todos os pedidos. */
  proxima = computed(() => {
    const hoje = hojeIso();
    let item: ItemPedido | null = null;
    let pedidoId = 0;

    // percorre todos os itens de todos os pedidos e guarda o de data mais próxima
    // (datas "AAAA-MM-DD" podem ser comparadas como texto)
    for (const pedido of this.pedidos()) {
      if (pedido.cancelado_em) {
        continue;
      }
      for (const atual of pedido.itens) {
        const ehFuturo = atual.data_saida >= hoje;
        if (ehFuturo && (item === null || atual.data_saida < item.data_saida)) {
          item = atual;
          pedidoId = pedido.id;
        }
      }
    }

    if (item === null) {
      return null;
    }
    return {
      pedidoId,
      destino: item.destino,
      dataSaida: item.data_saida,
      viajantes: item.viajantes,
      dias: diasAte(item.data_saida), // data local montada com ano, mês e dia
      cidade: this.pacoteDe(item.destino)?.cidade_saida ?? '',
      foto: this.fotoDe(item.destino),
    };
  });

  /** Linhas da tabela: destinos unidos com " + " e o intervalo da viagem. */
  linhas = computed(() =>
    this.pedidos().map((pedido) => {
      const saidas = pedido.itens.map((i) => i.data_saida).sort();
      const retornos = pedido.itens.map((i) => i.data_retorno).sort();
      return {
        pedido,
        pacote: pedido.itens.map((i) => i.destino).join(' + '),
        inicio: saidas[0] ?? null,
        fim: retornos[retornos.length - 1] ?? null,
        foto: this.fotoDe(pedido.itens[0]?.destino ?? ''),
      };
    }),
  );

  ngOnInit(): void {
    // 1) confere o usuário atual (se ele não existe mais, a sessão volta ao usuário padrão)
    //    e só então busca os pedidos dele
    this.sessao.carregarUsuario().subscribe({
      next: (usuario) => this.carregarPedidos(usuario.id),
      error: (e) => this.mostrarErro(e),
    });

    // 2) catálogo, só para achar foto e cidade de saída de cada destino
    this.pacoteService.listar().subscribe({
      next: (catalogo) => this.catalogo.set(catalogo),
      error: () => {}, // sem catálogo a tela usa a foto reserva
    });
  }

  /** Histórico de pedidos: GET /usuarios/{id}/pedidos. */
  private carregarPedidos(usuarioId: number): void {
    this.pedidoService.listarDoUsuario(usuarioId).subscribe({
      next: (pedidos) => {
        this.pedidos.set(pedidos);
        this.carregando.set(false);
      },
      error: (e) => this.mostrarErro(e),
    });
  }

  private mostrarErro(e: unknown): void {
    this.erro.set(mensagemErro(e, 'Não foi possível carregar suas viagens.'));
    this.carregando.set(false);
  }

  abrir(pedido: Pedido): void {
    this.router.navigate(['/pedidos', pedido.id]);
  }
}
