import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageHeader } from '../../shared/page-header/page-header';

/** Página exibida quando o endereço não corresponde a nenhuma rota. */
@Component({
  selector: 'app-nao-encontrada',
  imports: [PageHeader, RouterLink],
  template: `
    <app-page-header
      rotulo="Erro 404"
      titulo="Página não encontrada"
      subtitulo="O endereço digitado não existe ou foi movido."
    >
      <a class="btn btn--primary" routerLink="/dashboard">Ir para o painel</a>
      <a class="btn" routerLink="/tccs">Ver TCCs</a>
    </app-page-header>
  `,
})
export class NaoEncontrada {}
