import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Carrinho, Usuario } from '../../model';
import { SessaoService } from './sessao.service';

const api = environment.apiUrl;

function usuario(id: number, nome: string): Usuario {
  return {
    id, nome, email: 'teste@email.com', cpf: '12345678909', data_nascimento: '1990-05-20', telefone: '15998123456',
    endereco: { cep: '18010000', estado: 'SP', cidade: 'Sorocaba', bairro: 'Centro', rua: 'Rua das Flores', numero: '120', complemento: null },
    criado_em: '2026-01-10 09:00:00',
  };
}

function carrinho(id: number, totalPacotes: number): Carrinho {
  return { id, usuario_id: 1, status: 'aberto', criado_em: '2026-12-07 10:00:00', itens: [], total_pacotes: totalPacotes, total_viajantes: 0, total: 0 };
}

describe('SessaoService', () => {
  let http: HttpTestingController;

  function criar(): SessaoService {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(SessaoService);
  }

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('começa no usuário padrão (id 1) e sem carrinho', () => {
    const sessao = criar();
    expect(sessao.usuarioId()).toBe(environment.usuarioIdPadrao);
    expect(sessao.carrinhoId()).toBeNull();
    expect(sessao.qtdCarrinho()).toBe(0);
  });

  it('lê os ids guardados no localStorage', () => {
    localStorage.setItem('rumo_usuario_id', '7');
    localStorage.setItem('rumo_carrinho_id', '12');
    const sessao = criar();
    expect(sessao.usuarioId()).toBe(7);
    expect(sessao.carrinhoId()).toBe(12);
  });

  it('definirUsuario troca o usuário atual e descarta o carrinho antigo', () => {
    localStorage.setItem('rumo_carrinho_id', '12');
    const sessao = criar();
    sessao.definirUsuario(usuario(4, 'Carla Teste'));
    expect(sessao.usuarioId()).toBe(4);
    expect(sessao.primeiroNome()).toBe('Carla');
    expect(sessao.carrinhoId()).toBeNull();
    expect(localStorage.getItem('rumo_usuario_id')).toBe('4');
    expect(localStorage.getItem('rumo_carrinho_id')).toBeNull();
  });

  it('definirCarrinho guarda o id e usa total_pacotes no contador do header', () => {
    const sessao = criar();
    sessao.definirCarrinho(carrinho(9, 2));
    expect(sessao.carrinhoId()).toBe(9);
    expect(sessao.qtdCarrinho()).toBe(2);
    expect(localStorage.getItem('rumo_carrinho_id')).toBe('9');
  });

  it('se GET /usuarios/{id} responder 404, volta para o usuário padrão', () => {
    localStorage.setItem('rumo_usuario_id', '99');
    const sessao = criar();
    let carregado: Usuario | undefined;
    sessao.carregarUsuario().subscribe((u) => (carregado = u));

    http.expectOne(`${api}/usuarios/99`).flush({ erro: 'Usuário não encontrado.' }, { status: 404, statusText: 'Not Found' });
    http.expectOne(`${api}/usuarios/1`).flush(usuario(1, 'Mariana Alves'));

    expect(carregado?.id).toBe(1);
    expect(sessao.usuarioId()).toBe(1);
    expect(sessao.usuario()?.nome).toBe('Mariana Alves');
  });

  it('nunca guarda senha no localStorage', () => {
    const sessao = criar();
    sessao.definirUsuario(usuario(4, 'Carla Teste'));
    sessao.definirCarrinho(carrinho(9, 1));
    expect(Object.keys(localStorage).sort()).toEqual(['rumo_carrinho_id', 'rumo_usuario_id']);
  });
});
