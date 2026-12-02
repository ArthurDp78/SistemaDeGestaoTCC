import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Confirmacao } from './shared/confirmacao/confirmacao';
import { Toasts } from './shared/toasts/toasts';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Toasts, Confirmacao],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly router = inject(Router);

  protected readonly menuAberto = signal(false);

  protected readonly navegacao = [
    { rota: '/dashboard', rotulo: 'Painel' },
    { rota: '/tccs', rotulo: 'TCCs' },
    { rota: '/alunos', rotulo: 'Alunos' },
    { rota: '/professores', rotulo: 'Professores' },
    { rota: '/cursos', rotulo: 'Cursos' },
    { rota: '/departamentos', rotulo: 'Departamentos' },
    { rota: '/unidades-academicas', rotulo: 'Unidades' },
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
