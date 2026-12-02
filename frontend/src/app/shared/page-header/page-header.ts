import { Component, input } from '@angular/core';

/** Cabeçalho padrão de página: título, subtítulo e área de ações (conteúdo projetado). */
@Component({
  selector: 'app-page-header',
  template: `
    <header>
      <div>
        @if (rotulo()) {
          <p class="rotulo">{{ rotulo() }}</p>
        }
        <h1>{{ titulo() }}</h1>
        @if (subtitulo()) {
          <p class="muted">{{ subtitulo() }}</p>
        }
      </div>
      <div class="acoes"><ng-content /></div>
    </header>
  `,
  styles: `
    header {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 16px;
      padding-bottom: 26px;
      margin-bottom: 24px;
      border-bottom: 1px solid var(--text);
    }
    .rotulo {
      margin-bottom: 10px;
      font-family: var(--font-mono);
      font-size: 0.72rem;
      font-weight: 500;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--text-muted);
    }
    h1 + p {
      margin-top: 8px;
      max-width: 60ch;
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
    }
  `,
})
export class PageHeader {
  readonly titulo = input.required<string>();
  readonly subtitulo = input('');
  /** Texto curto em caixa-alta acima do título (ex.: seção do sistema). */
  readonly rotulo = input('');
}
