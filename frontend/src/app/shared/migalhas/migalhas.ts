import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface Migalha {
  rotulo: string;
  /** Rota do item; o último (página atual) não tem link. */
  rota?: string | unknown[];
}

/** Trilha de navegação (breadcrumb) acessível. */
@Component({
  selector: 'app-migalhas',
  imports: [RouterLink],
  template: `
    <nav aria-label="Você está em">
      <ol>
        @for (m of itens(); track $index; let ultimo = $last) {
          <li>
            @if (m.rota && !ultimo) {
              <a [routerLink]="m.rota">{{ m.rotulo }}</a>
            } @else {
              <span [attr.aria-current]="ultimo ? 'page' : null">{{ m.rotulo }}</span>
            }
          </li>
        }
      </ol>
    </nav>
  `,
  styles: `
    nav {
      margin-bottom: 14px;
      font-size: 0.85rem;
    }
    ol {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: 0;
      padding: 0;
      list-style: none;
      color: var(--text-muted);
    }
    li {
      min-width: 0;
      max-width: 100%;
      overflow-wrap: anywhere;
    }
    li:not(:last-child)::after {
      content: '/';
      margin-left: 6px;
      opacity: 0.6;
    }
    li:last-child span {
      color: var(--text);
      font-weight: 600;
      display: inline-block;
      max-width: min(48ch, 100%);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      vertical-align: bottom;
    }
  `,
})
export class Migalhas {
  readonly itens = input.required<Migalha[]>();
}
