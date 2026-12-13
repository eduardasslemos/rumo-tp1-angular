import { HttpErrorResponse } from '@angular/common/http';

export const MSG_API_FORA = 'Não foi possível conectar à API. Ela está ligada?';
export const MSG_ERRO_PADRAO = 'Não foi possível concluir. Tente novamente.';

/**
 * Texto para mostrar ao usuário a partir de um erro do HttpClient.
 * A API sempre responde { "erro": "mensagem pronta" }; status 0 = API desligada.
 */
export function mensagemErro(e: unknown, padrao: string = MSG_ERRO_PADRAO): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) {
      return MSG_API_FORA;
    }
    const texto = e.error?.erro;
    if (typeof texto === 'string' && texto.trim() !== '') {
      return texto;
    }
  }
  return padrao;
}
