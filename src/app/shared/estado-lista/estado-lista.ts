import { Component, input } from '@angular/core';

/**
 * Alterna entre os estados de uma listagem (carregando, erro, vazio) e o
 * conteúdo projetado. Evita repetir esse bloco em cada tela.
 */
@Component({
  selector: 'app-estado-lista',
  template: `
    @if (carregando()) {
      <div class="estado" role="status" aria-live="polite">
        <span class="spinner" aria-hidden="true"></span>
        <p>Carregando…</p>
      </div>
    } @else if (erro()) {
      <div class="alert alert--error" role="alert">{{ erro() }}</div>
    } @else if (vazio()) {
      <div class="estado">
        <p><strong>{{ mensagemVazia() }}</strong></p>
        <p class="muted">Tente outro termo de busca ou ajuste os filtros.</p>
      </div>
    } @else {
      <ng-content />
    }
  `,
  styles: `
    .estado {
      display: grid;
      justify-items: center;
      gap: 8px;
      padding: 48px 16px;
      text-align: center;
    }
    .spinner {
      width: 28px;
      height: 28px;
      border: 3px solid var(--border);
      border-top-color: var(--primary);
      border-radius: 50%;
      animation: giro 0.8s linear infinite;
    }
    @keyframes giro {
      to {
        transform: rotate(360deg);
      }
    }
  `,
})
export class EstadoLista {
  readonly carregando = input(false);
  readonly erro = input<string | null>(null);
  readonly vazio = input(false);
  readonly mensagemVazia = input('Nenhum registro encontrado.');
}
