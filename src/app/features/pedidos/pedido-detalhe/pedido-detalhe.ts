import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { mensagemErro } from '../../../core/services/erro-api';
import { Pedido } from '../../../model';
import { Alerta } from '../../../shared/alerta/alerta';
import { DataHoraPipe } from '../../../shared/pipes/data-hora-pipe';
import { PedidoService } from '../services/pedido.service';

/** Detalhe do pedido (tela sem layout no protótipo): GET /pedidos/{id}. */
@Component({
  selector: 'app-pedido-detalhe',
  imports: [RouterLink, CurrencyPipe, DatePipe, DataHoraPipe, Alerta],
  templateUrl: './pedido-detalhe.html',
  styleUrl: './pedido-detalhe.css',
})
export class PedidoDetalhe implements OnInit {
  private rota = inject(ActivatedRoute);
  private pedidoService = inject(PedidoService);

  pedido = signal<Pedido | null>(null);
  carregando = signal(true);
  erro = signal<string | null>(null);

  ngOnInit(): void {
    const id = Number(this.rota.snapshot.paramMap.get('id'));
    this.pedidoService.obter(id).subscribe({
      next: (pedido) => {
        this.pedido.set(pedido);
        this.carregando.set(false);
      },
      error: (e) => {
        this.erro.set(mensagemErro(e, 'Não foi possível carregar o pedido.')); // ex.: 404 "Pedido não encontrado."
        this.carregando.set(false);
      },
    });
  }
}
