import { Routes } from '@angular/router';
import { ChaveEntidade } from './features/entidades/entidades.config';

const listagemDe = (chave: ChaveEntidade, titulo: string) => ({
  path: chave,
  title: `${titulo} · Gestão de TCCs`,
  data: { entidade: chave },
  loadComponent: () =>
    import('./features/entidades/entidade-lista').then((m) => m.EntidadeLista),
});

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    title: 'Dashboard · Gestão de TCCs',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'tccs',
    title: 'TCCs · Gestão de TCCs',
    loadComponent: () => import('./features/tccs/lista/tcc-lista').then((m) => m.TccLista),
  },
  {
    path: 'tccs/novo',
    title: 'Novo TCC · Gestão de TCCs',
    loadComponent: () =>
      import('./features/tccs/formulario/tcc-formulario').then((m) => m.TccFormulario),
  },
  {
    path: 'tccs/:id/editar',
    title: 'Editar TCC · Gestão de TCCs',
    loadComponent: () =>
      import('./features/tccs/formulario/tcc-formulario').then((m) => m.TccFormulario),
  },
  {
    path: 'tccs/:id',
    title: 'Detalhes do TCC · Gestão de TCCs',
    loadComponent: () => import('./features/tccs/detalhe/tcc-detalhe').then((m) => m.TccDetalhe),
  },
  listagemDe('alunos', 'Alunos'),
  listagemDe('professores', 'Professores'),
  listagemDe('cursos', 'Cursos'),
  listagemDe('departamentos', 'Departamentos'),
  listagemDe('unidades-academicas', 'Unidades Acadêmicas'),
  {
    path: 'professores/:id',
    title: 'Perfil · Gestão de TCCs',
    loadComponent: () =>
      import('./features/perfis/perfil-professor').then((m) => m.PerfilProfessor),
  },
  {
    path: 'alunos/:id',
    title: 'Perfil · Gestão de TCCs',
    loadComponent: () => import('./features/perfis/perfil-aluno').then((m) => m.PerfilAluno),
  },
  {
    path: '**',
    title: 'Página não encontrada · Gestão de TCCs',
    loadComponent: () =>
      import('./features/nao-encontrada/nao-encontrada').then((m) => m.NaoEncontrada),
  },
];
