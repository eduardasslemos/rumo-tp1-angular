import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

/** Campos da resposta do ViaCEP que usamos. Quando o CEP não existe vem { "erro": true }. */
export interface RespostaViaCep {
  erro?: boolean | string;
  logradouro: string;
  bairro: string;
  localidade: string; // cidade
  uf: string;
}

/**
 * Botão "Buscar CEP" do cadastro. A API da loja não tem esse recurso (seção 9 da documentação),
 * então o Angular consulta direto o serviço público ViaCEP.
 */
@Injectable({ providedIn: 'root' })
export class CepService {
  private http = inject(HttpClient);

  buscar(cep: string): Observable<RespostaViaCep> {
    return this.http.get<RespostaViaCep>(`${environment.viaCepUrl}/${cep}/json/`);
  }
}
