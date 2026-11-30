import { Component, inject, input, output, signal } from '@angular/core';
import { mensagemDeErro } from '../../../core/http/api-error';
import { STATUS_OPCOES, StatusTcc, Tcc } from '../../../core/models/tcc.model';
import { TccService } from '../../../core/services/tcc.service';
import { ToastService } from '../../../core/services/toast.service';

/**
 * Seletor de status do TCC. Ao escolher uma nova opção, envia um PATCH ao
 * backend e emite o TCC atualizado; em caso de falha, restaura o valor anterior.
 */
@Component({
  selector: 'app-status-editor',
  template: `
    <select
      class="status"
      [class]="'status status--' + tcc().status"
      [attr.aria-label]="'Status do TCC ' + tcc().titulo"
      [disabled]="salvando()"
      (change)="alterar($event)"
    >
      @for (o of opcoes; track o.valor) {
        <option [value]="o.valor" [selected]="o.valor === tcc().status">{{ o.rotulo }}</option>
      }
    </select>
    @if (erro()) {
      <p class="erro" role="alert">{{ erro() }}</p>
    }
  `,
  styles: `
    :host {
      display: inline-block;
      max-width: 100%;
    }
    .status {
      appearance: none;
      max-width: 100%;
      padding: 4px 28px 4px 12px;
      border: 1px solid transparent;
      border-radius: 999px;
      font: inherit;
      font-size: 0.82rem;
      font-weight: 700;
      cursor: pointer;
      background-image:
        linear-gradient(45deg, transparent 50%, currentColor 50%),
        linear-gradient(135deg, currentColor 50%, transparent 50%);
      background-position:
        calc(100% - 15px) 55%,
        calc(100% - 10px) 55%;
      background-size:
        5px 5px,
        5px 5px;
      background-repeat: no-repeat;
    }
    .status:disabled {
      opacity: 0.6;
      cursor: progress;
    }
    .status--0 {
      background-color: var(--warning-soft);
      color: var(--warning);
    }
    .status--1 {
      background-color: var(--info-soft);
      color: var(--info);
    }
    .status--2 {
      background-color: var(--success-soft);
      color: var(--success);
    }
    .status--3 {
      background-color: var(--danger-soft);
      color: var(--danger);
    }
    .status option {
      background: var(--surface);
      color: var(--text);
    }
    .erro {
      margin-top: 4px;
      max-width: 240px;
      font-size: 0.78rem;
      color: var(--danger);
      white-space: normal;
    }
  `,
})
export class StatusEditor {
  private readonly service = inject(TccService);
  private readonly toast = inject(ToastService);

  readonly tcc = input.required<Tcc>();
  /** Emitido com o TCC retornado pelo backend após a alteração. */
  readonly alterado = output<Tcc>();

  protected readonly opcoes = STATUS_OPCOES;
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected alterar(evento: Event): void {
    const seletor = evento.target as HTMLSelectElement;
    const novo = seletor.value as StatusTcc;
    if (novo === this.tcc().status) {
      return;
    }
    this.salvando.set(true);
    this.erro.set(null);
    this.service.alterarStatus(this.tcc().id, novo).subscribe({
      next: (atualizado) => {
        this.salvando.set(false);
        this.toast.sucesso(`Status alterado para “${atualizado.status_display}”.`);
        this.alterado.emit(atualizado);
      },
      error: (e) => {
        seletor.value = this.tcc().status;
        this.salvando.set(false);
        this.erro.set(mensagemDeErro(e));
        this.toast.erro('Não foi possível alterar o status.');
      },
    });
  }
}
