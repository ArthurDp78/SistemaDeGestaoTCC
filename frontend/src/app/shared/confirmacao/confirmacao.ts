import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ConfirmacaoService } from '../../core/services/confirmacao.service';

/** Diálogo modal de confirmação, baseado no elemento nativo `<dialog>` (foco e Esc já tratados). */
@Component({
  selector: 'app-confirmacao',
  template: `
    <dialog
      #dialogo
      aria-labelledby="confirmacao-titulo"
      aria-describedby="confirmacao-mensagem"
      (cancel)="responder(false)"
      (click)="aoClicarFora($event)"
    >
      @if (service.pedido(); as p) {
        <h2 id="confirmacao-titulo">{{ p.titulo }}</h2>
        <p id="confirmacao-mensagem">{{ p.mensagem }}</p>
        <div class="acoes">
          <button type="button" class="btn" (click)="responder(false)">Cancelar</button>
          <button
            type="button"
            class="btn"
            [class.btn--perigo]="p.perigo"
            [class.btn--primary]="!p.perigo"
            (click)="responder(true)"
          >
            {{ p.confirmar ?? 'Confirmar' }}
          </button>
        </div>
      }
    </dialog>
  `,
  styles: `
    dialog {
      width: min(440px, calc(100vw - 32px));
      padding: 24px;
      border: 1px solid var(--border);
      border-top: 3px solid var(--text);
      background: var(--surface);
      color: var(--text);
    }
    dialog::backdrop {
      background: rgb(17 18 20 / 45%);
    }
    h2 {
      font-size: 20px;
    }
    p {
      margin: 8px 0 20px;
      color: var(--text-muted);
    }
    .acoes {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
    .btn--perigo {
      background: var(--danger);
      border-color: var(--danger);
      color: var(--surface);
    }
  `,
})
export class Confirmacao {
  protected readonly service = inject(ConfirmacaoService);
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    effect(() => {
      const el = this.dialogo().nativeElement;
      const aberto = this.service.pedido() !== null;
      if (aberto && !el.open) {
        el.showModal();
      } else if (!aberto && el.open) {
        el.close();
      }
    });
  }

  protected responder(confirmado: boolean): void {
    this.service.pedido()?.resolver(confirmado);
  }

  protected aoClicarFora(evento: MouseEvent): void {
    if (evento.target === this.dialogo().nativeElement) {
      this.responder(false);
    }
  }
}
