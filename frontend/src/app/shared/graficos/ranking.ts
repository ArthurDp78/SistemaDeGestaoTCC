import { Component, computed, input } from '@angular/core';
import { Avatar } from '../avatar/avatar';

interface Posicao {
  posicao: number;
  nome: string;
  valor: number;
  largura: number;
}

/** Ranking de pessoas (maior para o menor) com avatar e barra proporcional. */
@Component({
  selector: 'app-ranking',
  imports: [Avatar],
  template: `
    @if (posicoes().length) {
      <ol class="ranking">
        @for (p of posicoes(); track p.nome) {
          <li>
            <span class="pos">{{ p.posicao }}</span>
            <app-avatar [nome]="p.nome" [tamanho]="32" />
            <span class="info">
              <span class="nome">{{ p.nome }}</span>
              <span class="trilho" aria-hidden="true"><span [style.width.%]="p.largura"></span></span>
            </span>
            <strong>{{ p.valor }}</strong>
          </li>
        }
      </ol>
    } @else {
      <p class="muted">Sem dados para exibir.</p>
    }
  `,
  styles: `
    .ranking {
      display: grid;
      gap: 14px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      grid-template-columns: 18px auto 1fr auto;
      align-items: center;
      gap: 12px;
    }
    .pos {
      font-family: var(--font-display);
      font-size: 1.05rem;
      color: var(--text-muted);
      text-align: right;
    }
    .info {
      display: grid;
      gap: 5px;
      min-width: 0;
    }
    .nome {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 0.9rem;
      font-weight: 500;
    }
    .trilho {
      display: block;
      height: 5px;
      border-radius: 999px;
      background: var(--surface-2);
      overflow: hidden;
    }
    .trilho span {
      display: block;
      height: 100%;
      border-radius: 999px;
      background: var(--accent);
    }
    strong {
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class Ranking {
  readonly dados = input.required<Record<string, number>>();
  readonly limite = input(5);

  protected readonly posicoes = computed<Posicao[]>(() => {
    const maiores = Object.entries(this.dados())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'))
      .slice(0, this.limite());
    const maximo = Math.max(1, ...maiores.map(([, v]) => v));
    return maiores.map(([nome, valor], i) => ({
      posicao: i + 1,
      nome,
      valor,
      largura: (valor / maximo) * 100,
    }));
  });
}
