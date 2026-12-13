// Único lugar com o endereço da API: para trocar a API de lugar, mude só o apiUrl.
// (Imagens decorativas e fontes ficam no próprio HTML.)
export const environment = {
  /** Endereço da API PHP (php -S localhost:8000 index.php). */
  apiUrl: 'https://rumo-api-obyt.onrender.com',
  /** Usuário "atual" enquanto ninguém cria conta: 1 = Mariana Alves (dados de exemplo). */
  usuarioIdPadrao: 1,
  /** Serviço público usado só pelo botão "Buscar CEP" do cadastro. */
  viaCepUrl: 'https://viacep.com.br/ws',
};
