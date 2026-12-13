// Interfaces da seção 3.2 da documentação da API (docs/api.pdf), copiadas como estão.

export type Categoria = 'praia' | 'serra' | 'internacional' | 'cruzeiro' | 'fim_de_semana';

export interface PacoteResumo {            // item da listagem (cards)
  id: number; destino: string; estado_pais: string; categoria: Categoria;
  dias: number; noites: number; cidade_saida: string; preco_pessoa: number;
  incluso: string[]; proxima_saida: string; foto_capa: string | null;
}
export interface Saida { id: number; data_saida: string; data_retorno: string; vagas: number; }
export interface RoteiroDia { dia: number; titulo: string; descricao: string | null; }
export interface PacoteDetalhe {
  id: number; destino: string; estado_pais: string; categoria: Categoria;
  dias: number; noites: number; cidade_saida: string; hospedagem: string;
  descricao: string | null; preco_pessoa: number; ativo: boolean;
  incluso: string[]; nao_incluso: string[]; fotos: string[];
  roteiro: RoteiroDia[]; saidas: Saida[];
}
