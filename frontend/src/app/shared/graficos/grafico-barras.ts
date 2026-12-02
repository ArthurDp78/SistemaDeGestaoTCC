import { Component, computed, input } from '@angular/core';

interface Barra {
  rotulo: string;
  valor: number;
  largura: number;
}

/** Gráfico de barras horizontais. Recebe um dicionário `{rótulo: quantidade}`. */
@Component({
  selector: 'app-grafico-barras',
  template: `
    @if (barras().length) {
      <ul class="barras" [class.barras--verticais]="vertical()">
        @for (b of barras(); track b.rotulo) {
          <li>
            <span class="rotulo">{{ b.rotulo }}</span>
            <strong>{{ b.valor }}</strong>
            <span class="trilho" aria-hidden="true">
              <span
                class="barra"
                [style.--proporcao.%]="b.largura"
                [style.background]="cor()"
              ></span>
            </span>
          </li>
        }
      </ul>
      @if (omitidos() > 0) {
        <p class="muted nota">+ {{ omitidos() }} item(ns) com menos registros</p>
      }
    } @else {
      <p class="muted">Sem dados para exibir.</p>
    }
  `,
  styles: `
    .barras {
      margin: 0;
      padding: 0;
      list-style: none;
      display: grid;
      gap: 14px;
    }
    li {
      display: grid;
      grid-template-columns: 1fr auto;
      align-items: baseline;
      gap: 4px 12px;
      font-size: 0.88rem;
    }
    .trilho {
      grid-column: 1 / -1;
      display: block;
      height: 8px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      overflow: hidden;
    }
    .barra {
      display: block;
      height: 100%;
      width: var(--proporcao);
      transition: width 0.4s ease;
    }
    strong {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    .nota {
      margin-top: 10px;
      font-size: 0.8rem;
    }
    .barras--verticais {
      grid-auto-flow: column;
      grid-auto-columns: minmax(36px, 1fr);
      gap: 6px;
      padding-bottom: 8px;
      overflow-x: auto;
    }
    .barras--verticais li {
      grid-template: auto 160px auto / 1fr;
      justify-items: center;
      align-items: end;
      font: 11px var(--font-mono);
    }
    .barras--verticais .rotulo {
      grid-row: 3;
    }
    .barras--verticais .trilho {
      grid-row: 2;
      display: flex;
      align-items: end;
      height: 100%;
      width: 85%;
      border: 0;
      background: transparent;
    }
    .barras--verticais .barra {
      width: 100%;
      height: var(--proporcao);
    }
  `,
})
export class GraficoBarras {
  readonly dados = input.required<Record<string, number>>();
  /** Máximo de barras exibidas (as de maior valor). */
  readonly limite = input(10);
  /** `valor`: maiores primeiro; `rotulo`: ordem alfabética (útil para semestres). */
  readonly ordem = input<'valor' | 'rotulo'>('valor');
  readonly cor = input('var(--chart-1)');
  readonly vertical = input(false);

  private readonly todas = computed(() => Object.entries(this.dados()));

  protected readonly omitidos = computed(() => Math.max(0, this.todas().length - this.limite()));

  protected readonly barras = computed<Barra[]>(() => {
    const maiores = [...this.todas()].sort((a, b) => b[1] - a[1]).slice(0, this.limite());
    const maximo = Math.max(1, ...maiores.map(([, v]) => v));
    const ordenadas =
      this.ordem() === 'rotulo'
        ? maiores.sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'))
        : maiores;
    return ordenadas.map(([rotulo, valor]) => ({
      rotulo,
      valor,
      largura: (valor / maximo) * 100,
    }));
  });
}
