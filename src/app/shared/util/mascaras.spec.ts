import { apenasDigitos, mascaraCep, mascaraCpf, mascaraTelefone } from './mascaras';

describe('máscaras', () => {
  it('apenasDigitos tira tudo que não é número', () => {
    expect(apenasDigitos('123.456.789-09')).toBe('12345678909');
    expect(apenasDigitos(null)).toBe('');
  });

  it('mascaraCpf formata 000.000.000-00 e corta o excesso', () => {
    expect(mascaraCpf('12345678909')).toBe('123.456.789-09');
    expect(mascaraCpf('1234')).toBe('123.4');
    expect(mascaraCpf('123456789099999')).toBe('123.456.789-09');
  });

  it('mascaraTelefone aceita fixo (10) e celular (11 dígitos)', () => {
    expect(mascaraTelefone('1532345678')).toBe('(15) 3234-5678');
    expect(mascaraTelefone('15998123456')).toBe('(15) 99812-3456');
    expect(mascaraTelefone('')).toBe('');
  });

  it('mascaraCep formata 00000-000', () => {
    expect(mascaraCep('18010000')).toBe('18010-000');
    expect(mascaraCep('180')).toBe('180');
  });
});
