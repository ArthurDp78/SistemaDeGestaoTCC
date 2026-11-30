import { Component, computed, input, model } from '@angular/core';

/** Fatia uma lista na página desejada (1-based). */
export function paginar<T>(itens: readonly T[], pagina: number, tamanho: number): T[] {
  const inicio = (pagina - 1) * tamanho;
  return itens.slice(inicio, inicio + tamanho);
}

/** Controle de paginação (anterior / próxima) com duas vias: `[(pagina)]`. */
@Component({
  selector: 'app-paginacao',
  template: `
    @if (totalPaginas() > 1) {
      <nav class="paginacao" aria-label="Paginação">
        <span class="muted">{{ intervalo() }}</span>
        <div class="botoes">
          <button type="button" class="btn btn--sm" [disabled]="pagina() <= 1" (click)="ir(pagina() - 1)">
            ← Anterior
          </button>
          <span aria-live="polite">Página {{ pagina() }} de {{ totalPaginas() }}</span>
          <button
            type="button"
            class="btn btn--sm"
            [disabled]="pagina() >= totalPaginas()"
            (click)="ir(pagina() + 1)"
          >
            Próxima →
          </button>
        </div>
      </nav>
    }
  `,
  styles: `
    .paginacao {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 16px;
      border-top: 1px solid var(--border);
      font-size: 0.85rem;
    }
    .botoes {
      display: flex;
      align-items: center;
      gap: 12px;
    }
  `,
})
export class Paginacao {
  readonly total = input.required<number>();
  readonly tamanho = input(15);
  readonly pagina = model(1);

  protected readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.total() / this.tamanho())));

  protected readonly intervalo = computed(() => {
    const inicio = (this.pagina() - 1) * this.tamanho() + 1;
    const fim = Math.min(this.pagina() * this.tamanho(), this.total());
    return `${inicio}–${fim} de ${this.total()}`;
  });

  protected ir(pagina: number): void {
    this.pagina.set(Math.min(Math.max(1, pagina), this.totalPaginas()));
  }
}
