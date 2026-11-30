import { Component, OnInit, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';

const ATRASO_MS = 300;

/**
 * Campo de busca com debounce. Emite o termo digitado (já "aparado") somente
 * depois que o usuário pára de digitar, evitando uma requisição por tecla.
 */
@Component({
  selector: 'app-busca',
  template: `
    <div class="busca">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <input
        class="input"
        type="search"
        autocomplete="off"
        [attr.aria-label]="rotulo()"
        [placeholder]="placeholder()"
        [value]="valor()"
        (input)="aoDigitar($any($event.target).value)"
      />
      @if (valor()) {
        <button type="button" class="busca__limpar" aria-label="Limpar busca" (click)="limpar()">
          ×
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .busca {
      position: relative;
    }
    svg {
      position: absolute;
      left: 12px;
      top: 50%;
      width: 18px;
      height: 18px;
      transform: translateY(-50%);
      fill: none;
      stroke: var(--text-muted);
      stroke-width: 2;
      stroke-linecap: round;
      pointer-events: none;
    }
    .input {
      padding-left: 38px;
      padding-right: 36px;
    }
    .busca__limpar {
      position: absolute;
      right: 6px;
      top: 50%;
      width: 28px;
      height: 28px;
      transform: translateY(-50%);
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: var(--text-muted);
      font-size: 1.3rem;
      line-height: 1;
      cursor: pointer;
    }
    .busca__limpar:hover {
      background: var(--surface-2);
      color: var(--text);
    }
  `,
})
export class Busca implements OnInit {
  readonly placeholder = input('Buscar…');
  readonly rotulo = input('Buscar');
  /** Texto inicial do campo (ex.: termo vindo da URL). */
  readonly inicial = input('');

  /** Termo de busca, emitido após o debounce. */
  readonly termo = output<string>();

  protected readonly valor = signal('');
  private readonly entrada$ = new Subject<string>();

  constructor() {
    this.entrada$
      .pipe(
        debounceTime(ATRASO_MS),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((v) => this.termo.emit(v.trim()));
  }

  ngOnInit(): void {
    this.valor.set(this.inicial());
  }

  protected aoDigitar(texto: string): void {
    this.valor.set(texto);
    this.entrada$.next(texto);
  }

  protected limpar(): void {
    this.aoDigitar('');
  }
}
