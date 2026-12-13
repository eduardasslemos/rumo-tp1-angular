import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { mensagemErro } from '../../../core/services/erro-api';
import { SessaoService } from '../../../core/services/sessao.service';
import { Usuario } from '../../../model';
import { Alerta } from '../../../shared/alerta/alerta';
import { CpfPipe } from '../../../shared/pipes/cpf-pipe';
import { mascaraCep, mascaraTelefone } from '../../../shared/util/mascaras';
import { PedidoService } from '../../pedidos/services/pedido.service';

/**
 * Meu perfil (página 1 do protótipo): só mostra os dados de GET /usuarios/{id}.
 * A API não tem rota para editar usuário nem para trocar senha, então a tela é
 * somente leitura (sem "Salvar alterações" e sem "Alterar senha").
 */
@Component({
  selector: 'app-perfil',
  imports: [RouterLink, Alerta, CpfPipe],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css',
})
export class Perfil implements OnInit {
  private sessao = inject(SessaoService);
  private pedidoService = inject(PedidoService);

  usuario = signal<Usuario | null>(null);
  totalPedidos = signal<number | null>(null);
  carregando = signal(true);
  erro = signal<string | null>(null);

  // funções de máscara usadas no HTML para mostrar telefone e CEP formatados
  readonly mascaraTelefone = mascaraTelefone;
  readonly mascaraCep = mascaraCep;

  ngOnInit(): void {
    this.sessao.carregarUsuario().subscribe({
      next: (usuario) => {
        this.usuario.set(usuario);
        this.carregando.set(false);
        this.carregarTotalPedidos(usuario.id);
      },
      error: (e) => {
        this.erro.set(mensagemErro(e, 'Não foi possível carregar o perfil.'));
        this.carregando.set(false);
      },
    });
  }

  /** "N pedidos" no cartão lateral: tamanho da lista de GET /usuarios/{id}/pedidos. */
  private carregarTotalPedidos(usuarioId: number): void {
    this.pedidoService.listarDoUsuario(usuarioId).subscribe({
      next: (pedidos) => this.totalPedidos.set(pedidos.length),
      error: () => {}, // sem o número, o cartão só mostra "Cliente desde"
    });
  }

  /** Iniciais do avatar: "Mariana Alves" -> "MA". */
  iniciais(): string {
    const partes = (this.usuario()?.nome ?? '').trim().split(' ');
    const primeira = partes[0]?.charAt(0) ?? '';
    const ultima = partes.length > 1 ? partes[partes.length - 1].charAt(0) : '';
    return (primeira + ultima).toUpperCase();
  }

  /** Ano de criado_em ("2026-01-10 09:00:00" -> "2026"). */
  clienteDesde(): string {
    return this.usuario()?.criado_em.slice(0, 4) ?? '';
  }
}
