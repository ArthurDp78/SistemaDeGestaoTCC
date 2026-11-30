import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'tccs' },
  {
    path: 'tccs',
    title: 'TCCs · Gestão de TCCs',
    loadComponent: () => import('./features/tccs/lista/tcc-lista').then((m) => m.TccLista),
  },
];
