# InsightStore

Plataforma Full Stack de comercialização de produtos digitais, com autenticação de usuários, integração com gateway de pagamentos via Pix e gerenciamento de transações.

## Demonstração

- **Aplicação:** [https://insightstore.duckdns.org](https://insightstore.duckdns.org)
- **Repositório:** [https://github.com/gadu-vit/insightstore](https://github.com/gadu-vit/insightstore)

> Projeto demonstrativo. Todos os pagamentos são realizados em ambiente de testes, sem movimentação financeira real.

## 1. Objetivo

O InsightStore foi desenvolvido como parte de um desafio técnico para uma vaga de Desenvolvedor Full Stack Júnior.

O projeto simula uma loja de produtos digitais voltados à inteligência de mercado, permitindo que usuários realizem compras, acompanhem o status dos pagamentos e consultem seu histórico de transações.

A proposta é demonstrar conhecimentos em desenvolvimento Full Stack, integração com APIs externas, persistência de dados, autenticação, segurança, testes automatizados e implantação em nuvem.

## 2. Funcionalidades

- Catálogo de produtos digitais.
- Cadastro, login e logout de usuários.
- Autenticação baseada em sessões.
- Checkout com pagamento via Pix.
- Integração com o gateway Juntos Se Faz.
- Geração e cópia do código Pix simulado.
- Consulta do status dos pagamentos.
- Simulação de aprovação e recusa de pagamentos.
- Histórico individual de compras.
- Campanha promocional com descontos e expiração automática.
- Prevenção de transações duplicadas por meio de idempotência.
- Interface responsiva.
- Feedback visual e tratamento de erros.

## 3. Tecnologias utilizadas

| Categoria          | Tecnologias                                 |
| ------------------ | ------------------------------------------- |
| Back-end           | Node.js, TypeScript e Express               |
| Front-end          | EJS, HTML5, CSS3 e JavaScript               |
| Banco de dados     | PostgreSQL                                  |
| Integração com API | Axios                                       |
| Autenticação       | Express Session, bcrypt e connect-pg-simple |
| Segurança          | Helmet e Express Rate Limit                 |
| Testes             | Node.js Test Runner e Supertest             |
| Containerização    | Docker e Docker Compose                     |
| Infraestrutura     | AWS EC2 e Ubuntu                            |
| Proxy reverso      | Caddy                                       |
| HTTPS              | Let's Encrypt                               |
| DNS                | DuckDNS                                     |
| Versionamento      | Git e GitHub                                |

## 4. Arquitetura

A aplicação utiliza uma arquitetura monolítica modular, com separação de responsabilidades entre rotas, controllers, services, middlewares e configurações.

O Express é responsável pelo processamento das requisições HTTP e pela renderização das páginas utilizando EJS.

Os services concentram as regras de negócio, o acesso ao PostgreSQL e a comunicação com o gateway de pagamentos.

O fluxo simplificado da aplicação é:

```text
Navegador
    |
    v
Express / EJS
    |
    v
Rotas e Middlewares
    |
    v
Controllers
    |
    v
Services
    |
    +-------------------+
    |                   |
    v                   v
PostgreSQL        Gateway Juntos Se Faz
```

Essa organização facilita a manutenção, os testes e a evolução do projeto sem introduzir complexidade desnecessária.

## 5. Estrutura do projeto

```text
insightstore/
├── database/
│   ├── schema.sql
│   ├── seed.sql
│   ├── black_friday.sql
│   ├── migration_black_friday.sql
│   └── migration_idempotency.sql
├── scripts/
│   ├── test-database.ts
│   └── test-gateway.ts
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   ├── public/
│   │   ├── css/
│   │   └── js/
│   ├── routes/
│   ├── services/
│   ├── types/
│   ├── views/
│   ├── app.ts
│   └── server.ts
├── tests/
├── .dockerignore
├── .env.example
├── .gitignore
├── docker-compose.yml
├── Dockerfile
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

## 6. Como executar localmente

### Pré-requisitos

- Git.
- Docker e Docker Compose.
- Node.js 24 e npm, caso seja necessário executar o projeto ou os testes diretamente no ambiente local.
- Token de acesso ao ambiente de testes do gateway Juntos Se Faz.

### 6.1. Clonar o repositório

```bash
git clone https://github.com/gadu-vit/insightstore.git
cd insightstore
```

### 6.2. Configurar as variáveis de ambiente

Crie um arquivo `.env` a partir do arquivo `.env.example`.

No Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

No Linux ou macOS:

```bash
cp .env.example .env
```

Preencha as variáveis conforme a seção de configuração abaixo.

### 6.3. Iniciar a aplicação

Com o Docker em execução:

```bash
docker compose up -d --build
```

O Docker Compose será responsável por:

- Construir a imagem da aplicação.
- Inicializar o PostgreSQL.
- Criar as tabelas do banco de dados na primeira execução.
- Cadastrar os produtos iniciais.
- Inicializar o servidor Node.js.

Acesse:

```text
http://localhost:3000
```

Para verificar os containers:

```bash
docker compose ps
```

Para acompanhar os logs:

```bash
docker compose logs -f app
```

Para interromper a aplicação:

```bash
docker compose stop
```

Os dados permanecem armazenados no volume do PostgreSQL.

### 6.4. Execução em ambiente de desenvolvimento

Alternativamente, é possível executar somente o banco de dados no Docker e iniciar o Node.js localmente.

```bash
docker compose stop app
docker compose up -d postgres
npm ci
npm run dev
```

Nesse cenário, mantenha `DB_HOST=localhost` no arquivo `.env`.

## 7. Variáveis de ambiente

| Variável         | Descrição                                |
| ---------------- | ---------------------------------------- |
| PORT             | Porta da aplicação                       |
| NODE_ENV         | Ambiente de execução                     |
| APP_ORIGIN       | Origem autorizada para requisições à API |
| GATEWAY_BASE_URL | URL base do gateway de pagamentos        |
| GATEWAY_TOKEN    | Token de autenticação do gateway         |
| DB_HOST          | Host do PostgreSQL                       |
| DB_PORT          | Porta do PostgreSQL                      |
| DB_USER          | Usuário do banco de dados                |
| DB_PASSWORD      | Senha do banco de dados                  |
| DB_NAME          | Nome do banco de dados                   |
| SESSION_SECRET   | Chave secreta utilizada nas sessões      |

Exemplo de configuração local:

```env
PORT=3000
NODE_ENV=development
APP_ORIGIN=http://localhost:3000

GATEWAY_BASE_URL=https://www.juntosefaz.com.br/gateway/api/v1
GATEWAY_TOKEN=SEU_TOKEN

DB_HOST=localhost
DB_PORT=5432
DB_USER=insightstore
DB_PASSWORD=SUA_SENHA
DB_NAME=insightstore

SESSION_SECRET=SUA_CHAVE_SECRETA
```

Ao executar a aplicação pelo Docker Compose, o host do banco é configurado automaticamente para o serviço `postgres`.

Uma chave secreta aleatória pode ser gerada com:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

As credenciais reais não devem ser adicionadas ao repositório.

## 8. Integração com o gateway de pagamentos

O gateway escolhido foi o **Juntos Se Faz**, utilizando seu ambiente de staging.

A comunicação é realizada exclusivamente pelo back-end, por meio do Axios, utilizando autenticação Bearer Token.

### Fluxo de pagamento

1. O usuário seleciona um produto.
2. A aplicação verifica sua autenticação.
3. O usuário confirma a compra no checkout.
4. O back-end consulta e valida o preço do produto.
5. Uma requisição é enviada ao gateway.
6. O gateway retorna o identificador do pagamento e o código Pix simulado.
7. A transação é armazenada no PostgreSQL.
8. O usuário pode consultar, aprovar ou recusar o pagamento simulado.
9. O status é atualizado no banco de dados.

### Endpoints utilizados no gateway

| Método | Endpoint               | Finalidade                |
| ------ | ---------------------- | ------------------------- |
| GET    | /health                | Verificar disponibilidade |
| POST   | /payments              | Criar pagamento           |
| GET    | /payments/\:id         | Consultar pagamento       |
| POST   | /payments/\:id/approve | Simular aprovação         |
| POST   | /payments/\:id/decline | Simular recusa            |

### Status dos pagamentos

| Status   | Descrição            |
| -------- | -------------------- |
| pending  | Aguardando pagamento |
| approved | Pagamento aprovado   |
| declined | Pagamento recusado   |
| failed   | Falha no pagamento   |

O gateway opera em ambiente simulado e não mantém um histórico persistente das transações. Por esse motivo, o PostgreSQL é utilizado como fonte de referência para o estado das compras no InsightStore.

Os códigos Pix gerados não são válidos para pagamentos reais.

## 9. API REST

### Aplicação

| Método | Endpoint    | Descrição                              |
| ------ | ----------- | -------------------------------------- |
| GET    | /api/health | Verificar disponibilidade da aplicação |

### Autenticação

| Método | Endpoint           | Autenticação | Descrição          |
| ------ | ------------------ | ------------ | ------------------ |
| POST   | /api/auth/register | Não          | Cadastrar usuário  |
| POST   | /api/auth/login    | Não          | Autenticar usuário |
| POST   | /api/auth/logout   | Sim          | Encerrar sessão    |
| GET    | /api/auth/session  | Sim          | Verificar sessão   |

### Pagamentos

| Método | Endpoint                   | Autenticação | Descrição           |
| ------ | -------------------------- | ------------ | ------------------- |
| POST   | /api/payments              | Sim          | Criar pagamento     |
| GET    | /api/payments/\:id         | Sim          | Consultar pagamento |
| POST   | /api/payments/\:id/approve | Sim          | Simular aprovação   |
| POST   | /api/payments/\:id/decline | Sim          | Simular recusa      |

### Exemplo de cadastro

```json
{
  "name": "Usuario Teste",
  "email": "usuario@example.com",
  "password": "SenhaTeste123",
  "confirmPassword": "SenhaTeste123"
}
```

### Exemplo de login

```json
{
  "email": "usuario@example.com",
  "password": "SenhaTeste123"
}
```

### Exemplo de criação de pagamento

```json
{
  "productId": 1,
  "method": "pix",
  "idempotencyKey": "550e8400-e29b-41d4-a716-446655440000",
  "expectedPriceCents": 3990
}
```

O valor esperado deve corresponder ao preço vigente do produto. O valor efetivamente cobrado é calculado pelo servidor.

As requisições autenticadas utilizam cookies de sessão. Requisições que modificam dados também devem apresentar o cabeçalho `Origin` correspondente ao `APP_ORIGIN` configurado.

### Principais códigos HTTP

| Código | Significado                          |
| ------ | ------------------------------------ |
| 200    | Requisição realizada com sucesso     |
| 201    | Recurso criado                       |
| 400    | Dados inválidos                      |
| 401    | Autenticação necessária ou inválida  |
| 403    | Requisição não autorizada            |
| 404    | Recurso não encontrado               |
| 409    | Conflito de dados ou estado          |
| 413    | Requisição acima do limite permitido |
| 429    | Limite de requisições excedido       |
| 500    | Erro interno                         |

## 10. Banco de dados

O PostgreSQL é utilizado para armazenar os dados da aplicação.

| Tabela       | Responsabilidade                              |
| ------------ | --------------------------------------------- |
| users        | Usuários e hashes de senhas                   |
| products     | Produtos, preços e configurações promocionais |
| transactions | Pagamentos, valores, identificadores e status |
| sessions     | Sessões de autenticação                       |

Os relacionamentos são definidos por chaves primárias e estrangeiras.

Os valores monetários são armazenados em centavos, utilizando números inteiros, para reduzir problemas relacionados à precisão de valores monetários.

A criação e a atualização das transações utilizam operações transacionais do PostgreSQL.

## 11. Segurança

Foram implementadas as seguintes medidas de segurança:

- Hash de senhas utilizando bcrypt.
- Consultas SQL parametrizadas.
- Autenticação baseada em sessões.
- Armazenamento de sessões no PostgreSQL.
- Cookies HttpOnly, SameSite e Secure em produção.
- Regeneração da sessão após autenticação.
- Validação dos dados recebidos pelo back-end.
- Autorização baseada na propriedade das transações.
- Proteção de cabeçalhos HTTP utilizando Helmet.
- Limitação de requisições utilizando rate limiting.
- Proteção contra CSRF por validação da origem das requisições.
- Limitação do tamanho dos dados recebidos.
- Cálculo dos preços no servidor.
- Prevenção de pagamentos duplicados por idempotência local.
- Utilização de variáveis de ambiente para credenciais.
- Exclusão de arquivos confidenciais do Git e do contexto de construção do Docker.
- Comunicação HTTPS no ambiente hospedado.

Na infraestrutura AWS, as portas da aplicação e do PostgreSQL permanecem restritas à interface local. O acesso público à aplicação ocorre por meio do proxy reverso Caddy.

## 12. Campanha promocional

O projeto inclui uma campanha promocional com descontos individuais por produto.

Os descontos são armazenados no banco de dados e possuem uma data de expiração. Após essa data, os produtos retornam automaticamente aos preços originais.

Para ativar a campanha configurada no projeto, execute:

```bash
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U insightstore -d insightstore < database/black_friday.sql
```

No Windows PowerShell:

```powershell
Get-Content database/black_friday.sql | docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U insightstore -d insightstore
```

A campanha atual está configurada para permanecer ativa até o final de 15/12/2026, no horário de Brasília.

As alterações promocionais não modificam os valores das transações realizadas anteriormente.

## 13. Testes automatizados

Os testes foram desenvolvidos utilizando Node.js Test Runner e Supertest.

| Arquivo           | Escopo                                          |
| ----------------- | ----------------------------------------------- |
| health.test.ts    | Disponibilidade da aplicação                    |
| auth.test.ts      | Cadastro, login, logout e sessões               |
| payment.test.ts   | Criação, consulta e atualização de pagamentos   |
| security.test.ts  | Autorização, CSRF, rate limiting e idempotência |
| promotion.test.ts | Descontos, expiração e validação de preços      |

### Configuração do ambiente de testes

Instale as dependências:

```bash
npm ci
```

Inicie o PostgreSQL:

```bash
docker compose up -d postgres
```

Crie um banco separado para os testes:

```bash
docker compose exec postgres psql -U insightstore -d postgres -c "CREATE DATABASE insightstore_test;"
```

Execute os scripts de criação das tabelas e cadastro dos produtos nesse banco.

No Linux ou macOS:

```bash
docker compose exec -T postgres psql -U insightstore -d insightstore_test < database/schema.sql

docker compose exec -T postgres psql -U insightstore -d insightstore_test < database/seed.sql
```

No Windows PowerShell:

```powershell
Get-Content database/schema.sql | docker compose exec -T postgres psql -U insightstore -d insightstore_test

Get-Content database/seed.sql | docker compose exec -T postgres psql -U insightstore -d insightstore_test
```

Crie um arquivo `.env.test` a partir do `.env` e altere:

```env
NODE_ENV=test
DB_HOST=localhost
DB_NAME=insightstore_test
```

Mantenha as demais configurações necessárias, incluindo um token válido do gateway de staging.

Execute:

```bash
npm test
```

Os testes utilizam um banco separado para evitar alterações nos dados da aplicação principal. Os testes de integração com pagamentos dependem da disponibilidade do gateway externo.

### Outras verificações

```bash
npm run typecheck
npm run build
npm audit --omit=dev
```

## 14. Deploy na AWS

A aplicação foi implantada em uma instância Amazon EC2 utilizando Ubuntu, Docker e Docker Compose.

O Caddy atua como proxy reverso e é responsável pela configuração e renovação automática do certificado HTTPS.

```text
Internet
    |
    | HTTPS
    v
DuckDNS / Domínio
    |
    v
AWS EC2
    |
    v
Caddy
    |
    v
Container InsightStore
    |
    +--------------------+
    |                    |
    v                    v
Container PostgreSQL   Gateway de pagamentos
```

A infraestrutura utiliza:

- Amazon EC2.
- Ubuntu.
- Docker e Docker Compose.
- Volume persistente para o PostgreSQL.
- Security Group com restrição de portas.
- Acesso administrativo via SSH.
- DuckDNS.
- Caddy e Let's Encrypt.

A aplicação está disponível em:

[https://insightstore.duckdns.org](https://insightstore.duckdns.org)

## 15. Utilização de inteligência artificial

### 15.1. Ferramenta utilizada

Durante o desenvolvimento do InsightStore, foi utilizado o ChatGPT, da OpenAI, como ferramenta de apoio técnico, aprendizado e produtividade.

### 15.2. Etapas de utilização

A inteligência artificial foi utilizada em diferentes etapas do projeto, desde o planejamento da arquitetura até a implementação, revisão, validação, containerização e implantação da aplicação em nuvem.

Seu uso também auxiliou na compreensão de determinados pontos da documentação do gateway Juntos Se Faz, especialmente em relação ao funcionamento do ambiente de staging e ao comportamento dos pagamentos simulados.

### 15.3. Funcionalidades e trechos de código desenvolvidos com auxílio de IA

| Área                     | Contribuição da IA                                                                                                                                                                                                                     |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arquitetura              | Discussão sobre a arquitetura, organização das pastas e separação de responsabilidades.                                                                                                                                                |
| Integração com o gateway | Auxílio na interpretação da documentação e compreensão do ambiente de staging.                                                                                                                                                         |
| Front-end e EJS          | Orientação sobre a utilização do EJS, tecnologia com a qual ainda não possuía experiência.                                                                                                                                             |
| Services                 | Auxílio na escrita e estruturação dos services para agilizar o desenvolvimento das regras de negócio.                                                                                                                                  |
| Autenticação             | Apoio na configuração das sessões e no armazenamento destas no PostgreSQL.                                                                                                                                                             |
| Design                   | Sugestões para a disposição das cores e composição visual da interface.                                                                                                                                                                |
| Checkout                 | Orientação e auxílio na implementação do fluxo de checkout, por se tratar de uma funcionalidade com a qual ainda não possuía experiência prática.                                                                                      |
| Segurança                | Auxílio na implementação de rate limiting, limitação do tamanho das requisições, proteção contra CSRF e idempotência de pagamentos.                                                                                                    |
| Testes automatizados     | Orientação na elaboração e implementação dos testes, por se tratar de um conhecimento que ainda estou desenvolvendo.                                                                                                                   |
| Containerização          | Auxílio na elaboração do Dockerfile e na configuração do Docker Compose, incluindo a comunicação entre os containers, persistência dos dados e inicialização dos serviços.                                                             |
| Deploy na AWS            | Orientação na configuração da instância EC2, preparação do ambiente Ubuntu, configuração das regras de acesso, implantação dos containers, configuração do domínio, proxy reverso com Caddy e disponibilização da aplicação via HTTPS. |

### 15.4. Finalidade da utilização

A utilização da inteligência artificial teve como principais objetivos:

- Otimizar o tempo de desenvolvimento, considerando o prazo de entrega do desafio técnico.
- Complementar meus conhecimentos técnicos.
- Aprender novas tecnologias e compreender funcionalidades com as quais ainda não possuía experiência prática.
- Auxiliar na identificação e resolução de erros.
- Incorporar boas práticas de desenvolvimento, organização e segurança.
- Aprofundar meus conhecimentos em containerização, infraestrutura e implantação de aplicações em nuvem.
- Compreender as soluções implementadas e suas respectivas finalidades dentro da aplicação.

### 15.5. Revisão, validação e testes

Os códigos e as sugestões gerados com auxílio de inteligência artificial foram analisados, adaptados e testados por mim ao longo do desenvolvimento.

O processo de validação incluiu:

- Revisão dos trechos de código e esclarecimento de dúvidas sobre seu funcionamento.
- Adequação das sugestões à estrutura e às necessidades do projeto.
- Testes manuais das funcionalidades e dos fluxos de navegação.
- Validação da integração com o gateway Juntos Se Faz em ambiente de staging.
- Verificação da persistência dos dados no PostgreSQL.
- Execução de testes automatizados de autenticação, pagamentos, segurança e regras promocionais.
- Verificação de tipagem e compilação do código TypeScript.
- Auditoria das dependências de produção.
- Validação da construção das imagens e da execução dos containers Docker.
- Testes de inicialização da aplicação em um ambiente Docker limpo e verificação da persistência dos dados após a reinicialização dos containers.
- Configuração e execução do deploy na AWS.
- Validação do acesso público à aplicação via HTTPS e testes das funcionalidades no ambiente hospedado.

Os erros identificados durante os testes foram analisados e corrigidos, com novas validações após os ajustes.

A inteligência artificial foi utilizada como ferramenta de apoio ao desenvolvimento e ao aprendizado, permanecendo sob minha responsabilidade as decisões de implementação, a configuração dos ambientes, a execução dos testes e a validação das funcionalidades entregues.

## 16. Limitações e melhorias futuras

Por se tratar de um desafio técnico, algumas funcionalidades foram mantidas fora do escopo inicial:

- Processamento de pagamentos reais.
- Recuperação de senha.
- Integração com gateways adicionais.
- Recebimento de webhooks.
- Painel administrativo.
- Entrega automatizada dos produtos digitais.
- Pipeline de integração e entrega contínua.
- Testes automatizados de interface.
- Monitoramento e backups automatizados.

Essas funcionalidades representam possibilidades de evolução da aplicação.

## 17. Considerações finais

O InsightStore reúne os principais componentes de uma aplicação Full Stack, desde a interface e as regras de negócio até a integração com serviços externos, persistência de dados, segurança, testes e implantação em nuvem.

O projeto prioriza funcionalidade, organização, segurança e simplicidade, considerando o contexto e os objetivos do desafio técnico.
