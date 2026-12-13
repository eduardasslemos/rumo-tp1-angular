import { Pipe, PipeTransform } from '@angular/core';
import { mascaraCep, mascaraCpf } from '../util/mascaras';

/** "12345678909" -> "123.456.789-09" */
@Pipe({ name: 'cpf' })
export class CpfPipe implements PipeTransform {
  transform(valor: string | null | undefined): string {
    return mascaraCpf(valor);
  }
}

/** "18010000" -> "18010-000" */
@Pipe({ name: 'cep' })
export class CepPipe implements PipeTransform {
  transform(valor: string | null | undefined): string {
    return mascaraCep(valor);
  }
}
