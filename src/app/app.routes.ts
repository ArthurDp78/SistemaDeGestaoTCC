import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'tccs' },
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
];
