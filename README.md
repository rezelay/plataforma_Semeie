# Semeie — plataforma de doação de alimentos

Back-end (API) e front-end da plataforma **Semeie**, que conecta quem tem alimentos excedentes (pessoas, mercados, restaurantes) a organizações sociais **verificadas** que os distribuem a pessoas em situação de vulnerabilidade.

Projeto final da disciplina **Desenvolvimento Back-End** — Engenharia de Software, CEUB.
Autores: Layara Souza Rezende e Lucas Palácio.

A API cobre:
- cadastro, login e perfis (Doador, Organização, Administrador);
- verificação de organizações pelo administrador;
- doações acompanhadas do cadastro até a entrega;
- campanhas com meta e progresso;
- notificações;
- painel público de impacto.

O front-end (pasta `frontend/`) oferece todas essas funções numa interface web responsiva. Veja a seção [Front-end](#front-end).

---

## Tecnologias

| Item | Uso |
|---|---|
| C# / .NET 10 (LTS) e ASP.NET Core Web API | API REST |
| Entity Framework Core 10 + Npgsql | ORM e migrations |
| PostgreSQL 17 (Docker) | Banco de dados relacional |
| JWT (Bearer) + token de atualização | JWT curto (15 min) e sessão renovável por cookie HttpOnly, revogável |
| BCrypt | Hash de senhas com salt |
| Swashbuckle (Swagger) | Documentação interativa |
| xUnit + WebApplicationFactory + EF InMemory | Testes automatizados |
| React 19 + TypeScript + Vite | Front-end (mesma stack do protótipo no Figma Make) |
| Tailwind CSS 4 | Estilos, com os tokens de cor e fonte do protótipo |
| React Router 7 e TanStack Query 5 | Rotas por perfil e chamadas à API (cache e paginação) |
| React Hook Form + Zod | Formulários e validação no navegador |
| Framer Motion | Transições e animações (respeita `prefers-reduced-motion`) |
| Playwright | Testes de ponta a ponta do front-end (desktop e celular) |
| Docker Compose | Sobe banco, API e front-end com um único comando |

---

## Arquitetura

Arquitetura limpa em quatro camadas. As dependências apontam sempre para dentro:

```
Api  ──►  Infrastructure  ──►  Application  ──►  Domain
```

| Projeto | Responsabilidade | Depende de |
|---|---|---|
| `Semeie.Domain` | Entidades, enums e **regras de negócio** (RN01–RN13). Não conhece banco nem web. | nada |
| `Semeie.Application` | **Casos de uso** (services), DTOs, interfaces de repositório e de serviços técnicos. | Domain |
| `Semeie.Infrastructure` | EF Core, PostgreSQL, migrations, repositórios, BCrypt, JWT e carga inicial. | Application |
| `Semeie.Api` | Controllers, middleware de erros, Swagger, autenticação e tarefa periódica de prazos. | Infrastructure |
| `Semeie.Tests` | Testes de domínio e testes de integração pelo HTTP. | Api |

### Caminho de uma requisição

Exemplo: `POST /api/doacoes/{id}/aceite`.

1. **Middleware de erros** (`TratamentoErrosMiddleware`) envolve toda a requisição.
2. **Autenticação JWT** valida o token. `[Authorize(Roles = "Organizacao")]` confere o perfil: sem token devolve 401, perfil errado devolve 403.
3. **Controller** (`DoacoesController.Aceitar`) lê o id do usuário no token e chama o caso de uso. Ele não contém regra de negócio.
4. **Caso de uso** (`DoacaoService.AceitarAsync`):
   - busca a organização do usuário e exige que esteja verificada (RN01);
   - carrega a doação pelo repositório;
   - chama `doacao.Aceitar(...)`.
5. **Domínio** (`Doacao.Aceitar`) aplica as regras de destinatário (RN09), prazo de 24 h (RN06) e ordem de status (RN07). Se uma regra falhar, lança uma exceção de domínio.
6. O caso de uso **registra a notificação** do doador (RF20) e salva tudo em uma única transação (`IUnidadeDeTrabalho` = `DbContext.SaveChanges`).
7. O controller devolve o **DTO** de resposta (nunca a entidade).
8. Se algo lançou exceção, o middleware converte para o código HTTP e o JSON padrão:

| Exceção | HTTP |
|---|---|
| `ValidacaoException` | 400 |
| `NaoAutenticadoException` | 401 |
| `AcessoNegadoException` | 403 |
| `NaoEncontradoException` | 404 |
| `ConflitoException` | 409 |
| qualquer outra | 500, sem stack trace |

---

## Estrutura de pastas

```
SEMEIE/
├── src/
│   ├── Semeie.Domain/
│   │   ├── Comum/            Entidade base, validação de CPF/CNPJ, guardas
│   │   ├── Entidades/        Usuario, Organizacao, Doacao, Campanha, Notificacao
│   │   ├── Enums/            Perfis, status, categorias, unidades
│   │   └── Excecoes/         Validação (400), Acesso negado (403), Não encontrado (404), Conflito (409)
│   ├── Semeie.Application/
│   │   ├── Comum/            Paginação, política de senha, mensagens
│   │   ├── Dtos/             Requests (com validação) e Responses
│   │   ├── Interfaces/       Repositórios, relógio, hash, token, unidade de trabalho
│   │   └── Servicos/         Casos de uso por módulo
│   ├── Semeie.Infrastructure/
│   │   ├── Persistencia/     DbContext, mapeamentos e Migrations
│   │   ├── Repositorios/     Implementações EF Core e consulta de impacto
│   │   ├── Seguranca/        BCrypt, gerador de JWT, relógio
│   │   └── Seed/             Carga inicial (administrador e dados de exemplo)
│   └── Semeie.Api/
│       ├── Configuracao/     JWT, Swagger, validação de entrada
│       ├── Controllers/      Endpoints REST
│       ├── Erros/            Middleware e formato padrão de erro
│       └── Workers/          Tarefa periódica de prazos (RN06 e RN11)
├── tests/Semeie.Tests/
│   ├── Dominio/              Testes das regras de negócio
│   ├── Integracao/           Testes dos critérios de aceitação pela API
│   └── Suporte/              Fábrica da API e atalhos de cenário
├── frontend/                 Front-end React (ver a seção "Front-end")
├── docker-compose.yml
├── Dockerfile
├── .env.example
└── Semeie.sln
```

### Modelo de dados

| Tabela | Principais colunas | Relacionamentos |
|---|---|---|
| `usuarios` | nome, email (único), senha_hash, documento (CPF/CNPJ criptografado; unicidade pelo hash), cidade, perfil, tipo_doador, ativo | — |
| `tokens_atualizacao` | hash do token, expira em, revogado em | N:1 usuário |
| `organizacoes` | nome, cnpj (criptografado; unicidade pelo hash), endereço, cidade, contato, categorias aceitas, status, motivo de reprovação | 1:1 com o usuário responsável |
| `doacoes` | descrição, categoria, quantidade, unidade, validade, perecível, preparado em, exposto em vitrine, endereço de coleta, status, datas de direcionamento, coleta e entrega | N:1 doador, N:1 organização, N:1 campanha |
| `campanhas` | título, descrição, categoria, meta, unidade, cidade, data de término, status, quantidade arrecadada, versão (concorrência) | N:1 organização |
| `notificacoes` | mensagem, lida | N:1 usuário, N:1 doação (opcional) |

### Segurança e LGPD

| Ponto | Como está resolvido |
|---|---|
| Revogação de sessão | O JWT dura 15 minutos (`Jwt__ExpiracaoMinutos`). A sessão longa fica em um **token de atualização** de 7 dias, guardado só como hash na tabela `tokens_atualizacao`. Logout (`POST /api/auth/sair`) e desativação da conta revogam o token: a conta desativada perde o acesso em no máximo 15 minutos. |
| Token no navegador | O JWT fica só em memória no front-end. O token de atualização vai em **cookie HttpOnly** (`SameSite=Lax`, restrito a `/api/auth`), que o JavaScript da página não lê. Ao abrir ou recarregar o site, o front chama `POST /api/auth/atualizar` para recuperar a sessão. |
| Concorrência | `campanhas` e `doacoes` têm a coluna `Versao`, conferida e incrementada em cada gravação. Duas requisições simultâneas sobre o mesmo registro: a segunda recebe **409** ("O registro foi alterado por outra requisição. Tente novamente.") em vez de sobrescrever a primeira. |
| CPF e CNPJ (LGPD) | **Criptografados** no banco (AES-256-GCM, chave em `Lgpd__ChaveCriptografia`) e **mascarados** nas respostas (`***.456.789-**`). A unicidade (RN12) usa um hash HMAC-SHA256 em coluna separada. O CNPJ completo só vai para o responsável e para o administrador (verificação). Ao **desativar** a conta, nome, e-mail, documento e cidade são **anonimizados**. Bancos antigos, em texto puro, são protegidos sozinhos na primeira inicialização. |

---

## Como rodar com Docker

Pré-requisito: apenas o **Docker** (Docker Desktop no Windows).

1. Copie o arquivo de variáveis de ambiente (só na primeira vez) e, se quiser, troque as senhas e a chave do JWT:

   ```powershell
   Copy-Item .env.example .env
   ```

   No Linux ou macOS: `cp .env.example .env`.

2. Suba o banco, a API e o front-end **com um único comando**:

   ```powershell
   docker compose up -d --build
   ```

Na primeira execução a API aplica as migrations e cria a carga inicial.

- **Site (front-end):** http://localhost:3000
- **Swagger:** http://localhost:8080/swagger
- **Parar:** `docker compose down`
- **Parar e apagar o banco:** `docker compose down -v`

### Rodar sem Docker (opcional)

Com um PostgreSQL local, defina as variáveis e execute:

```powershell
$env:ConnectionStrings__Semeie = "Host=localhost;Port=5432;Database=semeie;Username=semeie;Password=sua-senha"
$env:Jwt__Chave = "uma-chave-aleatoria-com-pelo-menos-32-caracteres"
$env:Lgpd__ChaveCriptografia = "outra-chave-aleatoria-com-pelo-menos-32-caracteres"
$env:Seed__AdminSenha = "Admin@12345"
$env:Seed__SenhaExemplo = "Semeie@123"
dotnet run --project src/Semeie.Api
```

O Swagger fica em http://localhost:5000/swagger.

Para criar uma nova migration:

```powershell
dotnet tool restore
dotnet ef migrations add NomeDaMigration -p src/Semeie.Infrastructure -s src/Semeie.Infrastructure -o Persistencia/Migrations
```

---

## Front-end

Interface web em `frontend/`, construída a partir do protótipo do Figma Make ("Plataforma de Doação de Alimentos"). Mantém a identidade do protótipo (verde-floresta `#1C3A2E`, lima `#E6F25A`, terracota `#C9432A`, fonte Manrope e títulos com uma palavra em itálico serifado) e se conecta à API real.

### Como rodar

**Com Docker** (recomendado): o `docker compose up -d --build` da seção anterior já sobe o front em http://localhost:3000. As variáveis ficam no `.env` da raiz:

| Variável | Padrão | Uso |
|---|---|---|
| `FRONT_PORTA` | `3000` | Porta do site na sua máquina |
| `VITE_API_URL` | `http://localhost:8080` | URL da API vista pelo **navegador** (embutida no build) |
| `CORS_ORIGENS` | `http://localhost:3000,http://localhost:5173` | Origens liberadas no CORS da API (`Cors__Origens`) |
| `VITE_MOSTRAR_DEMO` | `true` | Mostra no login atalhos para as contas de exemplo. Use `false` em ambiente real |

Se mudar `VITE_API_URL`, refaça o build: `docker compose up -d --build frontend`.

**Sem Docker** (desenvolvimento, Node 20 ou mais novo), com a API no ar:

```powershell
cd frontend
Copy-Item .env.example .env   # VITE_API_URL=http://localhost:8080 (ou :5000 se a API roda com dotnet run)
npm install
npm run dev                    # http://localhost:5173
```

Outros comandos: `npm run build` (gera `dist/`), `npm run lint` e `npm run typecheck`.

### Testes de ponta a ponta (Playwright)

Com o ambiente no ar (Docker), na pasta `frontend/`:

```powershell
npx playwright install chromium   # só na primeira vez
npm run test:e2e                  # 13 cenários × 2 telas (desktop 1440 px e celular Pixel 7)
npm run test:e2e:relatorio        # abre o relatório HTML
```

Os cenários cobrem:
- a doação completa (cadastro → direcionamento → aceite → agendamento → coleta → entrega);
- filtros e detalhe de campanhas, a página 404 e a proteção de rotas;
- erros da API exibidos junto aos campos (RN02, RN04, RN13);
- a organização pendente e o cadastro de organização em duas etapas;
- a fila do administrador e o `prefers-reduced-motion`.

Toda captura de tela também verifica que a página não tem rolagem horizontal. As capturas ficam em `frontend/e2e/.capturas/`. Para testar o servidor de desenvolvimento, use `$env:E2E_BASE_URL="http://localhost:5173"`.

> Os testes criam dados reais no banco (doações e organizações com "E2E" no nome). Para começar do zero: `docker compose down -v`.

### Estrutura

```
frontend/
├── src/
│   ├── api/          client.ts (fetch + JWT em memória + renovação), types.ts (DTOs), endpoints.ts, queries.ts (TanStack Query)
│   ├── auth/         AuthContext (sessão), RequireRole (rotas por perfil), destino por perfil
│   ├── components/
│   │   ├── ui/       Button, Card/Badge, Field (Input/Select/Textarea/Checkbox), Modal/ConfirmDialog,
│   │   │             DataTable, Pagination, FilterChips, Skeleton/Empty/Error, ProgressBar,
│   │   │             AnimatedNumber, Countdown, Timeline, Icon
│   │   └── layout/   PublicLayout, AuthLayout, PortalLayout (barra lateral), PageTransition
│   ├── features/
│   │   ├── public/        Início, Campanhas, Detalhe da campanha, 404
│   │   ├── auth/          Login, Cadastro
│   │   ├── donor/         Painel, Nova/editar doação, Minhas doações, Detalhe, Apoiar campanha
│   │   ├── organization/  Painel, Cadastro e verificação, Doações recebidas, Campanhas
│   │   ├── admin/         Verificação, Usuários, Organizações, Doações, Campanhas
│   │   └── shared/        Notificações, Meu perfil, ações sobre doações
│   └── lib/          rótulos dos enums, formatação, validação (CPF/CNPJ), erros de formulário
├── e2e/              testes Playwright
├── Dockerfile        build do Vite + nginx
└── nginx.conf        SPA (qualquer rota devolve o index.html)
```

### Telas

| Perfil | Rotas |
|---|---|
| Público | `/` (início + painel de impacto) · `/campanhas` · `/campanhas/:id` · `/entrar` · `/cadastro` · 404 |
| Doador | `/doador` · `/doador/doacoes` · `/doador/doacoes/nova` · `/doador/doacoes/:id` (linha do tempo, destino, agendamento, cancelamento) · `/doador/doacoes/:id/editar` · `/doador/campanhas/:id/apoiar` · `/doador/notificacoes` · `/doador/perfil` |
| Organização | `/organizacao` · `/organizacao/cadastro` (enviar, corrigir e reenviar) · `/organizacao/doacoes` · `/organizacao/doacoes/:id` · `/organizacao/campanhas` (+ `nova` e `:id/editar`) · `/organizacao/notificacoes` · `/organizacao/perfil` |
| Administrador | `/admin` (fila de verificação) · `/admin/organizacoes` · `/admin/usuarios` · `/admin/doacoes` (+ `:id`) · `/admin/campanhas` · `/admin/perfil` |

### Comportamento

- **Sessão:** o token JWT (curto) fica só em memória; a sessão é recuperada e renovada pelo cookie HttpOnly de atualização (`/api/auth/atualizar`). Se a renovação falhar (logout, conta desativada, expirou), o front encerra a sessão e volta ao login, que guarda a página para voltar depois.
- **Rotas por perfil:** sem login, o usuário vai para `/entrar`. Com o perfil errado, vai para o painel do próprio perfil.
- **Erros da API:** cada item de `erros[]` é ligado ao campo correspondente (borda vermelha, mensagem e `aria-invalid`). O campo `mensagem` aparece no topo quando não há campo correspondente (ex.: 409).
- **Validação dupla:** o navegador aplica as mesmas regras (RN02, RN03, RN04, RN13, CPF/CNPJ e senha), mas a API continua sendo a fonte da verdade (RNF05).
- **Acessibilidade:** contraste AA, foco visível, link "Pular para o conteúdo", rótulos ligados aos campos, diálogos com foco preso e Esc, e foco movido ao conteúdo ao trocar de página.

### Mudanças no back-end para o front

Nenhuma regra de negócio mudou, e os 40 testes do back-end continuam passando.

- **CORS:** política lida da variável `Cors__Origens` (`ConfiguracaoApi.AddCorsDoFrontEnd` e `Program.cs`).
- **`organizacaoNome` em `CampanhaResponse`:** campo somente leitura que mostra a organização nos cards públicos de campanha (`CampanhaService`, `Mapeamentos` e `IOrganizacaoRepositorio.ObterNomesAsync`).
- **Docker Compose:** novo serviço `frontend`. O `.dockerignore` da raiz passou a ignorar `frontend/`.

---

## Como rodar os testes

```powershell
dotnet test
```

A suíte tem **40 testes**, todos passando. Ela não precisa do Docker: os testes de integração sobem a API em memória com um banco InMemory isolado.

| Grupo | O que cobre |
|---|---|
| `Dominio/DoacaoTests` | RN02, RN03, RN04, RN05, RN06, RN07, RN08, RN09, RN13 |
| `Dominio/CampanhaEOrganizacaoTests` | RN10, RN11, fluxo de verificação, validação de CPF/CNPJ |
| `Integracao/AutenticacaoTests` | CA01, CA02, CA03, CA04 |
| `Integracao/OrganizacaoTests` | CA05, CA06, CA07 |
| `Integracao/DoacaoFluxoTests` | CA08, **CA09 (marcado "teste" no ERS)**, CA10, CA11, CA12, CA13, CA14 |
| `Integracao/CampanhaImpactoTests` | CA15, CA16, CA17, CA18 |
| `Integracao/TratamentoErrosTests` | CA20, formato de erro (RNF09), 404 padrão |

---

## Credenciais de exemplo

Criadas pela carga inicial com os valores do `.env.example`. Troque-as no `.env` antes de qualquer uso real.

| Perfil | E-mail | Senha | Observação |
|---|---|---|---|
| Administrador | `admin@semeie.org` | `Admin@12345` | variável `SEED_ADMIN_SENHA` |
| Doador (pessoa física) | `maria@semeie.org` | `Semeie@123` | Brasília |
| Doador (restaurante) | `restaurante@semeie.org` | `Semeie@123` | sujeito à RN13 |
| Organização verificada | `banco@semeie.org` | `Semeie@123` | Banco de Alimentos Asa Norte |
| Organização pendente | `instituto@semeie.org` | `Semeie@123` | aguarda aprovação |

A carga também cria a campanha **"Cestas de Natal"** e uma doação de arroz da Maria com status Cadastrada.

---

## Roteiro: fluxo completo de uma doação pelo Swagger

Abra http://localhost:8080/swagger.

Para agir como um usuário, faça login, copie o `token` da resposta, clique em **Authorize** e cole o token. Troque o token sempre que mudar de usuário.

1. **Login do doador:** `POST /api/auth/login` com `{"email": "maria@semeie.org", "senha": "Semeie@123"}` e autorize com o token.
2. **Cadastrar a doação:** `POST /api/doacoes`:
   ```json
   { "descricao": "Feijão carioca", "categoria": "Graos", "quantidade": 15, "unidade": "Kg",
     "dataValidade": "2027-06-30", "perecivel": false, "enderecoColeta": "QNM 12, Ceilândia" }
   ```
   Resposta 201 com status `Cadastrada`. Guarde o `id`.
3. **Ver destinos sugeridos:** `GET /api/doacoes/{id}/destinos-sugeridos`. Aparece o Banco de Alimentos Asa Norte (verificado, mesma cidade, aceita grãos). Guarde o `id` da organização.
4. **Escolher a organização:** `POST /api/doacoes/{id}/direcionamento` com `{"organizacaoId": "<id da organização>"}`. A organização tem 24 horas para responder.
5. **Login da organização:** `POST /api/auth/login` com `banco@semeie.org` / `Semeie@123` e autorize com o novo token.
6. **Ver doações recebidas:** `GET /api/doacoes/recebidas`.
7. **Aceitar:** `POST /api/doacoes/{id}/aceite`. Status `Aceita`.
8. **Agendar a coleta:** `POST /api/doacoes/{id}/agendamento` com `{"dataHoraColeta": "2026-12-01T14:00:00-03:00"}` (use uma data futura). Status `ColetaAgendada`.
9. **Registrar a coleta:** `POST /api/doacoes/{id}/coleta`. Status `Coletada`.
10. **Confirmar a entrega:** `POST /api/doacoes/{id}/entrega`. Status `Entregue`.
11. **Ver o impacto (sem login):** `GET /api/impacto`. A quantidade doada inclui os 15 kg.
12. **Ver as notificações do doador:** faça login de novo como Maria e chame `GET /api/notificacoes`. Há uma notificação para cada etapa.

**Testes de regra para mostrar na apresentação:**
- Repita o passo 10 em uma doação ainda `Cadastrada`: recebe **409** (RN07, não pular etapas).
- Cadastre uma doação com `dataValidade` no passado: recebe **400** indicando o campo (RN02).
- Faça login com `instituto@semeie.org` (organização pendente) e tente `POST /api/campanhas`: recebe **403** (RN01).
- Para apoiar uma campanha: `GET /api/campanhas` (público). Cadastre uma doação com `"categoria": "CestaBasica"` e `"unidade": "Cestas"` e chame `POST /api/doacoes/{id}/vinculo-campanha` com o `campanhaId`. Ao confirmar a entrega, o progresso da campanha aumenta (RN10).
- **Verificação de organização:** como administrador, chame `GET /api/admin/organizacoes?status=Pendente` e depois `POST /api/admin/organizacoes/{id}/aprovacao` ou `/reprovacao`.

---

## Endpoints

| Módulo | Método e rota | Perfil |
|---|---|---|
| Autenticação | `POST /api/auth/cadastro`, `POST /api/auth/login` | público |
| Conta | `GET`, `PUT`, `DELETE /api/usuarios/me` · `PUT /api/usuarios/me/senha` | autenticado |
| Organizações | `POST /api/organizacoes` · `GET/PUT /api/organizacoes/minha` | Organização |
| | `GET /api/organizacoes` (verificadas, filtros cidade/categoria) · `GET /api/organizacoes/{id}` | autenticado |
| Doações | `POST /api/doacoes` · `GET /minhas` · `PUT /{id}` · `GET /{id}/destinos-sugeridos` · `POST /{id}/direcionamento` · `POST /{id}/vinculo-campanha` | Doador |
| | `GET /recebidas` · `POST /{id}/aceite`, `/recusa`, `/coleta`, `/entrega` | Organização |
| | `POST /{id}/agendamento`, `/cancelamento` | Doador ou Organização |
| | `GET /{id}` | doador, organização de destino ou admin |
| Campanhas | `GET /api/campanhas` (filtros categoria/cidade) · `GET /api/campanhas/{id}` | público |
| | `POST /api/campanhas` · `GET /minhas` · `PUT /{id}` · `POST /{id}/encerramento` | Organização verificada |
| Notificações | `GET /api/notificacoes` · `PATCH /api/notificacoes/{id}/lida` | autenticado |
| Impacto | `GET /api/impacto` | público |
| Administração | `GET /api/admin/usuarios` · `GET` e `DELETE /api/admin/usuarios/{id}` | Administrador |
| | `GET /api/admin/organizacoes` · `POST /{id}/aprovacao` · `POST /{id}/reprovacao` · `DELETE /{id}` | Administrador |
| | `GET /api/admin/doacoes` · `GET /api/admin/campanhas` · `POST /api/admin/campanhas/{id}/cancelamento` | Administrador |

Todas as listagens aceitam `pagina` e `tamanhoPagina` (padrão 10, máximo 50).

Formato de erro:

```json
{
  "status": 400,
  "codigo": "DADOS_INVALIDOS",
  "mensagem": "RN02: não é permitido cadastrar alimento com validade vencida.",
  "erros": [ { "campo": "dataValidade", "mensagem": "RN02: não é permitido cadastrar alimento com validade vencida." } ]
}
```

---

## Decisões de projeto

Pontos em que o BRD e o ERS eram omissos:

- **Organização:** o representante cria uma conta com perfil `Organizacao` e depois cadastra a organização (uma por conta).
- **Doador:** informa `tipoDoador`. Pessoa física usa CPF; empresa e restaurante usam CNPJ, com os dígitos verificadores conferidos.
- **RN03:** quando o doador marca `perecivel`, a validade deve durar pelo menos 48 horas a partir do cadastro.
- **RN13:** vale para doadores do tipo `Restaurante`. Eles informam `preparadoEm` (no máximo 24 h atrás) e `expostoEmVitrine = true`.
- **RN06 e RN11 (prazos):** são verificadas a cada operação (aceite fora do prazo devolve 409; campanha vencida não aparece nem recebe doação). Uma tarefa em segundo plano, a cada 5 minutos, libera doações sem resposta (com notificação ao doador) e encerra campanhas vencidas.
- **Recusa:** a doação volta para `Cadastrada`, sem organização, e o motivo fica em `motivoRecusa`.
- **Cancelamento:** `Cancelada` é um estado final. O doador cancela até a coleta. A organização cancela uma doação já aceita, com motivo.
- **Vínculo com campanha:** a doação é enviada à organização da campanha e precisa ter a mesma categoria e unidade, para o progresso ser somado na mesma medida.
- **Impacto:** a quantidade doada é mostrada por unidade (kg, unidades, cestas), porque unidades diferentes não podem ser somadas. Também são devolvidas as organizações verificadas (como pede o RF26) e as **atendidas**, ou seja, as que receberam doação entregue (como no BRD).
- **Proximidade:** é a mesma cidade (premissa do ERS), sem diferenciar maiúsculas e minúsculas.
- **Exclusão:** é sempre lógica. Usuários e organizações são desativados, doações canceladas e campanhas encerradas ou canceladas.
- **Datas:** são gravadas em UTC.
