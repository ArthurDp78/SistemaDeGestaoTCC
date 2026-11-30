import { Component, computed, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface OpcaoBusca {
  valor: number;
  rotulo: string;
  /** Texto secundário (ex.: matrícula), exibido em cinza e também pesquisável. */
  detalhe?: string;
}

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

let proximoId = 0;

/**
 * Campo de seleção com busca (combobox). Funciona com formulários reativos
 * (`formControlName`) e segue o padrão ARIA de combobox com lista: setas, Enter e Esc.
 */
@Component({
  selector: 'app-selecao-busca',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SelecaoBusca), multi: true },
  ],
  template: `
    <div class="selecao">
      <input
        class="input"
        type="text"
        role="combobox"
        autocomplete="off"
        [id]="inputId()"
        [attr.aria-expanded]="aberto()"
        [attr.aria-controls]="listaId"
        [attr.aria-activedescendant]="aberto() && opcoesFiltradas().length ? listaId + '-' + ativo() : null"
        aria-autocomplete="list"
        [placeholder]="placeholder()"
        [disabled]="desabilitado()"
        [value]="texto()"
        (focus)="abrir()"
        (input)="aoDigitar($any($event.target).value)"
        (keydown)="aoTeclar($event)"
        (blur)="fechar()"
      />
      @if (valor() !== null && limpavel() && !desabilitado()) {
        <button type="button" class="limpar" aria-label="Limpar seleção" (mousedown)="limpar($event)">
          ×
        </button>
      } @else {
        <svg class="seta" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      }

      @if (aberto()) {
        <ul class="lista" role="listbox" [id]="listaId">
          @for (o of opcoesFiltradas(); track o.valor; let i = $index) {
            <li
              role="option"
              [id]="listaId + '-' + i"
              [class.ativo]="i === ativo()"
              [attr.aria-selected]="o.valor === valor()"
              (mousedown)="escolher($event, o)"
              (mouseenter)="ativo.set(i)"
            >
              <span>{{ o.rotulo }}</span>
              @if (o.detalhe) {
                <small>{{ o.detalhe }}</small>
              }
            </li>
          } @empty {
            <li class="vazio" role="presentation">Nenhum resultado para “{{ consulta() }}”.</li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .selecao {
      position: relative;
    }
    .input {
      padding-right: 36px;
      text-overflow: ellipsis;
    }
    :host(.invalid) .input {
      border-color: var(--danger);
    }
    .seta {
      position: absolute;
      right: 10px;
      top: 50%;
      width: 18px;
      height: 18px;
      transform: translateY(-50%);
      fill: none;
      stroke: var(--text-muted);
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
      pointer-events: none;
    }
    .limpar {
      position: absolute;
      right: 6px;
      top: 50%;
      width: 28px;
      height: 28px;
      transform: translateY(-50%);
      border: 0;
      border-radius: 50%;
      background: none;
      color: var(--text-muted);
      font-size: 1.25rem;
      line-height: 1;
      cursor: pointer;
    }
    .limpar:hover {
      background: var(--surface-2);
      color: var(--text);
    }
    .lista {
      position: absolute;
      z-index: 30;
      left: 0;
      right: 0;
      top: calc(100% + 4px);
      max-height: 260px;
      margin: 0;
      padding: 4px;
      overflow-y: auto;
      list-style: none;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--surface);
      box-shadow: 0 10px 28px rgb(0 0 0 / 22%);
    }
    li {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 10px;
      border-radius: 4px;
      cursor: pointer;
    }
    li.ativo {
      background: var(--primary-soft);
    }
    li[aria-selected='true'] span {
      font-weight: 700;
    }
    small {
      color: var(--text-muted);
      white-space: nowrap;
    }
    .vazio {
      color: var(--text-muted);
      cursor: default;
    }
  `,
})
export class SelecaoBusca implements ControlValueAccessor {
  readonly opcoes = input.required<OpcaoBusca[]>();
  readonly placeholder = input('Selecione…');
  /** Exibe o botão "×" para voltar a "nenhum" (campos opcionais). */
  readonly limpavel = input(false);
  /** `id` aplicado ao campo, para ligar o `<label for>`. */
  readonly inputId = input<string | null>(null);

  protected readonly listaId = `selecao-busca-${proximoId++}`;
  protected readonly valor = signal<number | null>(null);
  protected readonly aberto = signal(false);
  protected readonly consulta = signal('');
  protected readonly ativo = signal(0);
  protected readonly desabilitado = signal(false);

  private readonly selecionada = computed(
    () => this.opcoes().find((o) => o.valor === this.valor()) ?? null,
  );

  /** O campo mostra o termo digitado enquanto aberto e o rótulo escolhido quando fechado. */
  protected readonly texto = computed(() =>
    this.aberto() ? this.consulta() : (this.selecionada()?.rotulo ?? ''),
  );

  protected readonly opcoesFiltradas = computed(() => {
    const termo = normalizar(this.consulta().trim());
    if (!termo) {
      return this.opcoes();
    }
    return this.opcoes().filter((o) => normalizar(`${o.rotulo} ${o.detalhe ?? ''}`).includes(termo));
  });

  private aoMudar: (valor: number | null) => void = () => {};
  private aoTocar: () => void = () => {};

  // ----- ControlValueAccessor -----
  writeValue(valor: number | null): void {
    this.valor.set(valor ?? null);
  }

  registerOnChange(fn: (valor: number | null) => void): void {
    this.aoMudar = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.aoTocar = fn;
  }

  setDisabledState(desabilitado: boolean): void {
    this.desabilitado.set(desabilitado);
  }

  // ----- Interação -----
  protected abrir(): void {
    this.consulta.set('');
    this.ativo.set(Math.max(0, this.opcoes().findIndex((o) => o.valor === this.valor())));
    this.aberto.set(true);
  }

  protected fechar(): void {
    this.aberto.set(false);
    this.aoTocar();
  }

  protected aoDigitar(texto: string): void {
    this.consulta.set(texto);
    this.ativo.set(0);
    this.aberto.set(true);
  }

  protected escolher(evento: Event, opcao: OpcaoBusca): void {
    evento.preventDefault(); // evita perder o foco antes de registrar a escolha
    this.definir(opcao.valor);
    this.aberto.set(false);
  }

  protected limpar(evento: Event): void {
    evento.preventDefault();
    this.definir(null);
  }

  protected aoTeclar(evento: KeyboardEvent): void {
    const total = this.opcoesFiltradas().length;
    switch (evento.key) {
      case 'ArrowDown':
        evento.preventDefault();
        this.aberto.set(true);
        this.ativo.set(total ? (this.ativo() + 1) % total : 0);
        break;
      case 'ArrowUp':
        evento.preventDefault();
        this.ativo.set(total ? (this.ativo() - 1 + total) % total : 0);
        break;
      case 'Enter': {
        if (this.aberto() && total) {
          evento.preventDefault();
          this.definir(this.opcoesFiltradas()[this.ativo()].valor);
          this.aberto.set(false);
        }
        break;
      }
      case 'Escape':
        if (this.aberto()) {
          evento.preventDefault();
          this.aberto.set(false);
        }
        break;
    }
  }

  private definir(valor: number | null): void {
    this.valor.set(valor);
    this.aoMudar(valor);
  }
}
