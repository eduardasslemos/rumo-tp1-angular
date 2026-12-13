import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { mensagemErro } from '../../../core/services/erro-api';
import { Pedido, Usuario } from '../../../model';
import { Alerta } from '../../../shared/alerta/alerta';
import { DataHoraPipe } from '../../../shared/pipes/data-hora-pipe';
import { dataLocal, hojeLocal } from '../../../shared/util/datas';
import { PedidoService } from '../../pedidos/services/pedido.service';
import { UsuarioService } from '../../usuarios/services/usuario.service';

/** Uma linha da tabela: o pedido, o nome do cliente e os destinos ("Jericoacoara + Gramado"). */
interface LinhaPedido {
  pedido: Pedido;
  cliente: string;
  pacote: string;
}

/**
 * Admin · Pedidos (página 9 do protótipo).
 * A API não tem "todos os pedidos", então a lista é montada assim:
 *   1) GET /usuarios
 *   2) GET /usuarios/{id}/pedidos de cada usuário, todos juntos com forkJoin
 * A busca e o período são filtros feitos aqui no front.
 * Clicar num pedido abre Admin · Cliente (o dono do pedido), sem sair do painel.
 */
@Component({
  selector: 'app-admin-pedidos',
  imports: [FormsModule, RouterLink, CurrencyPipe, DatePipe, DataHoraPipe, Alerta],
  templateUrl: './admin-pedidos.html',
  styleUrl: '../admin.css',
})
export class AdminPedidos implements OnInit {
  private router = inject(Router);
  private usuarioService = inject(UsuarioService);
  private pedidoService = inject(PedidoService);

  readonly periodos = [
    { valor: '7', rotulo: 'Últimos 7 dias' },
    { valor: '30', rotulo: 'Últimos 30 dias' },
    { valor: '90', rotulo: 'Últimos 90 dias' },
    { valor: 'todos', rotulo: 'Todo o período' },
  ];

  linhas = signal<LinhaPedido[]>([]);
  carregando = signal(true);
  erro = signal<string | null>(null);

  busca = signal('');
  periodo = signal('30');

  /** Linhas que passam na busca (código ou cliente) e no período escolhido. */
  filtradas = computed(() => {
    const termo = this.busca().trim().replace('#', '').toLowerCase();

    // data mínima do período (ex.: hoje menos 30 dias)
    let limite: Date | null = null;
    if (this.periodo() !== 'todos') {
      limite = hojeLocal();
      limite.setDate(limite.getDate() - Number(this.periodo()));
    }

    return this.linhas().filter((linha) => {
      const dentroDoPeriodo = limite === null || dataLocal(linha.pedido.criado_em) >= limite;
      const casaComBusca =
        linha.pedido.codigo.toLowerCase().includes(termo) || linha.cliente.toLowerCase().includes(termo);
      return dentroDoPeriodo && casaComBusca;
    });
  });

  ngOnInit(): void {
    // 1) todos os usuários
    this.usuarioService.listar().subscribe({
      next: (usuarios) => this.carregarPedidos(usuarios),
      error: (e) => this.mostrarErro(e),
    });
  }

  /** 2) os pedidos de cada usuário. O forkJoin espera todas as respostas e entrega uma lista por usuário. */
  private carregarPedidos(usuarios: Usuario[]): void {
    if (usuarios.length === 0) {
      this.carregando.set(false);
      return;
    }

    const pedidosDeCadaUsuario = usuarios.map((u) => this.pedidoService.listarDoUsuario(u.id));

    forkJoin(pedidosDeCadaUsuario).subscribe({
      next: (listas) => {
        const linhas: LinhaPedido[] = [];
        listas.forEach((pedidos, i) => {
          for (const pedido of pedidos) {
            linhas.push({
              pedido,
              cliente: usuarios[i].nome,
              pacote: pedido.itens.map((item) => item.destino).join(' + '),
            });
          }
        });
        // do mais recente para o mais antigo (o id do pedido cresce a cada compra)
        linhas.sort((a, b) => b.pedido.id - a.pedido.id);
        this.linhas.set(linhas);
        this.carregando.set(false);
      },
      error: (e) => this.mostrarErro(e),
    });
  }

  private mostrarErro(e: unknown): void {
    this.erro.set(mensagemErro(e, 'Não foi possível carregar os pedidos.'));
    this.carregando.set(false);
  }

  /** Clicar no pedido abre o cliente dono dele, sem sair do painel (destacando este pedido). */
  abrir(pedido: Pedido): void {
    this.router.navigate(['/admin/clientes', pedido.usuario_id], { queryParams: { pedido: pedido.id } });
  }
}
