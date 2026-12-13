import { CepPipe, CpfPipe } from './cpf-pipe';
import { DataHoraPipe } from './data-hora-pipe';

describe('pipes', () => {
  it('cpf e cep formatam os números que a API devolve sem máscara', () => {
    expect(new CpfPipe().transform('12345678909')).toBe('123.456.789-09');
    expect(new CepPipe().transform('18010000')).toBe('18010-000');
  });

  it('dataHora deixa "AAAA-MM-DD HH:MM:SS" pronto para o DatePipe ler como hora local', () => {
    expect(new DataHoraPipe().transform('2026-06-22 10:15:42')).toBe('2026-06-22T10:15:42');
  });
});
