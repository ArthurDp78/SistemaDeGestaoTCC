import { Component, computed, input } from '@angular/core';
import { StatusTcc } from '../../core/models/tcc.model';

type EstadoEtapa = 'feito' | 'atual' | 'pendente';

interface Etapa {
  rotulo: string;
  estado: EstadoEtapa;
  /** Resultado final (aprovado/reprovado) recebe cor própria. */
  resultado: 'aprovado' | 'reprovado' | null;
}

/** Linha do tempo do andamento do TCC: Em elaboração → Enviado → Resultado. */
@Component({
  selector: 'app-linha-status',
  template: `
    <ol class="linha" aria-label="Andamento do trabalho">
      @for (e of etapas(); track $index) {
        <li
          [class]="'etapa etapa--' + e.estado"
          [class.etapa--aprovado]="e.resultado === 'aprovado'"
          [class.etapa--reprovado]="e.resultado === 'reprovado'"
          [attr.aria-current]="e.estado === 'atual' ? 'step' : null"
        >
          <span class="ponto" aria-hidden="true">
            @if (e.estado === 'feito' || e.resultado === 'aprovado') {
              <svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10" /></svg>
            } @else if (e.resultado === 'reprovado') {
              <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg>
            }
          </span>
          <span class="rotulo">{{ e.rotulo }}</span>
        </li>
      }
    </ol>
  `,
  styles: `
    .linha {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .etapa {
      position: relative;
      display: grid;
      justify-items: center;
      gap: 8px;
      text-align: center;
      font-size: 0.85rem;
      color: var(--text-muted);
    }
    .etapa:not(:first-child)::before {
      content: '';
      position: absolute;
      top: 13px;
      right: 50%;
      width: 100%;
      height: 2px;
      background: var(--border);
    }
    .etapa--feito:not(:first-child)::before,
    .etapa--atual:not(:first-child)::before {
      background: var(--primary);
    }
    .ponto {
      position: relative;
      z-index: 1;
      display: grid;
      place-items: center;
      width: 28px;
      height: 28px;
      border: 2px solid var(--border);
      border-radius: 50%;
      background: var(--surface);
    }
    svg {
      width: 14px;
      height: 14px;
      fill: none;
      stroke: currentColor;
      stroke-width: 3;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .etapa--feito .ponto {
      border-color: var(--primary);
      background: var(--primary);
      color: var(--primary-contrast);
    }
    .etapa--atual .ponto {
      border-color: var(--primary);
      box-shadow: 0 0 0 4px var(--primary-soft);
    }
    .etapa--atual,
    .etapa--feito {
      color: var(--text);
      font-weight: 600;
    }
    .etapa--aprovado .ponto {
      border-color: var(--success);
      background: var(--success);
      color: var(--surface);
      box-shadow: none;
    }
    .etapa--reprovado .ponto {
      border-color: var(--danger);
      background: var(--danger);
      color: var(--surface);
      box-shadow: none;
    }
  `,
})
export class LinhaStatus {
  readonly status = input.required<StatusTcc>();

  protected readonly etapas = computed<Etapa[]>(() => {
    const status = this.status();
    const atual = status === '0' ? 0 : status === '1' ? 1 : 2;
    const estado = (i: number): EstadoEtapa => (i < atual ? 'feito' : i === atual ? 'atual' : 'pendente');
    return [
      { rotulo: 'Em elaboração', estado: estado(0), resultado: null },
      { rotulo: 'Enviado', estado: estado(1), resultado: null },
      {
        rotulo: status === '2' ? 'Aprovado' : status === '3' ? 'Reprovado' : 'Resultado',
        estado: estado(2),
        resultado: status === '2' ? 'aprovado' : status === '3' ? 'reprovado' : null,
      },
    ];
  });
}
