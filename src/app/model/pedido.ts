// Interfaces da seção 3.2 da documentação da API (docs/api.pdf), copiadas como estão.

export interface ItemPrevia {
  saida_id: number; destino: string; data_saida: string; data_retorno: string;
  viajantes: number; preco_pessoa: number; subtotal: number;
  disponivel: boolean; problema: string | null;
}
export interface Previa {
  carrinho_id: number; usuario_id: number; status: 'previa';
  total_viajantes: number; total: number; itens: ItemPrevia[];
  pode_finalizar: boolean; problemas: string[];
}

export interface ItemPedido {
  saida_id: number; destino: string; data_saida: string; data_retorno: string;
  viajantes: number; preco_pessoa: number; subtotal: number;
}
export interface Pedido {
  id: number; codigo: string; status: string; usuario_id: number; carrinho_id: number;
  criado_em: string; cancelado_em: string | null;
  total_viajantes: number; total: number; itens: ItemPedido[];
}
