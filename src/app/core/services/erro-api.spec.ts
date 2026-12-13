import { HttpErrorResponse } from '@angular/common/http';
import { mensagemErro, MSG_API_FORA } from './erro-api';

describe('mensagemErro', () => {
  it('mostra a mensagem pronta que a API manda em { erro }', () => {
    const e = new HttpErrorResponse({ status: 409, error: { erro: 'Já existe um usuário cadastrado com este e-mail.' } });
    expect(mensagemErro(e)).toBe('Já existe um usuário cadastrado com este e-mail.');
  });

  it('status 0 vira o aviso de API desligada', () => {
    expect(mensagemErro(new HttpErrorResponse({ status: 0 }))).toBe(MSG_API_FORA);
  });

  it('sem mensagem da API usa o texto padrão informado', () => {
    expect(mensagemErro(new HttpErrorResponse({ status: 500, error: null }), 'Falhou.')).toBe('Falhou.');
    expect(mensagemErro(new Error('qualquer'), 'Falhou.')).toBe('Falhou.');
  });
});
