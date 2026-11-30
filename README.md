# Sistema de Gestão de TCCs

Sistema web para gerenciar Trabalhos de Conclusão de Curso (TCC), desenvolvido para o trabalho prático de
**GAC116 – Programação Web** (Implementação Front-end com Tecnologia Livre).

O repositório reúne as duas partes do sistema:

| Pasta | O que é |
| --- | --- |
| [`frontend/`](frontend) | Aplicação **Angular** (este é o trabalho do grupo) |
| [`backend/`](backend) | API REST em Django REST Framework, fornecida pela disciplina — cópia **sem alterações** de [ufla-prog-web/projeto-gestao-tccs](https://github.com/ufla-prog-web/projeto-gestao-tccs) (commit `d4d81fb`) |

## Funcionalidades

| Requisito do trabalho | Onde está |
| --- | --- |
| Listagem e busca de **TCCs** | `/tccs` — busca por título/resumo, chips de status com contagem, filtro por tipo, ordenação e paginação; os filtros ficam na URL (link compartilhável) |
| Listagem e busca de **Alunos, Professores, Cursos, Departamentos e Unidades Acadêmicas** | `/alunos`, `/professores`, `/cursos`, `/departamentos`, `/unidades-academicas` — com links para os TCCs de cada aluno/orientador |
| **Cadastro de TCCs** | `/tccs/novo` — formulário com validação e seleção com busca para aluno e professores (edição em `/tccs/:id/editar`) |
| **Alteração de status** | Seletor de status na listagem e nos detalhes (`PATCH`), com feedback por toast; linha do tempo do andamento nos detalhes |
| **Upload de PDF** | Arrastar-e-soltar, validação de tipo e tamanho (até 20 MB) e envio `multipart/form-data`; link para abrir o PDF na listagem e "Visualizar/Baixar" nos detalhes |
| **Dashboard de estatísticas** | `/dashboard` — resumo geral, destaques, gráficos e rankings a partir de `/api/tccs/estatisticas/` |

Também há detalhes do TCC, exclusão com diálogo de confirmação, tema claro/escuro automático, layout
responsivo e cuidados de acessibilidade (rótulos, foco visível, `aria-live`, navegação por teclado).

## Tecnologias (front-end)

- Angular 22 — componentes *standalone*, *signals*, novo *control flow* (`@if`/`@for`), rotas com *lazy loading* e
  filtros ligados aos *query params*
- TypeScript, SCSS (tema por variáveis CSS), RxJS, Reactive Forms
- Tipografia local via `@fontsource-variable` (Fraunces e Inter), sem depender de CDN
- Gráficos próprios em SVG/CSS, sem bibliotecas externas
- Testes unitários com Vitest (`ng test`)

## Como executar

### 1. Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows  (Linux/macOS: source venv/bin/activate)
pip install -r requirements.txt
python manage.py makemigrations core
python manage.py migrate
python load.py                 # popula dados iniciais
python manage.py runserver     # http://127.0.0.1:8000
```

### 2. Front-end

Pré-requisitos: Node.js 22.22+ (ou 24.15+) e npm.

```bash
cd frontend
npm install
npm start                      # http://localhost:4200
```

A URL da API é configurada em [`frontend/src/environments`](frontend/src/environments) (`apiUrl`, padrão
`http://127.0.0.1:8000/api`). O backend já libera CORS para qualquer origem.

```bash
npm test -- --watch=false      # testes unitários
npm run build                  # build de produção em frontend/dist/
```

## Estrutura do front-end

```
frontend/src/app/
├── core/                  # modelos tipados, serviços de API, toasts, confirmação e tratamento de erros
├── shared/                # componentes reutilizáveis (busca, seleção com busca, avatar, gráficos, migalhas…)
├── features/
│   ├── dashboard/
│   ├── tccs/              # lista, detalhe, formulário e seletor de status
│   └── entidades/         # listagem genérica configurável (alunos, professores, cursos…)
├── app.routes.ts          # rotas com lazy loading
└── app.ts                 # shell com navegação lateral responsiva
```

## Padrão de commits

O histórico segue o padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/):
`tipo(escopo): descrição` — com os tipos `feat`, `fix`, `refactor`, `style`, `test`, `docs` e `chore`.
