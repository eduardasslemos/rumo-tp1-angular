// Interfaces da seção 3.2 da documentação da API (docs/api.pdf), copiadas como estão.

export interface Endereco {
  cep: string; estado: string; cidade: string; bairro: string;
  rua: string; numero: string; complemento: string | null;
}
export interface Usuario {
  id: number; nome: string; email: string; cpf: string;
  data_nascimento: string; telefone: string; endereco: Endereco; criado_em: string;
}
