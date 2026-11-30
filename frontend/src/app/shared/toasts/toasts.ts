import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toasts',
  template: `
    <div class="toasts" aria-live="polite">
      @for (t of service.toasts(); track t.id) {
        <div
          class="toast"
          [class]="'toast toast--' + t.tipo"
          [attr.role]="t.tipo === 'erro' ? 'alert' : 'status'"
        >
          <span>{{ t.mensagem }}</span>
          <button type="button" aria-label="Fechar aviso" (click)="service.fechar(t.id)">×</button>
        </div>
      }
    </div>
  `,
  styles: `
    .toasts {
      position: fixed;
      right: 20px;
      bottom: 20px;
      z-index: 100;
      display: grid;
      gap: 10px;
      width: min(380px, calc(100vw - 32px));
    }
    .toast {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 14px;
      border: 1px solid var(--border);
      border-left-width: 4px;
      border-radius: var(--radius-sm);
      background: var(--surface);
      box-shadow: 0 8px 24px rgb(0 0 0 / 18%);
      animation: entrar 0.2s ease-out;
    }
    .toast--sucesso {
      border-left-color: var(--success);
    }
    .toast--erro {
      border-left-color: var(--danger);
    }
    .toast--info {
      border-left-color: var(--info);
    }
    button {
      border: 0;
      background: none;
      color: var(--text-muted);
      font-size: 1.2rem;
      line-height: 1;
      cursor: pointer;
    }
    @keyframes entrar {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
    }
  `,
})
export class Toasts {
  protected readonly service = inject(ToastService);
}
