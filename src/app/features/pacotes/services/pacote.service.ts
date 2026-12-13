import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Categoria, PacoteDetalhe, PacoteResumo } from '../../../model';

/** Filtros aceitos pelo GET /pacotes (tabela da seção 4 da documentação). */
export type FiltrosPacotes = Record<string, string | number | null | undefined>;

/** Corpo do POST /pacotes (seção 6.2 da documentação). */
export interface NovoPacote {
  destino: string;
  estado_pais: string;
  categoria: Categoria;
  dias: number;
  noites: number;
  cidade_saida: string;
  hospedagem: string;
  descricao?: string;
  preco_pessoa: number;
  inclui_aereo: boolean;
  inclui_hospedagem: boolean;
  inclui_cafe: boolean;
  inclui_traslado: boolean;
  inclui_passeios: boolean;
  inclui_seguro: boolean;
  ativo: boolean;
  saidas: { data_saida: string; vagas: number }[];
  roteiro: { titulo: string; descricao?: string }[];
  fotos: string[];
}

@Injectable({ providedIn: 'root' })
export class PacoteService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/pacotes`;

  /** GET /pacotes — catálogo. Filtros vazios não são enviados. */
  listar(filtros: FiltrosPacotes = {}): Observable<PacoteResumo[]> {
    let params = new HttpParams();
    for (const [chave, valor] of Object.entries(filtros)) {
      if (valor !== undefined && valor !== null && valor !== '') {
        params = params.set(chave, String(valor));
      }
    }
    return this.http.get<PacoteResumo[]>(this.base, { params });
  }

  /** GET /pacotes/{id} */
  detalhar(id: number): Observable<PacoteDetalhe> {
    return this.http.get<PacoteDetalhe>(`${this.base}/${id}`);
  }

  /** POST /pacotes — cadastro do painel admin. */
  criar(dados: NovoPacote): Observable<PacoteDetalhe> {
    return this.http.post<PacoteDetalhe>(this.base, dados);
  }
}
