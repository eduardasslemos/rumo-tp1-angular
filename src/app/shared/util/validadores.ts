import { AbstractControl, ValidationErrors } from '@angular/forms';
import { hojeIso } from './datas';

// Validadores próprios para regras da API que o Angular não tem prontas (seções 6.1 e 6.2).
// Um validador recebe o campo e devolve null (ok) ou um objeto com o nome do erro.

export const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

/** Senha de 8 a 72 caracteres, com pelo menos uma letra e um número. */
export function senhaForte(campo: AbstractControl): ValidationErrors | null {
  const senha: string = campo.value ?? '';
  if (senha === '') {
    return null; // campo vazio é tratado pelo Validators.required
  }
  const temLetra = /[A-Za-z]/.test(senha);
  const temNumero = /\d/.test(senha);
  const ok = senha.length >= 8 && senha.length <= 72 && temLetra && temNumero;
  return ok ? null : { senhaFraca: true };
}

/** Data (AAAA-MM-DD) que não pode ser depois de hoje. Ex.: data de nascimento. */
export function dataNaoFutura(campo: AbstractControl): ValidationErrors | null {
  const data: string = campo.value ?? '';
  // datas no formato AAAA-MM-DD podem ser comparadas como texto
  return data !== '' && data > hojeIso() ? { dataFutura: true } : null;
}

/** Data (AAAA-MM-DD) que precisa ser depois de hoje. Ex.: data de saída de um pacote. */
export function dataFutura(campo: AbstractControl): ValidationErrors | null {
  const data: string = campo.value ?? '';
  return data !== '' && data <= hojeIso() ? { dataPassada: true } : null;
}
