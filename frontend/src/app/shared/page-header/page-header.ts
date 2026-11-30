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
      margin-bottom: 24px;
    }
    .rotulo {
      margin-bottom: 4px;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--accent);
    }
    h1 + p {
      margin-top: 4px;
      max-width: 60ch;
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
  `,
})
export class PageHeader {
  readonly titulo = input.required<string>();
  readonly subtitulo = input('');
  /** Texto curto em caixa-alta acima do título (ex.: seção do sistema). */
  readonly rotulo = input('');
}
