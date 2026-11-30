import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Confirmacao } from './shared/confirmacao/confirmacao';
import { Toasts } from './shared/toasts/toasts';

interface ItemMenu {
  rota: string;
  rotulo: string;
  /** Caminho SVG (viewBox 24x24, traço) do ícone. */
  icone: string;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Toasts, Confirmacao],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly router = inject(Router);

  protected readonly menuAberto = signal(false);

  protected readonly principal: ItemMenu[] = [
    {
      rota: '/dashboard',
      rotulo: 'Dashboard',
      icone: 'M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z',
    },
    {
      rota: '/tccs',
      rotulo: 'TCCs',
      icone:
        'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M16 13H8 M16 17H8 M10 9H8',
    },
  ];

  protected readonly cadastros: ItemMenu[] = [
    {
      rota: '/alunos',
      rotulo: 'Alunos',
      icone: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    },
    {
      rota: '/professores',
      rotulo: 'Professores',
      icone:
        'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
    },
    {
      rota: '/cursos',
      rotulo: 'Cursos',
      icone: 'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z',
    },
    {
      rota: '/departamentos',
      rotulo: 'Departamentos',
      icone: 'M12 2 2 7l10 5 10-5z M2 17l10 5 10-5 M2 12l10 5 10-5',
    },
    {
      rota: '/unidades-academicas',
      rotulo: 'Unidades Acadêmicas',
      icone: 'M3 21h18 M5 21V7l8-4v18 M19 21V11l-6-4 M9 9v.01 M9 13v.01 M9 17v.01',
    },
  ];

  constructor() {
    // Fecha o menu (mobile) ao navegar.
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.menuAberto.set(false));
  }

  protected alternarMenu(): void {
    this.menuAberto.update((aberto) => !aberto);
  }
}
