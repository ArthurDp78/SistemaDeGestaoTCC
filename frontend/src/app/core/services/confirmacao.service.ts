import { Injectable, signal } from '@angular/core';

export interface OpcoesConfirmacao {
  titulo: string;
  mensagem: string;
  /** Texto do botão de confirmação. */
  confirmar?: string;
  /** Destaca a ação como destrutiva (botão vermelho). */
  perigo?: boolean;
}

export interface PedidoConfirmacao extends OpcoesConfirmacao {
  resolver: (confirmado: boolean) => void;
}

/** Abre um diálogo de confirmação e devolve a decisão do usuário como Promise. */
@Injectable({ providedIn: 'root' })
export class ConfirmacaoService {
  readonly pedido = signal<PedidoConfirmacao | null>(null);

  confirmar(opcoes: OpcoesConfirmacao): Promise<boolean> {
    return new Promise((resolve) => {
      this.pedido.set({
        ...opcoes,
        resolver: (confirmado) => {
          this.pedido.set(null);
          resolve(confirmado);
        },
      });
    });
  }
}
