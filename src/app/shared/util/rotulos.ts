import { Categoria } from '../../model';

/** Categorias da API e o texto dos chips do protótipo. */
export const CATEGORIAS: { valor: Categoria; rotulo: string; plural: string }[] = [
  { valor: 'praia', rotulo: 'Praia', plural: 'Praia' },
  { valor: 'serra', rotulo: 'Serra', plural: 'Serra' },
  { valor: 'internacional', rotulo: 'Internacional', plural: 'Internacional' },
  { valor: 'cruzeiro', rotulo: 'Cruzeiro', plural: 'Cruzeiros' },
  { valor: 'fim_de_semana', rotulo: 'Fim de semana', plural: 'Fim de semana' },
];

export function rotuloCategoria(categoria: string): string {
  return CATEGORIAS.find((c) => c.valor === categoria)?.rotulo ?? categoria;
}

/** Os 6 itens que um pacote pode incluir: chave do filtro/POST e texto que a API devolve. */
export const ITENS_PACOTE = [
  { chave: 'aereo', texto: 'Passagem aérea', curto: 'aéreo' },
  { chave: 'hospedagem', texto: 'Hospedagem', curto: 'hospedagem' },
  { chave: 'cafe', texto: 'Café da manhã', curto: 'café' },
  { chave: 'traslado', texto: 'Traslados', curto: 'traslado' },
  { chave: 'passeios', texto: 'Passeios guiados', curto: 'passeios' },
  { chave: 'seguro', texto: 'Seguro viagem', curto: 'seguro' },
] as const;

/** ["Passagem aérea", "Hospedagem", "Café da manhã"] -> "Aéreo + hospedagem + café" */
export function resumoIncluso(incluso: string[]): string {
  const curtos = incluso.map((texto) => ITENS_PACOTE.find((i) => i.texto === texto)?.curto ?? texto.toLowerCase());
  const frase = curtos.join(' + ');
  return frase.charAt(0).toUpperCase() + frase.slice(1);
}

/** Imagem usada quando o pacote não tem foto (ou o link quebra). */
export const FOTO_RESERVA = 'images/sem-foto.svg';
