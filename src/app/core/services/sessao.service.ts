import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, Observable, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { UsuarioService } from '../../features/usuarios/services/usuario.service';
import { Carrinho, Usuario } from '../../model';

const CHAVE_USUARIO = 'rumo_usuario_id';
const CHAVE_CARRINHO = 'rumo_carrinho_id';

function lerNumero(chave: string): number | null {
  try {
    const texto = localStorage.getItem(chave);
    const numero = texto === null ? NaN : Number(texto);
    return Number.isInteger(numero) && numero > 0 ? numero : null;
  } catch {
    return null; // localStorage bloqueado: segue só em memória
  }
}

function gravarNumero(chave: string, valor: number | null): void {
  try {
    if (valor === null) {
      localStorage.removeItem(chave);
    } else {
      localStorage.setItem(chave, String(valor));
    }
  } catch {
    // sem localStorage o app continua funcionando até a página ser recarregada
  }
}

/**
 * "Sessão" do app. A API não tem login, então guardamos só dois números
 * (seção 5 da documentação): o id do usuário atual e o id do carrinho aberto.
 * Nenhuma senha é guardada.
 */
@Injectable({ providedIn: 'root' })
export class SessaoService {
  private usuarioService = inject(UsuarioService);

  private _usuarioId = signal<number>(lerNumero(CHAVE_USUARIO) ?? environment.usuarioIdPadrao);
  private _carrinhoId = signal<number | null>(lerNumero(CHAVE_CARRINHO));
  private _usuario = signal<Usuario | null>(null);
  private _qtdCarrinho = signal(0);

  /** Id do usuário atual (começa em environment.usuarioIdPadrao). */
  readonly usuarioId = this._usuarioId.asReadonly();
  /** Id do carrinho aberto, ou null se ainda não existe. */
  readonly carrinhoId = this._carrinhoId.asReadonly();
  /** Dados do usuário atual (GET /usuarios/{id}) para o header e o perfil. */
  readonly usuario = this._usuario.asReadonly();
  /** Número do botão "Carrinho · N": vem de total_pacotes da API. */
  readonly qtdCarrinho = this._qtdCarrinho.asReadonly();

  readonly primeiroNome = computed(() => this._usuario()?.nome.trim().split(/\s+/)[0] ?? '');

  /** Busca o usuário atual. Se a API responder 404, volta para o usuário padrão. */
  carregarUsuario(): Observable<Usuario> {
    const id = this._usuarioId();
    const padrao = environment.usuarioIdPadrao;

    return this.usuarioService.obter(id).pipe(
      // catchError: se o usuário guardado foi apagado (404), tenta o usuário padrão; outros erros seguem para a tela
      catchError((e: HttpErrorResponse) => {
        if (e.status === 404 && id !== padrao) {
          this.gravarUsuarioId(padrao);
          this.descartarCarrinho(); // o carrinho era do usuário que não existe mais
          return this.usuarioService.obter(padrao);
        }
        return throwError(() => e);
      }),
      // tap: guarda o usuário no signal sem mudar a resposta
      tap((usuario) => this._usuario.set(usuario)),
    );
  }

  /** Depois do cadastro: o id devolvido pela API passa a ser o usuário atual. */
  definirUsuario(usuario: Usuario): void {
    this.gravarUsuarioId(usuario.id);
    this._usuario.set(usuario);
    this.descartarCarrinho(); // o carrinho antigo era de outro usuário
  }

  /** Guarda o carrinho aberto devolvido pela API (id + contador do header). */
  definirCarrinho(carrinho: Carrinho): void {
    this._carrinhoId.set(carrinho.id);
    gravarNumero(CHAVE_CARRINHO, carrinho.id);
    this._qtdCarrinho.set(carrinho.total_pacotes);
  }

  /** Esquece o carrinho (404, finalizado ou pedido criado). O próximo "Adicionar" cria outro. */
  descartarCarrinho(): void {
    this._carrinhoId.set(null);
    gravarNumero(CHAVE_CARRINHO, null);
    this._qtdCarrinho.set(0);
  }

  private gravarUsuarioId(id: number): void {
    this._usuarioId.set(id);
    gravarNumero(CHAVE_USUARIO, id);
  }
}
