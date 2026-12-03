# web2-P1 — API REST de Usuários e Produtos

API REST desenvolvida para a disciplina de **Desenvolvimento Web 2**, construída com **Node.js, Express 5, TypeScript e TypeORM** sobre **MySQL**. O projeto implementa autenticação com **JWT**, recuperação de senha por e-mail, CRUD completo de usuários, produtos, categorias e situações, além de paginação, validação de dados, *migrations* e *seeds*.

---

## Sumário

- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Arquitetura e estrutura de pastas](#arquitetura-e-estrutura-de-pastas)
- [Modelo de dados](#modelo-de-dados)
- [Pré-requisitos](#pré-requisitos)
- [Instalação e execução](#instalação-e-execução)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Scripts disponíveis](#scripts-disponíveis)
- [Migrations e Seeds](#migrations-e-seeds)
- [Documentação da API](#documentação-da-api)
- [Autenticação](#autenticação)
- [Paginação](#paginação)
- [Fluxo de recuperação de senha](#fluxo-de-recuperação-de-senha)
- [Boas práticas adotadas](#boas-práticas-adotadas)
- [Autor](#autor)

---

## Funcionalidades

- Login com e-mail e senha, retornando um **token JWT** (validade de 7 dias).
- Rota para **validar token** de um usuário logado.
- **Cadastro, listagem, visualização, edição e exclusão** de:
  - Usuários
  - Situações de usuário (`situations`)
  - Produtos (`products`)
  - Categorias de produto (`product_categories`)
  - Situações de produto (`product_situations`)
- **Recuperação de senha** em três etapas, com envio de e-mail via SMTP (Nodemailer).
- **Hash de senha** com bcrypt.
- **Validação de entrada** com Yup, retornando todas as mensagens de erro de uma vez.
- **Paginação** reutilizável (`PaginationService`) com carregamento de relações.
- **Slug automático/validado** para produtos (slugify) e unicidade de campos-chave.
- **Migrations** versionadas e **seeds** para popular o banco com dados iniciais.

---

## Tecnologias

| Categoria | Tecnologia |
|---|---|
| Runtime | Node.js (ESM / `"type": "module"`) |
| Linguagem | TypeScript (modo `strict`) |
| Framework HTTP | Express 5 |
| ORM | TypeORM + `reflect-metadata` |
| Banco de dados | MySQL (driver `mysql2`) |
| Autenticação | `jsonwebtoken` + `bcrypt` / `bcryptjs` |
| Validação | Yup |
| E-mail | Nodemailer (testado com Mailtrap) |
| Utilitários | `slugify`, `cors`, `dotenv`, `concurrently` |

---

## Arquitetura e estrutura de pastas

O projeto segue uma organização em camadas simples: **controllers** definem as rotas, **entities** descrevem as tabelas, **services** concentram regras reutilizáveis e **middlewares** protegem as rotas.

```
web2-P1/
├── src/
│   ├── controllers/            # Rotas da API (Express Router)
│   │   ├── AuthController.ts
│   │   ├── UsersController.ts
│   │   ├── SituationsController.ts
│   │   ├── ProductsController.ts
│   │   ├── ProductCategoriesController.ts
│   │   ├── ProductSituationsController.ts
│   │   └── TestConnectionController.ts
│   ├── entity/                 # Entidades TypeORM
│   │   ├── Users.ts
│   │   ├── Situations.ts
│   │   ├── Products.ts
│   │   ├── ProductCategories.ts
│   │   └── ProductSituations.ts
│   ├── middlewares/
│   │   └── AuthMiddleware.ts   # verifyToken (valida o Bearer token JWT)
│   ├── migration/              # Migrations do banco de dados
│   ├── seeds/                  # Seeds com dados iniciais
│   ├── services/
│   │   ├── AuthService.ts      # Login e geração do JWT
│   │   └── PaginationService.ts
│   ├── data-source.ts          # Configuração e conexão do TypeORM
│   ├── run-seeds.ts            # Executa todos os seeds em ordem
│   └── index.ts                # Ponto de entrada (servidor Express)
├── .env.exemple                # Modelo das variáveis de ambiente
├── package.json
└── tsconfig.json
```

---

## Modelo de dados

```mermaid
erDiagram
    SITUATIONS ||--o{ USERS : "possui"
    PRODUCT_SITUATIONS ||--o{ PRODUCTS : "classifica"
    PRODUCT_CATEGORIES ||--o{ PRODUCTS : "agrupa"

    SITUATIONS {
        int id PK
        string nameSituation UK
        timestamp createdAt
        timestamp updatedAt
    }
    USERS {
        int id PK
        string name
        string email UK
        string password
        string recoverPassword UK
        int situationId FK
        timestamp createdAt
        timestamp updatedAt
    }
    PRODUCT_SITUATIONS {
        int id PK
        string name UK
        timestamp createdAt
        timestamp updatedAt
    }
    PRODUCT_CATEGORIES {
        int id PK
        string name UK
        timestamp createdAt
        timestamp updatedAt
    }
    PRODUCTS {
        int id PK
        string name
        string slug UK
        decimal price
        text description
        int productSituationId FK
        int productCategoryId FK
        timestamp createdAt
        timestamp updatedAt
    }
```

---

## Pré-requisitos

- [Node.js](https://nodejs.org/) 18 ou superior
- [npm](https://www.npmjs.com/)
- [MySQL](https://www.mysql.com/) 8 ou superior em execução
- Uma conta em um serviço SMTP de testes, como o [Mailtrap](https://mailtrap.io/) (necessário apenas para a recuperação de senha)

---

## Instalação e execução

```bash
# 1. Clonar o repositório
git clone https://github.com/Joaopauloengsoft/web2-P1.git
cd web2-P1

# 2. Instalar as dependências
npm install

# 3. Criar o arquivo de variáveis de ambiente
cp .env.exemple .env
# Edite o .env com os dados do seu banco e do seu servidor de e-mail

# 4. Criar o banco de dados no MySQL (use o mesmo nome definido em DB_DATABASE)
#    Exemplo: CREATE DATABASE nodeapi;

# 5. Compilar o TypeScript
npm run build

# 6. Executar as migrations (cria as tabelas)
npx typeorm migration:run -d dist/data-source.js

# 7. Popular o banco com dados iniciais (opcional)
node dist/run-seeds.js

# 8. Iniciar o servidor em modo de desenvolvimento
npm run start:watch
```

Com o servidor no ar, teste a conexão:

```
GET http://localhost:8080/test-connection
```

Resposta esperada:

```json
{ "message": "Conexão com API realizada com sucesso!" }
```

> O servidor usa a porta definida em `PORT` (o modelo de `.env` usa `8080`).

---

## Variáveis de ambiente

Copie `.env.exemple` para `.env` e ajuste os valores. **Nunca versione o `.env`** (ele já está no `.gitignore`).

| Variável | Descrição | Exemplo |
|---|---|---|
| `APP` | Nome do sistema, usado no assunto e no corpo dos e-mails | `JP System` |
| `PORT` | Porta do servidor | `8080` |
| `DB_DIALECT` | Tipo do banco de dados | `mysql` |
| `DB_HOST` | Host do banco | `localhost` |
| `DB_PORT` | Porta do banco | `3306` |
| `DB_DATABASE` | Nome do banco | `nodeapi` |
| `DB_USERNAME` | Usuário do banco | `root` |
| `DB_PASSWORD` | Senha do banco | `sua_senha` |
| `JWT_SECRET` | Chave secreta usada para assinar os tokens JWT | `uma_chave_longa_e_aleatoria` |
| `EMAIL_ADM` | E-mail do administrador do sistema | `admin@exemplo.com` |
| `EMAIL_FROM` | Remetente dos e-mails enviados | `no-reply@exemplo.com` |
| `EMAIL_HOST` | Servidor SMTP | `sandbox.smtp.mailtrap.io` |
| `EMAIL_PORT` | Porta do servidor SMTP | `2525` |
| `EMAIL_USER` | Usuário SMTP | `seu_usuario_smtp` |
| `EMAIL_PASS` | Senha SMTP | `sua_senha_smtp` |

---

## Scripts disponíveis

| Comando | O que faz |
|---|---|
| `npm run build` | Compila o TypeScript (`src/` → `dist/`) |
| `npm start` | Executa a versão compilada (`node dist/index.js`) |
| `npm run watch` | Recompila automaticamente ao salvar (`tsc --watch`) |
| `npm run start:watch` | Roda o `watch` e o servidor com `node --watch` ao mesmo tempo (desenvolvimento) |

---

## Migrations e Seeds

As migrations ficam em `src/migration/` e são carregadas a partir de `dist/migration/*.js`, por isso **é preciso compilar antes** (`npm run build`).

```bash
# Executar as migrations pendentes
npx typeorm migration:run -d dist/data-source.js

# Reverter a última migration
npx typeorm migration:revert -d dist/data-source.js

# Criar uma nova migration vazia
npx typeorm migration:create src/migration/NOME_DA_MIGRATION
```

### Seeds

```bash
node dist/run-seeds.js
```

Os seeds rodam em ordem (por causa das chaves estrangeiras) e **só inserem dados se a tabela estiver vazia**, então podem ser executados mais de uma vez com segurança:

1. `situations`: Ativo, Inativo, Pendente
2. `users`: três usuários de exemplo
3. `product_situations`: Disponível, Indisponível, Em estoque, Fora de estoque
4. `product_categories`
5. `products`

Usuário de exemplo criado pelo seed, **somente para desenvolvimento**:

| E-mail | Senha |
|---|---|
| `joao@gmail.com` | `123456` |

---

## Documentação da API

URL base: `http://localhost:8080`

Todas as requisições com corpo devem enviar `Content-Type: application/json`. Os erros de validação retornam status `400` com a lista de mensagens em `erros`.

### Autenticação e conta

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| `POST` | `/` | Não | Login (retorna dados do usuário e o token JWT) |
| `GET` | `/validate-token` | Sim | Valida o token enviado e retorna o `userId` |
| `POST` | `/recover-password` | Não | Gera a chave de recuperação e envia o e-mail |
| `POST` | `/validate-recover-password` | Não | Valida a chave de recuperação recebida |
| `PUT` | `/update-password` | Não | Define a nova senha usando a chave de recuperação |

### Usuários

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| `GET` | `/users` | Sim | Lista usuários (paginado) |
| `GET` | `/users/:id` | Sim | Visualiza um usuário |
| `POST` | `/users` | Sim | Cadastra um usuário |
| `PUT` | `/users/:id` | Sim | Edita um usuário |
| `DELETE` | `/users/:id` | Sim | Remove um usuário |

### Situações de usuário

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| `GET` | `/situations` | Não | Lista situações (paginado) |
| `GET` | `/situations/:id` | Não | Visualiza uma situação |
| `POST` | `/situations` | Não | Cadastra uma situação |
| `PUT` | `/situations/:id` | Não | Edita uma situação |
| `DELETE` | `/situations/:id` | Não | Remove uma situação |

### Produtos

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| `GET` | `/products` | Não | Lista produtos (paginado, com situação e categoria) |
| `GET` | `/products/:id` | Não | Visualiza um produto (com situação e categoria) |
| `POST` | `/products` | Não | Cadastra um produto |
| `PUT` | `/products/:id` | Não | Edita um produto |
| `DELETE` | `/products/:id` | Não | Remove um produto |

### Categorias e situações de produto

Seguem o mesmo padrão CRUD:

| Recurso | Rotas |
|---|---|
| Categorias | `GET/POST /product-categories` · `GET/PUT/DELETE /product-categories/:id` |
| Situações de produto | `GET/POST /product-situations` · `GET/PUT/DELETE /product-situations/:id` |

### Utilitário

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/test-connection` | Verifica se a API está respondendo |

### Exemplos de requisição

**Login**

```http
POST /
Content-Type: application/json

{
  "email": "joao@gmail.com",
  "password": "123456"
}
```

```json
{
  "mensagem": "Login realizado com sucesso!",
  "user": {
    "id": 1,
    "name": "João",
    "email": "joao@gmail.com",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Cadastrar usuário** (requer token)

```http
POST /users
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Maria",
  "email": "maria@exemplo.com",
  "password": "123456",
  "situationId": 1
}
```

Regras de validação: `name` com no mínimo 3 caracteres, `email` válido e único, `password` com no mínimo 6 caracteres e `situationId` obrigatório.

**Cadastrar produto**

```http
POST /products
Content-Type: application/json

{
  "name": "Teclado Mecânico",
  "slug": "teclado-mecanico",
  "description": "Teclado mecânico com switches azuis",
  "price": 249.9,
  "situation": 1,
  "category": 1
}
```

Regras de validação: `name` com no mínimo 3 caracteres; `slug` entre 3 e 255 caracteres e único; `description` com no mínimo 10 caracteres; `price` positivo com até 2 casas decimais; `situation` e `category` como IDs inteiros positivos.

**Listar produtos (página 2)**

```http
GET /products?page=2
```

---

## Autenticação

As rotas protegidas exigem o token JWT no cabeçalho `Authorization`, no formato **Bearer**:

```http
Authorization: Bearer <token>
```

O middleware `verifyToken` (`src/middlewares/AuthMiddleware.ts`) responde com `401` quando:

- o cabeçalho não é enviado (`Token não fornecido!`);
- o formato não é `Bearer <token>` (`Token inválido!`);
- o token é inválido ou expirou (`Token inválido ou expirado!`).

---

## Paginação

As rotas de listagem aceitam o parâmetro `page` (padrão `1`) e retornam **10 registros por página**, ordenados do mais recente para o mais antigo (`id DESC`).

```json
{
  "error": false,
  "data": [ ],
  "currentPage": 1,
  "lastPage": 3,
  "totalRecords": 27
}
```

Se `page` for menor que 1 ou maior que `lastPage`, a API responde com erro informando o intervalo válido. Uma tabela vazia conta como 1 página.

---

## Fluxo de recuperação de senha

1. **Solicitar** — `POST /recover-password` com o e-mail e a URL da tela de redefinição do front-end:

   ```json
   {
     "urlRecoverPassword": "http://localhost:3000/reset",
     "email": "joao@gmail.com"
   }
   ```

   A API gera uma chave aleatória, grava em `recoverPassword` e envia por e-mail um link no formato `urlRecoverPassword?email=...&key=...`.

2. **Validar a chave** — `POST /validate-recover-password`:

   ```json
   { "email": "joao@gmail.com", "recoverPassword": "chave-recebida" }
   ```

3. **Definir a nova senha** — `PUT /update-password`:

   ```json
   {
     "email": "joao@gmail.com",
     "recoverPassword": "chave-recebida",
     "password": "novaSenha123"
   }
   ```

   Após a atualização, a chave de recuperação é invalidada.

---

## Boas práticas adotadas

- Senhas armazenadas com **hash bcrypt**, nunca em texto puro.
- Chaves e credenciais fora do código, via **variáveis de ambiente**.
- **Validação centralizada** de entrada com Yup, antes de acessar o banco.
- **Paginação reutilizável** em um service dedicado.
- `synchronize: false` no TypeORM, com **migrations** controlando a evolução do schema.
- TypeScript em modo `strict`, com `noUncheckedIndexedAccess` e `exactOptionalPropertyTypes`.
- Seeds **idempotentes** (não duplicam dados).

---

## Autor

**João Paulo Botelho**
Estudante de Engenharia de Software, Centro Universitário Alfredo Nasser.

GitHub: [@Joaopauloengsoft](https://github.com/Joaopauloengsoft)
