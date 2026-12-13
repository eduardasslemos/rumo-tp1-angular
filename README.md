# rumo. — loja de pacotes de viagem (Angular)

Trabalho de ADS (IFSP), grupo da Beatriz. Front-end em **Angular 20** (standalone + signals + `inject()`) que consome a **API de Pacotes de Viagem** (PHP + MySQL) descrita em [`docs/api.pdf`](docs/api.pdf) e segue o visual de [`docs/prototipo.pdf`](docs/prototipo.pdf).

O site vende pacotes fechados: a pessoa escolhe o pacote, a data de saída e quantos viajantes vão. O pagamento é simulado.

## Glossário (termos usados neste README)

| Termo | Significado |
| --- | --- |
| Saída | Uma data em que o pacote sai, com vagas próprias (tabela `saidas`). `saidaId` é o id dela. |
| Prévia | `GET /pedidos/previa/{carrinhoId}`: confere vagas antes de fechar; `pode_finalizar` diz se dá para comprar. |
| Pacote ativo | Só pacotes com `ativo = true` aparecem no catálogo. |
| `total_pacotes` / `total_viajantes` | Quantos itens (datas) e quantas pessoas há no carrinho. O botão "Carrinho · N" usa `total_pacotes`. |
| Signal | Variável que avisa a tela quando muda (`valor()` lê, `valor.set(x)` troca). |
| `loadComponent` | A tela só é baixada quando a rota é aberta (rota *lazy*). |
| `fb.nonNullable` / `getRawValue()` | Campo de formulário que nunca vira `null` (no `reset()` volta ao valor inicial) / lê todos os valores do formulário de uma vez. |
| `keyof typeof MENSAGENS` | "Um dos nomes de campo que existem no objeto `MENSAGENS`": impede passar um nome errado. |
| `_usuario` + `asReadonly()` | No `SessaoService`, o signal com `_` só pode ser trocado lá dentro; as telas recebem a versão só de leitura. |
| `new Set(lista)` | Tira os itens repetidos de uma lista. |
| Seções da documentação da API | 3.2 = formato dos dados (interfaces); 5 = fluxo do carrinho; 6.1 e 6.2 = regras de validação de usuário e pacote; 9 = o que a API não tem e o front simula. |

---

## 1. Como rodar

São dois programas ligados ao mesmo tempo: a API (porta 8000) e o front (porta 4200).

### 1.1 API (PHP + MySQL)

A API **não vem neste ZIP**: é a API de Pacotes de Viagem fornecida na disciplina (pasta `api_loja`).

Pré-requisitos: PHP 8.1+ (extensões `pdo_mysql`, `mbstring`, `openssl`) e MySQL 8 (ou MariaDB 10.4+) na porta 3306.

1. Extraia o zip da API. Ele já traz a pasta `api_loja` dentro: extraia direto onde quer que ela fique, sem criar outra `api_loja` antes (o `index.php` precisa ficar em `api_loja\index.php`, não em `api_loja\api_loja\index.php`).
2. Crie o banco com os dados de exemplo. O arquivo `banco.sql` está dentro da pasta `api_loja`. Rode o comando nessa pasta.

   No Windows (PowerShell ou Prompt de Comando):

   ```powershell
   mysql -u root -p --default-character-set=utf8mb4 -e "source banco.sql"
   ```

   (Não use `Get-Content banco.sql | mysql`: o PowerShell 5 troca a codificação e os acentos viram `?`.)

   No Linux ou macOS:

   ```bash
   mysql -u root -p --default-character-set=utf8mb4 < banco.sql
   ```

   Se o `mysql` não for encontrado, ele não está no PATH. No XAMPP ele fica em `C:\xampp\mysql\bin\mysql.exe`. Outra opção é abrir o `banco.sql` no MySQL Workbench e executar.

3. Crie (ou ajuste, se já existir) o `api_loja/config.local.php` com os dados do **seu** MySQL:

   ```php
   <?php
       return [
           'DB_HOST' => '127.0.0.1', 'DB_PORT' => '3306', 'DB_NAME' => 'loja_api',
           'DB_USER' => 'root', 'DB_PASS' => '',
       ];
   ```

   (Sem `?>` no fim: uma linha em branco depois dele quebraria as respostas JSON da API.)

4. Ligue a API dentro da pasta `api_loja`:

   ```bash
   php -S localhost:8000 index.php
   ```

5. Teste: <http://localhost:8000/pacotes> deve devolver um JSON com 7 pacotes, com acentos certos (ex.: "São Paulo (GRU)").

> Rodar o `banco.sql` de novo apaga tudo e recria os dados de exemplo (útil para "zerar" depois de testar).

### 1.2 Front (Angular)

O ZIP `loja-rumo-angular.zip` traz a pasta `loja-tp1-angular`. Abra o terminal **dentro dela** (onde está o `package.json`):

```bash
cd loja-tp1-angular
```

Pré-requisito: Node.js 20.19+ ou 22.12+ (exigência do Angular 20).

```bash
npm install
```

No Windows, se o PowerShell disser que "a execução de scripts foi desabilitada", use o Prompt de Comando (cmd) ou rode uma vez `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

```bash
npx ng serve
```

(ou `npm start`, que faz o mesmo). Abra <http://localhost:4200>.

Outros comandos:

```bash
npx ng build
```

```bash
npx ng test --watch=false
```

O `ng test` abre o Google Chrome (Karma). Sem o Chrome instalado, aponte a variável `CHROME_BIN` para outro navegador Chromium, por exemplo o Edge: `$env:CHROME_BIN = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"`.

O endereço da API fica **só** em `src/environments/environment.ts` (`apiUrl: 'http://localhost:8000'`). Se a API estiver desligada, as telas mostram "Não foi possível conectar à API. Ela está ligada?".

### 1.3 Usuário padrão

A API não tem login. O front guarda no `localStorage` apenas dois números:

| Chave | O que é |
| --- | --- |
| `rumo_usuario_id` | id do usuário atual. Começa em `environment.usuarioIdPadrao = 1` (**Mariana Alves**, dos dados de exemplo). |
| `rumo_carrinho_id` | id do carrinho aberto na API. Some depois que o pedido é criado. |

Ao criar uma conta em `/cadastro`, o id devolvido pela API passa a ser o usuário atual. Se esse usuário deixar de existir (404), o app volta para o id 1. **Nenhuma senha é guardada no navegador.**

> **O banco de exemplo não tem pedidos.** Até a primeira compra, **Minhas viagens** e **Admin · Pedidos** aparecem vazias, e isso é esperado. Para ver as duas preenchidas: abra Jericoacoara → "Adicionar ao carrinho" → "Finalizar compra".

---

## 2. Telas e endpoints

| Rota | Tela (página do protótipo) | Endpoints usados |
| --- | --- | --- |
| `/` e `/pacotes` | Catálogo com busca, chips de categoria, filtros e ordenação (p. 2) | `GET /pacotes` com `categoria`, `destino`, `mes`, `viajantes`, `preco_max`, `duracao`, `cidade_saida`, `inclui`, `ordem` |
| `/pacotes/:id` | Detalhe do pacote: galeria, roteiro, incluso, escolha de data e viajantes (p. 6) | `GET /pacotes/{id}`; ao adicionar: `POST /carrinhos` (só na primeira vez), `GET /carrinhos/{id}`, `POST /carrinhos/{id}/itens` |
| `/carrinho` | Carrinho e resumo (p. 7) | `GET /carrinhos/{id}`, `PUT /carrinhos/{id}/itens/{saidaId}`, `DELETE /carrinhos/{id}/itens/{saidaId}`, `GET /pedidos/previa/{carrinhoId}`, `POST /pedidos` |
| `/pedidos/:id/confirmado` | "Viagem reservada!" (p. 8) | `GET /pedidos/{id}` (o id vem da rota, então a tela também funciona com F5) |
| `/pedidos/:id` | Detalhe do pedido do usuário atual (tela extra) | `GET /pedidos/{id}` |
| `/minhas-viagens` | Próxima viagem e histórico (p. 4) | `GET /usuarios/{id}/pedidos`, `GET /pacotes` (só para foto e cidade de saída) |
| `/cadastro` | Criar conta (p. 3) | `POST /usuarios`; botão "Buscar CEP" chama o ViaCEP |
| `/perfil` | Meu perfil, só leitura (p. 1) | `GET /usuarios/{id}`, `GET /usuarios/{id}/pedidos` (contagem) |
| `/admin/pedidos` | Admin · Pedidos (p. 9) | `GET /usuarios` + `GET /usuarios/{id}/pedidos` de cada um (`forkJoin`) |
| `/admin/clientes` | Admin · Clientes (tela extra) | `GET /usuarios` |
| `/admin/clientes/:id` | Admin · Cliente: dados e pedidos de um cliente (tela extra; abre ao clicar num pedido ou num cliente) | `GET /usuarios/{id}`, `GET /usuarios/{id}/pedidos` |
| `/admin/pacotes` | Admin · Gerenciar pacotes (tela extra) | `GET /pacotes` |
| `/admin/pacotes/novo` | Admin · Cadastrar pacote (p. 10) | `POST /pacotes` |

Ao abrir a loja (layout com header e rodapé): `GET /usuarios/{id}` (usuário atual) e `GET /carrinhos/{id}` (número do botão "Carrinho · N", que vem de `total_pacotes`).

---

## 3. O que é simulado no front

A API não cobre tudo o que o protótipo mostra (seção 9 da documentação). Nesses pontos a tela existe, mas avisa que é simulação:

| Onde | O que acontece |
| --- | --- |
| **Sair** (menu) | Só leva para o início: não existe sessão para encerrar. |
| **Pagamento** ("ou 10x de R$ X sem juros" no carrinho, "pagamento simulado em 10x" na confirmação) | Só visual. O pedido já nasce confirmado. A parcela é a única conta: `total / 10`. |
| **E-mail de confirmação** do pedido | Texto simulado. |
| **Admin · Gerenciar pacotes** — Editar e Desativar | Botões desabilitados com a dica "Sem endpoint na API". |
| **Admin · Pedidos** — lista geral, busca e período | A API não tem "todos os pedidos": a tela junta o histórico de cada cliente e filtra no navegador. |
| **Admin · Cadastrar pacote** — fotos | A API não tem upload: o campo recebe links de imagens. |
| **Admin · Cadastrar pacote** — "Não incluso" | Não é digitado: a tela só mostra a lista que a API vai montar com os itens desmarcados. |
| **Acesso ao painel admin** | Sem login não há como restringir: o link fica discreto no rodapé. |

---

## 4. Plano do projeto

### Pastas

```
src/
├── environments/environment.ts   apiUrl, usuarioIdPadrao, viaCepUrl
├── styles.css                    cores, fontes e classes globais (variáveis CSS)
└── app/
    ├── app.config.ts             HttpClient, rotas, locale pt-BR
    ├── app.routes.ts             rotas (lazy) com dois layouts: loja e admin
    ├── model/                    interfaces da seção 3.2 da documentação, como estão lá
    ├── core/                     peças únicas do app: header, footer, layout da loja, SessaoService, AvisoService, mensagemErro()
    ├── shared/                   alerta, contador de viajantes, estado vazio, pipes, máscaras, validadores, datas
    └── features/
        ├── pacotes/              catálogo, card, detalhe, PacoteService
        ├── carrinho/             página do carrinho, CarrinhoService
        ├── pedidos/              confirmação, detalhe, minhas viagens, PedidoService
        ├── usuarios/             cadastro, perfil, UsuarioService, CepService
        └── admin/                layout com barra lateral, pedidos, clientes, cliente, pacotes, cadastro de pacote
```

`core/` usa dois serviços de `features/` (o `UsuarioService` e o `CarrinhoService`) porque o header precisa do nome do usuário e do número do carrinho em todas as páginas. Cada serviço continua na pasta do assunto dele.

### Serviços

| Serviço | Papel |
| --- | --- |
| `SessaoService` | Signals `usuarioId`, `carrinhoId`, `usuario` e `qtdCarrinho`, com os dois ids no `localStorage` (sempre dentro de `try/catch`). |
| `PacoteService` | `listar(filtros)`, `detalhar(id)`, `criar(pacote)`. |
| `UsuarioService` | `criar`, `listar`, `obter`. |
| `CarrinhoService` | Carrinho na API (seção 5): cria no primeiro "Adicionar" e guarda o id na hora; se o `GET` der 404, vier `status: 'finalizado'` ou o carrinho for de outro usuário, descarta o id e cria outro. |
| `PedidoService` | `previa`, `finalizar` (apaga o `carrinhoId` quando dá certo), `obter`, `listarDoUsuario`. |
| `AvisoService` | Leva uma mensagem para a próxima tela (ex.: "Conta criada!"). |
| `mensagemErro(e)` | Mostra sempre `e.error?.erro`; com `status === 0`, o aviso de API desligada. |

### Regras seguidas

- **Dinheiro não é recalculado.** Preço, subtotal e total vêm da API. As únicas contas são de exibição: "2 x R$ 3.290,00" no detalhe e "ou 10x de R$ X".
- **Datas** são formatadas com `DatePipe` (`dd/MM/yyyy` ou `dd/MM`). O "em N dias" usa data local montada com ano, mês e dia separados (`shared/util/datas.ts`), nunca `new Date('AAAA-MM-DD')`.
- **`{saidaId}`** nas rotas do carrinho é o id da **saída** (data), não do pacote.
- Saída com `vagas: 0` aparece desabilitada e marcada "— esgotada" no seletor de datas.
- **409 de vagas** (no detalhe, no carrinho e ao finalizar) mostra a mensagem que a API manda.
- Formulários repetem no front as validações da API (seções 6.1 e 6.2) para avisar antes de enviar; se a API recusar mesmo assim, a mensagem dela aparece no topo.

---

## 5. Decisões

Quando o enunciado deixava escolha, foi usada a opção mais simples que cumpre o pedido:

1. **`currency:'BRL'` puro**, com centavos (R$ 3.290,00), em vez de esconder os centavos como no protótipo.
2. **Viajantes começam em 2** no detalhe, como no protótipo. O contador **não é limitado pelas vagas**: quem valida é a API, e o 409 dela aparece na tela.
3. **Título do detalhe** "Destino *em N dias*": a API não tem subtítulo, então o destaque em itálico usa a duração.
4. **Texto do card** ("Aéreo + hospedagem + café") é montado a partir da lista `incluso` da API.
5. **Filtros ficam num objeto simples** (`filtros`) ligado aos campos com `[(ngModel)]`. A busca e a barra lateral só enviam ao clicar no botão; os chips e o "Ordenar" aplicam na hora. Os filtros não vão para a URL: ao recarregar, a lista volta ao início.
6. **Faixa de preço** vai de R$ 1.000 a R$ 15.000 (valores fixos). No máximo, `preco_max` nem é enviado.
7. **`criado_em`** ("AAAA-MM-DD HH:MM:SS") passa pelo `DataHoraPipe` antes do `DatePipe`, para ser lido como hora local em qualquer navegador.
8. **Próxima viagem** = menor `data_saida` futura entre os pedidos. Foto e cidade de saída vêm de `GET /pacotes`, casando pelo destino.
9. **"Tipo de viagem"** no cadastro de pacote é um select com as categorias da API; **"Cidade de saída"** é texto com sugestões. Todas as datas recebem o mesmo "Vagas por data".
10. **Pacote salvo como inativo**: a tela avisa que ele não aparece no catálogo nem em "Gerenciar pacotes" (a API só lista ativos).
11. **Admin · Pedidos** abre em "Últimos 30 dias", do mais recente para o mais antigo.
12. **Rotas lazy** (`loadComponent`) e **Angular Material** só para ícones e tooltip; o visual é CSS próprio com variáveis em `styles.css`.
13. **Fotos que não carregam** são trocadas por uma imagem reserva local (`public/images/sem-foto.svg`).
14. Erros de digitação do protótipo foram corrigidos nos textos.
15. Removidos do projeto base: `ProdutoMapper`, os modelos e as telas de produtos genéricos e a API de exemplo que ele usava.
16. **Código escrito para ser explicado em voz alta.** Nas telas: `ngOnInit` lendo o id da rota com `snapshot.paramMap` e `.subscribe({ next, error })`, sem operadores RxJS (a única exceção é o `forkJoin` do Admin · Pedidos). Os operadores (`tap`, `map`, `catchError`, `of`, `throwError`, `switchMap`) ficam só nos serviços de carrinho, sessão e pedido, com um comentário em cada um. Nos formulários, validadores prontos do Angular (`required`, `email`, `pattern`, `min`, `max`, `requiredTrue`); os próprios (`senhaForte`, `dataFutura`, `dataNaoFutura` e as regras entre campos do cadastro de pacote) existem só onde não há validador pronto.
17. **Dois tipos de formulário, de propósito.** Filtros e campos soltos sem mensagem de erro usam `[(ngModel)]` (formulário de template): filtros do catálogo, data de saída no detalhe e as buscas do admin (Pedidos e Clientes). Cadastro e cadastro de pacote usam formulário reativo, porque têm validação campo a campo.
18. **Limite de tamanho do CSS por componente** (`angular.json`, `anyComponentStyle`) subiu de 4 kB para 6 kB de aviso: o catálogo e o cadastro de pacote têm um pouco mais de 4 kB de CSS. O limite de erro (8 kB) e o do pacote inicial (500 kB / 1 MB) ficaram como no projeto base; o pacote inicial tem cerca de 380 kB.
19. **Ajustes da revisão do grupo** (depois de testar o site): (a) **Meu perfil** virou só leitura: saíram "Salvar alterações" e "Alterar senha", que a API não suporta; (b) as telas **Entrar** e **Esqueci minha senha** foram removidas (eram só visuais, sem rota na API), junto com os links "Entrar" do rodapé e "Já tenho conta" do cadastro; (c) no painel, clicar num pedido (Admin · Pedidos) ou num cliente (Admin · Clientes) abre a nova tela **Admin · Cliente** (`/admin/clientes/:id`), em vez de sair para a área da loja, que mostrava as viagens do usuário atual e não as do cliente do pedido.

---

## 6. Ambiente em que foi montado e testado

O projeto foi montado e testado num contêiner Linux (Ubuntu 24.04), com os arquivos da API e os dois PDFs vindos da pasta do trabalho no Google Drive. Os comandos da seção 1 valem também para o Windows.

| Item | Versão / situação |
| --- | --- |
| Node.js / npm | 22.23.5 / 10.9.9 |
| Angular CLI, Angular Material, TypeScript | 20.3.33, 20.2.14, 5.8.3 (do `package.json` do projeto base) |
| PHP | 8.3.6, com `pdo_mysql`, `mbstring` e `openssl` |
| MySQL | 8.0.46, instalação nova (nenhum banco que já existia teve a senha trocada) |
| API PHP e `banco.sql` | Sem nenhuma alteração; só o `config.local.php` foi ajustado ao MySQL local |

### O que foi testado

Com a API ligada, um teste automático no navegador (script Playwright usado só durante a montagem, **não incluído no ZIP**, porque exigiria instalar o Playwright) percorreu o fluxo completo, com 59 verificações, todas ok. O mesmo caminho pode ser repetido à mão com o roteiro logo abaixo:

- criar conta → filtrar → detalhe → adicionar Jericoacoara (saída 2) e Gramado (saída 10) → alterar viajantes → remover item → finalizar → confirmação → detalhe do pedido → minhas viagens;
- Lisboa e Porto (saída 8, 3 vagas) com 4 viajantes → **409** com a mensagem da API;
- Buenos Aires (saída 6) aparece **esgotada** e desabilitada;
- e-mail repetido no cadastro → **409** com a mensagem da API;
- perfil, as telas do admin (incluindo `POST /pacotes`) e o layout em celular (390 px).

`ng build` passa sem erros nem avisos e `ng test` roda 28 testes, todos ok.

### Roteiro para testar à mão

1. Rode o `banco.sql` para começar com os dados de exemplo (usuário 1 = Mariana Alves, nenhum pedido).
2. Em `/pacotes`, abra Jericoacoara, escolha uma data e clique em "Adicionar ao carrinho".
3. Abra Lisboa e Porto (a única data tem 3 vagas), coloque 4 viajantes e adicione: aparece a mensagem de vagas (409) da API.
4. Abra Buenos Aires: a primeira data (saída 6) aparece "esgotada" e não pode ser escolhida.
5. No carrinho, mude os viajantes, remova um item e clique em "Finalizar compra".
6. **Só depois da compra** `/minhas-viagens` e `/admin/pedidos` têm algo para mostrar: antes disso as duas telas ficam vazias, porque o banco de exemplo não tem pedidos.
7. Em `/cadastro`, tente o e-mail `mariana.alves@email.com`: a API responde 409 ("Já existe um usuário cadastrado com este e-mail.").
8. Desligue a API (Ctrl+C no `php -S`) e recarregue `/pacotes`: aparece "Não foi possível conectar à API. Ela está ligada?" e o botão "Tentar de novo".
9. Antes de apresentar, rode o `banco.sql` de novo para voltar aos dados de exemplo.

### Limitações conhecidas

- No contêiner, `picsum.photos` (fotos dos dados de exemplo) e `viacep.com.br` estavam bloqueados pela rede. Por isso as fotos reais e o botão "Buscar CEP" **não puderam ser conferidos ali**; o código trata a falha (imagem reserva e a mensagem "Não foi possível consultar o CEP agora. Preencha o endereço manualmente."). Num computador com internet comum os dois devem funcionar.
- As datas dos dados de exemplo são relativas ao dia em que o `banco.sql` é executado.

---

## 7. Guia para a apresentação

Uma ordem sugerida para explicar o código, do mais simples ao mais completo:

| # | Arquivo | O que mostrar |
| --- | --- | --- |
| 1 | `src/environments/environment.ts` | O endereço da API fica num lugar só. |
| 2 | `src/app/model/*.ts` | As interfaces copiadas da seção 3.2: são o "formato" do JSON da API. |
| 3 | `src/app/app.routes.ts` | Cada URL abre uma tela (`loadComponent`); a loja e o admin têm layouts diferentes. |
| 4 | `features/pacotes/services/pacote.service.ts` | Um serviço = um grupo de endpoints. Cada método é um `http.get`/`http.post`. |
| 5 | `features/pacotes/lista-pacotes/lista-pacotes.ts` | `ngOnInit` chama o serviço, `.subscribe({ next, error })` guarda o resultado num `signal`, o HTML mostra com `@for`. |
| 6 | `features/pacotes/pacote-detalhe/pacote-detalhe.ts` | Lê o id da URL (`snapshot.paramMap`), escolhe a primeira data com vagas e chama "Adicionar ao carrinho". |
| 7 | `core/services/sessao.service.ts` | O que fica no `localStorage`: só o id do usuário e o id do carrinho (nunca senha). |
| 8 | `features/carrinho/services/carrinho.service.ts` | A seção 5 da documentação: cria o carrinho na primeira vez e depois adiciona itens. |
| 9 | `features/carrinho/pagina-carrinho/pagina-carrinho.ts` | Alterar viajantes, remover, prévia e finalizar; o erro 409 mostra a mensagem da API. |
| 10 | `core/services/erro-api.ts` | Uma função só para todas as mensagens de erro (`e.error?.erro` ou "API desligada"). |
| 11 | `features/usuarios/cadastro/cadastro.ts` | Formulário reativo com validadores prontos do Angular e máscaras de CPF, telefone e CEP. |
| 12 | `features/admin/admin-pedidos/admin-pedidos.ts` | Como montar uma lista que a API não tem: `GET /usuarios` e depois os pedidos de cada um com `forkJoin`. |
| 13 | `features/admin/admin-pacote-form/admin-pacote-form.ts` | O maior formulário: listas que crescem (`FormArray` de datas, dias do roteiro e fotos), as regras entre campos (`regrasDoPacote`: noites ≤ dias; `semDatasRepetidas`) e a prévia do card, que é um método chamado pelo HTML a cada digitação. |

Perguntas que o professor pode fazer:

- **Por que o total não é calculado no front?** Porque o preço oficial é o da API: o front só mostra `subtotal` e `total`. As únicas contas são de exibição ("2 x R$ 3.290,00" e "10x de").
- **Por que não usar `new Date('2026-12-23')`?** O JavaScript lê esse texto como meia-noite em UTC; no Brasil (UTC-3) isso vira o dia anterior. Por isso `shared/util/datas.ts` monta a data com ano, mês e dia separados.
- **O que é `saidaId`?** O id da data de saída (tabela `saidas`), não do pacote. Um pacote tem várias saídas.
- **Por que não tem tela de login nem como editar o perfil?** A API não tem esses endpoints (seção 9). Na revisão do grupo, decidimos tirar as telas que não faziam nada: Entrar, Esqueci a senha, "Salvar alterações" e "Alterar senha". O perfil só mostra os dados que vêm da API.
- **O que acontece quando o admin clica num pedido?** Abre `/admin/clientes/{id}` do dono do pedido, sem sair do painel: dados do cliente (`GET /usuarios/{id}`) e os pedidos dele (`GET /usuarios/{id}/pedidos`), com o pedido clicado destacado (`?pedido={id}` na URL).
- **O que faz o `switchMap` em `CarrinhoService.adicionar`?** Encadeia chamadas: quando chega o carrinho (o guardado ou um recém-criado), faz o `POST` do item.
- **Por que `forkJoin` no Admin · Pedidos?** São várias chamadas `GET /usuarios/{id}/pedidos` ao mesmo tempo; o `forkJoin` espera todas e entrega as respostas juntas, na mesma ordem dos usuários.
- **Por que `filtros` no catálogo não é um signal?** Porque está ligado aos campos com `[(ngModel)]`, que trabalha com propriedades comuns. O resultado da busca (`pacotes`) é signal.
- **O que acontece se der 409 ao finalizar?** A tela mostra a mensagem da API (que diz qual item ficou sem vagas) e relê o carrinho. Se a prévia, feita antes do `POST`, já vier com `pode_finalizar: false`, a tela lista os problemas e marca os itens.
- **Por que o `SessaoService` (em `core/`) usa o `UsuarioService` (em `features/usuarios/`)?** Porque o header mostra o usuário atual em todas as páginas. A sessão só pede ao serviço de usuários o `GET /usuarios/{id}`.
- **Por que o `CarrinhoService` também compara o `usuario_id` do carrinho?** A seção 5 manda descartar o carrinho em 404 ou `finalizado`. A comparação a mais evita usar o carrinho de outra pessoa se o `localStorage` ficar com um id antigo depois de trocar de usuário.
- **Por que o mesmo `GET` aparece duas vezes na aba Rede (Network)?** O layout da loja busca o usuário e o carrinho para o header, e a página (perfil, carrinho, minhas viagens) busca o que ela própria precisa. São componentes independentes, cada um pede o seu dado.
- **Por que `error: () => {}` em alguns lugares?** São chamadas de apoio (catálogo para as fotos, número de pedidos do perfil): se falharem, a tela continua funcionando e não há o que mostrar.

### Checklist do enunciado

| Regra | Onde está |
| --- | --- |
| URL da API num lugar só | `src/environments/environment.ts` |
| Locale pt-BR (datas e R$) | `app.config.ts` (`registerLocaleData` + `LOCALE_ID`) |
| Interfaces da seção 3.2 | `src/app/model/` |
| Erro da API / API desligada | `core/services/erro-api.ts` (`mensagemErro`) |
| Só ids no `localStorage`, com `try/catch`, sem senha | `core/services/sessao.service.ts` (`lerNumero`, `gravarNumero`) |
| Fluxo do carrinho (seção 5) | `features/carrinho/services/carrinho.service.ts` (`carregarAtual`, `adicionar`) e `pedido.service.ts` (`finalizar`) |
| Saída esgotada desabilitada | `features/pacotes/pacote-detalhe/pacote-detalhe.html` (`[disabled]="s.vagas === 0"`) |
| 409 mostra a mensagem da API | `pacote-detalhe.ts` (`adicionar`) e `pagina-carrinho.ts` (`falharAcao`) |
| Dinheiro não recalculado | só `total / 10` e "2 x preço" como exibição (`pacote-detalhe.html`, `pagina-carrinho.html`) |
| Datas sem `new Date('AAAA-MM-DD')` | `shared/util/datas.ts` |
| Textos simulados | `pagina-carrinho.html` (pagamento), `pedido-confirmado.html`, `admin-pacotes.html` (tooltip "Sem endpoint na API") |
