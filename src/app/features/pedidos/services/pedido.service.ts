import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SessaoService } from '../../../core/services/sessao.service';
import { Pedido, Previa } from '../../../model';

@Injectable({ providedIn: 'root' })
export class PedidoService {
  private http = inject(HttpClient);
  private sessao = inject(SessaoService);
  private base = environment.apiUrl;

  /** GET /pedidos/previa/{carrinhoId} — só consulta: diz se ainda dá para comprar. */
  previa(carrinhoId: number): Observable<Previa> {
    return this.http.get<Previa>(`${this.base}/pedidos/previa/${carrinhoId}`);
  }

  /** POST /pedidos — fecha a compra. Com sucesso, o carrinhoId guardado é apagado. */
  finalizar(carrinhoId: number): Observable<Pedido> {
    return this.http
      .post<Pedido>(`${this.base}/pedidos`, { carrinho_id: carrinhoId })
      .pipe(tap(() => this.sessao.descartarCarrinho())); // pedido criado: o carrinho acabou (seção 5)
  }

  /** GET /pedidos/{id} */
  obter(id: number): Observable<Pedido> {
    return this.http.get<Pedido>(`${this.base}/pedidos/${id}`);
  }

  /** GET /usuarios/{id}/pedidos — histórico, do mais recente para o mais antigo. */
  listarDoUsuario(usuarioId: number): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(`${this.base}/usuarios/${usuarioId}/pedidos`);
  }
}
