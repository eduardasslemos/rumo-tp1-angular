// Interfaces da seção 3.2 da documentação da API (docs/api.pdf), copiadas como estão.

export interface ItemCarrinho {
  saida_id: number; pacote_id: number; destino: string; estado_pais: string;
  dias: number; noites: number; cidade_saida: string;
  data_saida: string; data_retorno: string; foto_capa: string | null;
  preco_pessoa: number; viajantes: number; subtotal: number;
}
export interface Carrinho {
  id: number; usuario_id: number; status: 'aberto' | 'finalizado'; criado_em: string;
  itens: ItemCarrinho[]; total_pacotes: number; total_viajantes: number; total: number;
}
