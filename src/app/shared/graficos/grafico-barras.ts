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
      <ul class="barras">
        @for (b of barras(); track b.rotulo) {
          <li>
            <span class="rotulo" [title]="b.rotulo">{{ b.rotulo }}</span>
            <span class="trilho" aria-hidden="true">
              <span class="barra" [style.width.%]="b.largura" [style.background]="cor()"></span>
            </span>
            <strong>{{ b.valor }}</strong>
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
      gap: 10px;
    }
    li {
      display: grid;
      grid-template-columns: minmax(90px, 38%) 1fr 32px;
      align-items: center;
      gap: 10px;
      font-size: 0.88rem;
    }
    .rotulo {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .trilho {
      display: block;
      height: 10px;
      border-radius: 999px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      overflow: hidden;
    }
    .barra {
      display: block;
      height: 100%;
      border-radius: 999px;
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
  `,
})
export class GraficoBarras {
  readonly dados = input.required<Record<string, number>>();
  /** Máximo de barras exibidas (as de maior valor). */
  readonly limite = input(10);
  /** `valor`: maiores primeiro; `rotulo`: ordem alfabética (útil para semestres). */
  readonly ordem = input<'valor' | 'rotulo'>('valor');
  readonly cor = input('var(--chart-1)');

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
