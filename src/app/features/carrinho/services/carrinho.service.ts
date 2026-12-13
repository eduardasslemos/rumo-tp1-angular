import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SessaoService } from '../../../core/services/sessao.service';
import { Carrinho } from '../../../model';

/**
 * Carrinho guardado na API (seção 5 e 6.3 da documentação).
 * O front só guarda o id do carrinho (SessaoService); itens, subtotais e total vêm sempre da API.
 */
@Injectable({ providedIn: 'root' })
export class CarrinhoService {
  private http = inject(HttpClient);
  private sessao = inject(SessaoService);
  private base = `${environment.apiUrl}/carrinhos`;

  // Operadores do RxJS usados aqui (todos dentro de .pipe(...), que "encaixa" passos na resposta):
  //  - tap: faz algo com a resposta sem mudá-la (aqui: guardar o carrinho na sessão);
  //  - map: transforma a resposta em outro valor;
  //  - catchError: trata um erro HTTP (ex.: 404) em vez de deixá-lo chegar na tela;
  //  - of(valor): cria uma resposta "pronta", sem chamar a API;
  //  - throwError: repassa o erro para a tela tratar;
  //  - switchMap: quando uma resposta chega, faz a próxima chamada.

  // ---- chamadas diretas da API -------------------------------------------------

  /** POST /carrinhos */
  criar(usuarioId: number): Observable<Carrinho> {
    // guarda o id na hora: se o item seguinte der 409, o carrinho criado continua sendo usado
    return this.http
      .post<Carrinho>(this.base, { usuario_id: usuarioId })
      .pipe(tap((carrinho) => this.sessao.definirCarrinho(carrinho)));
  }

  /** GET /carrinhos/{id} */
  obter(id: number): Observable<Carrinho> {
    return this.http.get<Carrinho>(`${this.base}/${id}`);
  }

  /** POST /carrinhos/{id}/itens — saidaId é o id da SAÍDA (data), não do pacote. */
  adicionarItem(carrinhoId: number, saidaId: number, viajantes: number): Observable<Carrinho> {
    return this.http
      .post<Carrinho>(`${this.base}/${carrinhoId}/itens`, { saida_id: saidaId, viajantes })
      .pipe(tap((carrinho) => this.sessao.definirCarrinho(carrinho)));
  }

  /** PUT /carrinhos/{id}/itens/{saidaId} */
  alterarViajantes(carrinhoId: number, saidaId: number, viajantes: number): Observable<Carrinho> {
    return this.http
      .put<Carrinho>(`${this.base}/${carrinhoId}/itens/${saidaId}`, { viajantes })
      .pipe(tap((carrinho) => this.sessao.definirCarrinho(carrinho)));
  }

  /** DELETE /carrinhos/{id}/itens/{saidaId} */
  removerItem(carrinhoId: number, saidaId: number): Observable<Carrinho> {
    return this.http
      .delete<Carrinho>(`${this.base}/${carrinhoId}/itens/${saidaId}`)
      .pipe(tap((carrinho) => this.sessao.definirCarrinho(carrinho)));
  }

  // ---- fluxo da seção 5 --------------------------------------------------------

  /**
   * Carrinho aberto do usuário atual, ou null se não há.
   * Se a API responder 404 ou o carrinho estiver finalizado, o id guardado é descartado.
   */
  carregarAtual(): Observable<Carrinho | null> {
    const id = this.sessao.carrinhoId();
    if (id === null) {
      return of(null);
    }

    return this.obter(id).pipe(
      // carrinho finalizado ou de outro usuário não serve mais: esquece o id e devolve null
      map((carrinho) => {
        if (carrinho.status === 'finalizado' || carrinho.usuario_id !== this.sessao.usuarioId()) {
          this.sessao.descartarCarrinho();
          return null;
        }
        this.sessao.definirCarrinho(carrinho);
        return carrinho;
      }),
      // 404 = o carrinho não existe mais: esquece o id e devolve null; outros erros vão para a tela
      catchError((e: HttpErrorResponse) => {
        if (e.status === 404) {
          this.sessao.descartarCarrinho();
          return of(null);
        }
        return throwError(() => e);
      }),
    );
  }

  /**
   * "Adicionar ao carrinho" (seção 5):
   *  1) procura o carrinho aberto guardado;
   *  2) se não existe, cria um (POST /carrinhos);
   *  3) adiciona a data escolhida (POST /carrinhos/{id}/itens).
   * O switchMap só quer dizer "quando esta resposta chegar, faça a próxima chamada".
   */
  adicionar(saidaId: number, viajantes: number): Observable<Carrinho> {
    return this.carregarAtual().pipe(
      switchMap((atual) => (atual !== null ? of(atual) : this.criar(this.sessao.usuarioId()))),
      switchMap((carrinho) => this.adicionarItem(carrinho.id, saidaId, viajantes)),
    );
  }
}
