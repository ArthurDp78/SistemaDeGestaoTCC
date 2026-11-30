import { Component, computed, input } from '@angular/core';

/** Iniciais (primeira e última palavra) de um nome. */
export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (!partes.length) {
    return '?';
  }
  const primeira = partes[0][0];
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return (primeira + ultima).toUpperCase();
}

/** Índice estável (1–6) derivado do nome, para dar uma cor consistente a cada pessoa. */
export function corDoNome(nome: string): number {
  let hash = 0;
  for (const c of nome) {
    hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  }
  return (hash % 6) + 1;
}

/** Círculo com as iniciais da pessoa, em uma cor estável da paleta. */
@Component({
  selector: 'app-avatar',
  template: `<span
    class="avatar"
    aria-hidden="true"
    [style.--cor]="'var(--chart-' + cor() + ')'"
    [style.width.px]="tamanho()"
    [style.height.px]="tamanho()"
    [style.font-size.px]="tamanho() * 0.38"
    >{{ texto() }}</span
  >`,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }
    .avatar {
      display: grid;
      place-items: center;
      border-radius: 50%;
      font-weight: 700;
      letter-spacing: 0.02em;
      color: var(--cor);
      background: color-mix(in srgb, var(--cor) 16%, var(--surface));
      border: 1px solid color-mix(in srgb, var(--cor) 35%, transparent);
    }
  `,
})
export class Avatar {
  readonly nome = input.required<string>();
  readonly tamanho = input(36);

  protected readonly texto = computed(() => iniciais(this.nome()));
  protected readonly cor = computed(() => corDoNome(this.nome()));
}
