# SaaS de Gestão para Academias

Sistema de gestão desenvolvido para facilitar a administração de pequenas academias, centralizando informações de alunos e, futuramente, o controle de mensalidades e pagamentos.

**Status:** Em desenvolvimento.

## Objetivo

Desenvolver uma aplicação que ajude pequenas academias a organizar seus alunos, acompanhar situações cadastrais e simplificar a gestão financeira.

O projeto também tem como objetivo aplicar conhecimentos de desenvolvimento Backend na construção de uma solução para um problema real.

## Tecnologias utilizadas

- **Node.js** — ambiente de execução.
- **TypeScript** — tipagem estática.
- **Express** — construção da API REST.
- **PostgreSQL** — banco de dados relacional.
- **Git e GitHub** — versionamento de código.

## Funcionalidades implementadas

### Gerenciamento de alunos (CRUD)

- Cadastro de alunos.
- Listagem de alunos.
- Atualização de informações.
- Inativação de alunos por exclusão lógica.
- Validação de dados.
- Consultas parametrizadas ao PostgreSQL.
- Tratamento de erros nas requisições.

### Status dos alunos

- ATIVO
- AFASTADO
- INATIVO

## 🗄️ Banco de dados

O projeto utiliza PostgreSQL, com um schema chamado `academia`.

Principais tabelas:

- `alunos`: armazena os dados cadastrais dos alunos.
- `mensalidades`: estrutura destinada ao controle de cobranças e pagamentos.

## Como executar o projeto

### 1. Pré-requisitos

- Node.js instalado.
- PostgreSQL instalado.
- Git instalado.

### 2. Clone o repositório

```bash
git clone URL_DO_SEU_REPOSITORIO
```

Entre na pasta do projeto:

```bash
cd SaaS/backend
```

### 3. Instale as dependências

```bash
npm install
```

### 4. Configure as variáveis de ambiente

Crie um arquivo `.env` dentro da pasta `backend`, utilizando como referência:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=academia
DB_USER=postgres
DB_PASSWORD=sua_senha
```

Configure o PostgreSQL e crie o banco de dados, o schema e as tabelas necessárias antes de iniciar a API.

### 5. Compile o TypeScript

```bash
npx tsc
```

### 6. Inicie o servidor

```bash
node dist/index.js
```

A API estará disponível em:

```text
http://localhost:3000
```

## Rotas da API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/` | Verifica o funcionamento da API |
| GET | `/alunos` | Lista os alunos |
| POST | `/alunos` | Cadastra um aluno |
| PUT | `/alunos/:id` | Atualiza um aluno |
| DELETE | `/alunos/:id` | Inativa um aluno |

## Próximas funcionalidades

- [ ] Gerenciamento de mensalidades.
- [ ] Registro de pagamentos.
- [ ] Controle de vencimentos e inadimplência.
- [ ] Dashboard administrativo.
- [ ] Autenticação de usuários.
- [ ] Proteção de rotas.
- [ ] Desenvolvimento do Frontend.
- [ ] Deploy da aplicação.

## Desenvolvimento

Projeto desenvolvido como parte da minha jornada de evolução em desenvolvimento de software, com foco em Backend, arquitetura de aplicações, banco de dados e resolução de problemas reais.