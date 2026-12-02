import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

/** Página exibida quando o endereço não corresponde a nenhuma rota. */
@Component({
  selector: 'app-nao-encontrada',
  imports: [RouterLink],
  styles: `
    :host {
      display: block;
      padding-top: clamp(12px, 3vw, 40px);
    }
    .erro404__mensagem {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 24px clamp(32px, 5vw, 80px);
      padding-bottom: 36px;
      border-bottom: 1px solid var(--text);
    }
    .erro404__codigo {
      font: 600 clamp(100px, 18vw, 240px)/0.82 var(--font-display);
      letter-spacing: -0.06em;
    }
    .erro404__texto {
      flex: 1 1 min(100%, 330px);
      max-width: 520px;
      display: grid;
      gap: 14px;
    }
    .erro404__texto h1 {
      font-size: clamp(30px, 5vw, 40px);
    }
    .erro404__texto .rotulo-tecnico {
      color: var(--danger);
    }
    .erro404__acoes {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 24px 0 32px;
    }
    .erro404__rota {
      color: var(--text-muted);
      font: 12px var(--font-mono);
      overflow-wrap: anywhere;
    }
  `,
  template: `
    <section>
      <div class="erro404__mensagem">
        <p class="erro404__codigo" aria-hidden="true">404</p>
        <div class="erro404__texto">
          <p class="rotulo-tecnico">Registro não localizado</p>
          <h1>Esta página não está no acervo</h1>
          <p class="muted">O endereço pode ter sido digitado errado, ou o trabalho foi excluído.</p>
        </div>
      </div>
      <div class="erro404__acoes">
        <a class="btn btn--primary" routerLink="/tccs">Ir para o acervo de TCCs</a>
        <a class="btn" routerLink="/dashboard">Voltar ao painel</a>
      </div>
      <p class="erro404__rota">{{ router.url }}</p>
    </section>
  `,
})
export class NaoEncontrada {
  protected readonly router = inject(Router);
}
