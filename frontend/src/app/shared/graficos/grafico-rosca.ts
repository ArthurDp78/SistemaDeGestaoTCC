import { Component, computed, input } from '@angular/core';

const PALETA = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-6)',
];

/** Circunferência de um círculo de raio 15,9155 é ≈ 100: assim 1 unidade = 1%. */
const RAIO = 15.9155;

interface Fatia {
  rotulo: string;
  valor: number;
  percentual: number;
  cor: string;
  /** `stroke-dasharray` do segmento. */
  traco: string;
  /** `stroke-dashoffset` do segmento (posição inicial). */
  deslocamento: number;
}

/** Gráfico de rosca (SVG) com legenda. Recebe um dicionário `{rótulo: quantidade}`. */
@Component({
  selector: 'app-grafico-rosca',
  template: `
    <div class="rosca">
      <svg viewBox="0 0 42 42" role="img" [attr.aria-label]="descricao()">
        <circle class="trilho" cx="21" cy="21" [attr.r]="raio" />
        @for (f of fatias(); track f.rotulo) {
          <circle
            class="fatia"
            cx="21"
            cy="21"
            [attr.r]="raio"
            [attr.stroke]="f.cor"
            [attr.stroke-dasharray]="f.traco"
            [attr.stroke-dashoffset]="f.deslocamento"
          />
        }
        <text x="21" y="20.5" class="total">{{ total() }}</text>
        <text x="21" y="26" class="legenda-total">total</text>
      </svg>

      <ul class="legenda">
        @for (f of fatias(); track f.rotulo) {
          <li>
            <span class="marca" [style.background]="f.cor"></span>
            <span class="rotulo">{{ f.rotulo }}</span>
            <strong>{{ f.valor }}</strong>
            <span class="muted">{{ f.percentual }}%</span>
          </li>
        }
      </ul>
    </div>
  `,
  styles: `
    .rosca {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 20px;
    }
    svg {
      width: 150px;
      height: 150px;
      flex: none;
      transform: rotate(-90deg);
    }
    circle {
      fill: none;
      stroke-width: 6;
    }
    .trilho {
      stroke: var(--border);
    }
    text {
      transform: rotate(90deg);
      transform-origin: 21px 21px;
      text-anchor: middle;
      fill: var(--text);
    }
    .total {
      font-size: 8px;
      font-weight: 700;
    }
    .legenda-total {
      font-size: 3px;
      fill: var(--text-muted);
    }
    .legenda {
      flex: 1;
      min-width: 160px;
      margin: 0;
      padding: 0;
      list-style: none;
      display: grid;
      gap: 8px;
    }
    li {
      display: grid;
      grid-template-columns: 12px 1fr auto 40px;
      align-items: center;
      gap: 8px;
      font-size: 0.88rem;
    }
    .marca {
      width: 12px;
      height: 12px;
      border-radius: 3px;
    }
    .muted {
      text-align: right;
      font-size: 0.8rem;
    }
  `,
})
export class GraficoRosca {
  readonly dados = input.required<Record<string, number>>();
  /** Cores fixas por rótulo (opcional); os demais usam a paleta padrão. */
  readonly cores = input<Record<string, string>>({});

  protected readonly raio = RAIO;

  protected readonly total = computed(() =>
    Object.values(this.dados()).reduce((soma, v) => soma + v, 0),
  );

  protected readonly fatias = computed<Fatia[]>(() => {
    const total = this.total();
    if (!total) {
      return [];
    }
    let acumulado = 0;
    return Object.entries(this.dados())
      .filter(([, valor]) => valor > 0)
      .map(([rotulo, valor], i) => {
        const pct = (valor / total) * 100;
        const fatia: Fatia = {
          rotulo,
          valor,
          percentual: Math.round(pct),
          cor: this.cores()[rotulo] ?? PALETA[i % PALETA.length],
          traco: `${pct} ${100 - pct}`,
          deslocamento: -acumulado,
        };
        acumulado += pct;
        return fatia;
      });
  });

  protected readonly descricao = computed(() =>
    this.fatias()
      .map((f) => `${f.rotulo}: ${f.valor}`)
      .join('; '),
  );
}
