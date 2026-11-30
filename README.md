# Sistema de Gestão de TCCs — Front-end

Front-end em **Angular** do Sistema de Gestão de Trabalhos de Conclusão de Curso (TCC), desenvolvido para o
trabalho prático de **GAC116 – Programação Web** (Implementação Front-end com Tecnologia Livre).

O aplicativo consome a API REST (Django REST Framework) disponível em
[ufla-prog-web/projeto-gestao-tccs](https://github.com/ufla-prog-web/projeto-gestao-tccs). O backend **não foi
alterado**.

## Funcionalidades

| Requisito do trabalho | Onde está |
| --- | --- |
| Listagem e busca de **TCCs** | `/tccs` — busca por título/resumo (servidor), filtros de status e tipo, paginação |
| Listagem e busca de **Alunos, Professores, Cursos, Departamentos e Unidades Acadêmicas** | `/alunos`, `/professores`, `/cursos`, `/departamentos`, `/unidades-academicas` |
| **Cadastro de TCCs** | `/tccs/novo` — formulário reativo com validação (edição em `/tccs/:id/editar`) |
| **Alteração de status** | Seletor de status na listagem e na página de detalhes (`PATCH`) |
| **Upload de PDF** | Campo de arquivo com arrastar-e-soltar, validação de tipo/tamanho e envio `multipart/form-data`; link "Abrir PDF" na listagem e "Visualizar/Baixar" nos detalhes |
| **Dashboard de estatísticas** | `/dashboard` — indicadores e gráficos (rosca e barras) a partir de `/api/tccs/estatisticas/` |

Extras: detalhes do TCC, edição e exclusão, tema claro/escuro automático, layout responsivo e acessível
(rótulos, foco visível, `aria-live`, navegação por teclado).

## Tecnologias

- Angular 22 (componentes *standalone*, *signals*, novo *control flow* `@if/@for`, rotas com *lazy loading*)
- TypeScript, SCSS, RxJS, Reactive Forms
- Testes unitários com Vitest (`ng test`)
- Gráficos próprios em SVG/CSS (sem bibliotecas externas)

## Como executar

### 1. Backend (Django REST Framework)

```bash
git clone https://github.com/ufla-prog-web/projeto-gestao-tccs
cd projeto-gestao-tccs
python -m venv venv
venv\Scripts\activate          # Windows  (Linux/macOS: source venv/bin/activate)
pip install -r requirements.txt
python manage.py makemigrations core
python manage.py migrate
python load.py                 # popula dados iniciais
python manage.py runserver     # http://127.0.0.1:8000
```

### 2. Front-end (este repositório)

Pré-requisitos: Node.js 22.22+ (ou 24.15+) e npm.

```bash
npm install
npm start                      # http://localhost:4200
```

A URL da API é configurada em [`src/environments`](src/environments) (`apiUrl`, padrão
`http://127.0.0.1:8000/api`). O backend já libera CORS para qualquer origem.

### Outros comandos

```bash
npm test -- --watch=false      # testes unitários
npm run build                  # build de produção em dist/
```

## Estrutura

```
src/app/
├── core/                  # modelos tipados, serviços de API e tratamento de erros
│   ├── models/
│   ├── services/          # ApiService, TccService, EntidadesService, ReferenciasService
│   └── http/
├── shared/                # componentes reutilizáveis (busca, paginação, gráficos, estados…)
├── features/
│   ├── dashboard/
│   ├── tccs/              # lista, detalhe, formulário e seletor de status
│   └── entidades/         # listagem genérica configurável (alunos, professores, cursos…)
├── app.routes.ts          # rotas com lazy loading
└── app.ts                 # shell com navegação lateral responsiva
```

## Padrão de commits

O histórico segue o padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/):
`tipo(escopo): descrição` — com os tipos `feat`, `fix`, `style`, `test`, `docs` e `chore`.
