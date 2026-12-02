import { Component, input, output } from '@angular/core';

/**
 * Alterna entre os estados de uma tela (carregando, erro, vazio) e o conteúdo
 * projetado. Evita repetir esse bloco em cada página.
 */
@Component({
  selector: 'app-estado-lista',
  template: `
    @if (carregando()) {
      <div class="esqueleto" role="status" aria-live="polite">
        <span class="sr-only">Carregando…</span>
        @for (linha of linhas; track linha) {
          <div class="esqueleto__linha" aria-hidden="true">
            <span class="esqueleto__texto">
              <span class="bloco" [style.width.%]="70 - linha * 8"></span>
              <span class="bloco bloco--fino" [style.width.%]="45 + linha * 4"></span>
            </span>
            <span class="bloco bloco--fino bloco--coluna"></span>
            <span class="bloco bloco--fino bloco--coluna"></span>
          </div>
        }
      </div>
    } @else if (erro()) {
      <div class="erro" role="alert">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v5 M12 16.5v.01" />
        </svg>
        <div>
          <strong>Não foi possível carregar os dados</strong>
          <p>{{ erro() }}</p>
          @if (repetir()) {
            <button type="button" class="btn" (click)="tentarNovamente.emit()">
              Tentar novamente
            </button>
          }
        </div>
      </div>
    } @else if (vazio()) {
      <div class="vazio">
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <rect x="10" y="12" width="34" height="42" rx="4" />
          <path d="M18 24h18 M18 32h18 M18 40h10" />
          <circle cx="44" cy="40" r="9" />
          <path d="m51 47 7 7" />
        </svg>
        <p class="vazio__titulo">{{ mensagemVazia() }}</p>
        <p class="muted">{{ dica() }}</p>
      </div>
    } @else {
      <ng-content />
    }
  `,
  styles: `
    .esqueleto {
      display: grid;
      background: var(--surface);
    }
    .esqueleto__linha {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 12% 15%;
      align-items: center;
      gap: 16px;
      padding: 16px;
      border-bottom: 1px solid var(--border);
    }
    .esqueleto__texto {
      display: grid;
      flex: 1;
      gap: 8px;
    }
    .bloco {
      display: block;
      height: 14px;
      border-radius: 0;
      background: linear-gradient(
        90deg,
        var(--surface-2) 25%,
        var(--border) 50%,
        var(--surface-2) 75%
      );
      background-size: 200% 100%;
      animation: brilho 1.4s ease-in-out infinite;
    }
    .bloco--fino {
      height: 10px;
    }
    @keyframes brilho {
      to {
        background-position: -200% 0;
      }
    }
    .erro {
      display: flex;
      gap: 14px;
      align-items: flex-start;
      padding: 18px 20px;
      border: 1px solid var(--border);
      border-left: 3px solid var(--danger);
      border-radius: var(--radius);
      background: var(--surface);
      color: var(--danger);
    }
    .erro svg {
      flex: none;
      width: 24px;
      height: 24px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
    }
    .erro p {
      margin-top: 2px;
      color: var(--text);
      font-size: 0.9rem;
    }
    .erro .btn {
      margin-top: 12px;
    }
    .vazio {
      background: var(--surface);
      border: 1px dashed var(--border-control);
      display: grid;
      justify-items: center;
      gap: 6px;
      padding: 56px 16px;
      text-align: center;
    }
    .vazio svg {
      width: 72px;
      height: 72px;
      margin-bottom: 8px;
      fill: none;
      stroke: var(--text-muted);
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
      opacity: 0.7;
    }
    .vazio__titulo {
      font-family: var(--font-display);
      font-size: 1.15rem;
      font-weight: 600;
    }
  `,
})
export class EstadoLista {
  readonly carregando = input(false);
  readonly repetir = input(false);
  readonly tentarNovamente = output<void>();
  readonly erro = input<string | null>(null);
  readonly vazio = input(false);
  readonly mensagemVazia = input('Nenhum registro encontrado.');
  readonly dica = input('Tente outro termo de busca ou ajuste os filtros.');

  protected readonly linhas = [0, 1, 2, 3, 4];
}
