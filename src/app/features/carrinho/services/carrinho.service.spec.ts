import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { SessaoService } from '../../../core/services/sessao.service';
import { Carrinho } from '../../../model';
import { CarrinhoService } from './carrinho.service';

const api = environment.apiUrl;

function carrinho(id: number, status: 'aberto' | 'finalizado', totalPacotes = 0): Carrinho {
  return { id, usuario_id: 1, status, criado_em: '2026-12-07 10:00:00', itens: [], total_pacotes: totalPacotes, total_viajantes: 0, total: 0 };
}

/** Fluxo da seção 5 da documentação da API. */
describe('CarrinhoService', () => {
  let http: HttpTestingController;
  let servico: CarrinhoService;
  let sessao: SessaoService;

  function criar(): void {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    servico = TestBed.inject(CarrinhoService);
    sessao = TestBed.inject(SessaoService);
  }

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('no primeiro "Adicionar" cria o carrinho e manda o id da SAÍDA', () => {
    criar();
    let resultado: Carrinho | undefined;
    servico.adicionar(2, 2).subscribe((c) => (resultado = c));

    const criarReq = http.expectOne(`${api}/carrinhos`);
    expect(criarReq.request.method).toBe('POST');
    expect(criarReq.request.body).toEqual({ usuario_id: 1 });
    criarReq.flush(carrinho(5, 'aberto'));

    const itemReq = http.expectOne(`${api}/carrinhos/5/itens`);
    expect(itemReq.request.body).toEqual({ saida_id: 2, viajantes: 2 });
    itemReq.flush(carrinho(5, 'aberto', 1));

    expect(resultado?.id).toBe(5);
    expect(sessao.carrinhoId()).toBe(5);
    expect(sessao.qtdCarrinho()).toBe(1);
  });

  it('reaproveita o carrinho aberto que já existe', () => {
    localStorage.setItem('rumo_carrinho_id', '5');
    criar();
    servico.adicionar(10, 1).subscribe();

    http.expectOne(`${api}/carrinhos/5`).flush(carrinho(5, 'aberto', 1));
    http.expectOne(`${api}/carrinhos/5/itens`).flush(carrinho(5, 'aberto', 2));
    expect(sessao.qtdCarrinho()).toBe(2);
  });

  it('se o carrinho guardado sumiu (404), descarta o id e cria outro', () => {
    localStorage.setItem('rumo_carrinho_id', '5');
    criar();
    servico.adicionar(2, 1).subscribe();

    http.expectOne(`${api}/carrinhos/5`).flush({ erro: 'Carrinho não encontrado.' }, { status: 404, statusText: 'Not Found' });
    http.expectOne(`${api}/carrinhos`).flush(carrinho(6, 'aberto'));
    http.expectOne(`${api}/carrinhos/6/itens`).flush(carrinho(6, 'aberto', 1));
    expect(sessao.carrinhoId()).toBe(6);
  });

  it('se o carrinho guardado está finalizado, descarta o id', () => {
    localStorage.setItem('rumo_carrinho_id', '5');
    criar();
    let atual: Carrinho | null | undefined;
    servico.carregarAtual().subscribe((c) => (atual = c));

    http.expectOne(`${api}/carrinhos/5`).flush(carrinho(5, 'finalizado', 2));
    expect(atual).toBeNull();
    expect(sessao.carrinhoId()).toBeNull();
    expect(localStorage.getItem('rumo_carrinho_id')).toBeNull();
  });

  it('repassa o 409 de vagas para a tela mostrar a mensagem da API', () => {
    localStorage.setItem('rumo_carrinho_id', '5');
    criar();
    let mensagem = '';
    servico.adicionar(8, 4).subscribe({ error: (e) => (mensagem = e.error.erro) });

    http.expectOne(`${api}/carrinhos/5`).flush(carrinho(5, 'aberto'));
    http
      .expectOne(`${api}/carrinhos/5/itens`)
      .flush({ erro: 'Vagas insuficientes para Lisboa e Porto em 26/01/2027.' }, { status: 409, statusText: 'Conflict' });
    expect(mensagem).toContain('Vagas insuficientes');
  });
});
