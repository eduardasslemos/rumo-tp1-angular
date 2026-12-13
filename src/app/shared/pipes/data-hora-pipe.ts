import { Pipe, PipeTransform } from '@angular/core';

/**
 * "2026-11-29 12:23:53" (formato do criado_em da API) -> "2026-11-29T12:23:53",
 * que o DatePipe lê como horário local em qualquer navegador.
 * Uso: {{ pedido.criado_em | dataHora | date:'dd/MM/yyyy' }}
 */
@Pipe({ name: 'dataHora' })
export class DataHoraPipe implements PipeTransform {
  transform(valor: string | null | undefined): string | null {
    return valor ? valor.trim().replace(' ', 'T') : null;
  }
}
