import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { mensagemErro } from '../../../core/services/erro-api';
import { SessaoService } from '../../../core/services/sessao.service';
import { Pedido } from '../../../model';
import { Alerta } from '../../../shared/alerta/alerta';
import { DataHoraPipe } from '../../../shared/pipes/data-hora-pipe';
import { PedidoService } from '../services/pedido.service';

/** "Viagem reservada!" (página 8 do protótipo): GET /pedidos/{id} do pedido que acabou de ser criado. */
@Component({
  selector: 'app-pedido-confirmado',
  imports: [RouterLink, CurrencyPipe, DatePipe, DataHoraPipe, Alerta],
  templateUrl: './pedido-confirmado.html',
  styleUrl: './pedido-confirmado.css',
})
export class PedidoConfirmado implements OnInit {
  private rota = inject(ActivatedRoute);
  private pedidoService = inject(PedidoService);
  private sessao = inject(SessaoService);

  pedido = signal<Pedido | null>(null);
  carregando = signal(true);
  erro = signal<string | null>(null);

  /** E-mail só para o texto "O resumo foi enviado para ...". Nenhum e-mail é enviado de verdade. */
  email = computed(() => this.sessao.usuario()?.email ?? 'seu e-mail');

  ngOnInit(): void {
    const id = Number(this.rota.snapshot.paramMap.get('id'));
    this.pedidoService.obter(id).subscribe({
      next: (pedido) => {
        this.pedido.set(pedido);
        this.carregando.set(false);
      },
      error: (e) => {
        this.erro.set(mensagemErro(e, 'Não foi possível carregar o pedido.'));
        this.carregando.set(false);
      },
    });
  }
}
