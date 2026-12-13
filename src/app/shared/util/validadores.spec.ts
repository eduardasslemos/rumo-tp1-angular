import { FormControl } from '@angular/forms';
import { dataFutura, dataNaoFutura, senhaForte, UFS } from './validadores';

describe('validadores (regras da API que o Angular não tem prontas)', () => {
  it('senhaForte exige 8 a 72 caracteres com letras e números', () => {
    expect(senhaForte(new FormControl('senha1234'))).toBeNull();
    expect(senhaForte(new FormControl('somenteletras'))).not.toBeNull();
    expect(senhaForte(new FormControl('12345678'))).not.toBeNull();
    expect(senhaForte(new FormControl('a1'))).not.toBeNull();
    expect(senhaForte(new FormControl(''))).toBeNull(); // vazio fica com o Validators.required
  });

  it('dataNaoFutura e dataFutura comparam com o dia de hoje', () => {
    expect(dataNaoFutura(new FormControl('1990-05-20'))).toBeNull();
    expect(dataNaoFutura(new FormControl('2999-01-01'))).not.toBeNull();
    expect(dataFutura(new FormControl('2999-01-01'))).toBeNull();
    expect(dataFutura(new FormControl('1990-05-20'))).not.toBeNull();
  });

  it('UFS tem as 27 siglas', () => {
    expect(UFS.length).toBe(27);
    expect(UFS).toContain('SP');
  });
});
