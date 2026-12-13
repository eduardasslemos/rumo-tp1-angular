import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Usuario } from '../../../model';

/** Corpo do POST /usuarios (seção 6.1 da documentação). */
export interface NovoUsuario {
  nome: string;
  email: string;
  senha: string;
  cpf: string;
  data_nascimento: string; // AAAA-MM-DD
  telefone: string;
  endereco: {
    cep: string; estado: string; cidade: string; bairro: string;
    rua: string; numero: string; complemento?: string;
  };
}

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/usuarios`;

  /** POST /usuarios — cria a conta. */
  criar(dados: NovoUsuario): Observable<Usuario> {
    return this.http.post<Usuario>(this.base, dados);
  }

  /** GET /usuarios — todos os usuários (painel admin). */
  listar(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(this.base);
  }

  /** GET /usuarios/{id} */
  obter(id: number): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.base}/${id}`);
  }
}
