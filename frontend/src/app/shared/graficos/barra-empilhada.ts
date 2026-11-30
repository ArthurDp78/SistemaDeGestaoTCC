import { Component, computed, input } from '@angular/core';

const PALETA = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-6)'];

interface Segmento {
  rotulo: string;
  valor: number;
  percentual: number;
  cor: string;
}

/**
 * Barra horizontal única dividida em segmentos proporcionais, com legenda.
 * Recebe um dicionário `{rótulo: quantidade}`.
 */
@Component({
  selector: 'app-barra-empilhada',
  template: `
    @if (total() > 0) {
      <div class="barra" role="img" [attr.aria-label]="descricao()">
        @for (s of segmentos(); track s.rotulo) {
          <span
            class="segmento"
            [style.flex-grow]="s.valor"
            [style.background]="s.cor"
            [title]="s.rotulo + ': ' + s.valor + ' (' + s.percentual + '%)'"
          ></span>
        }
      </div>
      <ul class="legenda">
        @for (s of segmentos(); track s.rotulo) {
          <li>
            <span class="marca" [style.background]="s.cor"></span>
            <span class="rotulo">{{ s.rotulo }}</span>
            <strong>{{ s.valor }}</strong>
            <span class="muted">{{ s.percentual }}%</span>
          </li>
        }
      </ul>
    } @else {
      <p class="muted">Sem dados para exibir.</p>
    }
  `,
  styles: `
    .barra {
      display: flex;
      height: 18px;
      gap: 3px;
      overflow: hidden;
      border-radius: 999px;
    }
    .segmento {
      flex-basis: 0;
      min-width: 6px;
      transition: flex-grow 0.4s ease;
    }
    .legenda {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 10px 24px;
      margin: 16px 0 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      grid-template-columns: 10px 1fr auto 38px;
      align-items: center;
      gap: 8px;
      font-size: 0.88rem;
    }
    .marca {
      width: 10px;
      height: 10px;
      border-radius: 50%;
    }
    .muted {
      text-align: right;
      font-size: 0.8rem;
    }
  `,
})
export class BarraEmpilhada {
  readonly dados = input.required<Record<string, number>>();
  /** Cores fixas por rótulo (opcional); os demais usam a paleta padrão. */
  readonly cores = input<Record<string, string>>({});

  protected readonly total = computed(() => Object.values(this.dados()).reduce((s, v) => s + v, 0));

  protected readonly segmentos = computed<Segmento[]>(() => {
    const total = this.total();
    return Object.entries(this.dados())
      .filter(([, v]) => v > 0)
      .map(([rotulo, valor], i) => ({
        rotulo,
        valor,
        percentual: Math.round((valor / total) * 100),
        cor: this.cores()[rotulo] ?? PALETA[i % PALETA.length],
      }));
  });

  protected readonly descricao = computed(() =>
    this.segmentos()
      .map((s) => `${s.rotulo}: ${s.valor}`)
      .join('; '),
  );
}
