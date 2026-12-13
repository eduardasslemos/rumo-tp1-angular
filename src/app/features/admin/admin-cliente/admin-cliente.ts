import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { mensagemErro } from '../../../core/services/erro-api';
import { Pedido, Usuario } from '../../../model';
import { Alerta } from '../../../shared/alerta/alerta';
import { CpfPipe } from '../../../shared/pipes/cpf-pipe';
import { DataHoraPipe } from '../../../shared/pipes/data-hora-pipe';
import { mascaraCep, mascaraTelefone } from '../../../shared/util/mascaras';
import { PedidoService } from '../../pedidos/services/pedido.service';
import { UsuarioService } from '../../usuarios/services/usuario.service';

/**
 * Admin · Cliente (tela extra, sem layout no protótipo): o "perfil" de um cliente visto pelo admin.
 * Abre ao clicar num pedido (Admin · Pedidos) ou num cliente (Admin · Clientes).
 *   - dados do cliente:  GET /usuarios/{id}
 *   - pedidos dele:      GET /usuarios/{id}/pedidos
 * Vindo de um pedido, a URL traz ?pedido={id} e essa linha da tabela aparece destacada.
 */
@Component({
  selector: 'app-admin-cliente',
  imports: [RouterLink, CurrencyPipe, DatePipe, DataHoraPipe, CpfPipe, Alerta],
  templateUrl: './admin-cliente.html',
  styleUrls: ['../admin.css', './admin-cliente.css'],
})
export class AdminCliente implements OnInit {
  private rota = inject(ActivatedRoute);
  private usuarioService = inject(UsuarioService);
  private pedidoService = inject(PedidoService);

  cliente = signal<Usuario | null>(null);
  pedidos = signal<Pedido[]>([]);
  carregando = signal(true);
  erro = signal<string | null>(null);

  /** Id do pedido que foi clicado em Admin · Pedidos (0 quando veio de Clientes). */
  pedidoDestacado = 0;

  // funções de máscara usadas no HTML para mostrar telefone e CEP formatados
  readonly mascaraTelefone = mascaraTelefone;
  readonly mascaraCep = mascaraCep;

  ngOnInit(): void {
    const id = Number(this.rota.snapshot.paramMap.get('id'));
    this.pedidoDestacado = Number(this.rota.snapshot.queryParamMap.get('pedido'));

    // 1) dados do cliente
    this.usuarioService.obter(id).subscribe({
      next: (cliente) => {
        this.cliente.set(cliente);
        this.carregando.set(false);
      },
      error: (e) => {
        this.erro.set(mensagemErro(e, 'Não foi possível carregar o cliente.')); // ex.: 404 "Usuário não encontrado."
        this.carregando.set(false);
      },
    });

    // 2) pedidos do cliente, do mais recente para o mais antigo
    this.pedidoService.listarDoUsuario(id).subscribe({
      next: (pedidos) => this.pedidos.set([...pedidos].sort((a, b) => b.id - a.id)),
      error: () => {}, // se falhar, a tabela só fica vazia; o erro principal é o do cliente
    });
  }

  /** "Gramado (07/01) + Lisboa (15/02)": destinos do pedido, com a data de ida. */
  viagens(pedido: Pedido): string {
    return pedido.itens.map((i) => `${i.destino} (${i.data_saida.slice(8, 10)}/${i.data_saida.slice(5, 7)})`).join(' + ');
  }
}
