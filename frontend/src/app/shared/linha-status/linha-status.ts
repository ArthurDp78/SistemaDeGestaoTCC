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
          <span class="ponto" aria-hidden="true"></span>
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
    .linha {
      gap: 4px;
    }
    .etapa {
      display: grid;
      gap: 8px;
      color: var(--text-muted);
      font: 12px var(--font-mono);
    }
    .ponto {
      height: 4px;
      background: var(--border-control);
    }
    .ponto svg {
      display: none;
    }
    .etapa--atual,
    .etapa--feito {
      color: var(--text);
    }
    .etapa--atual .ponto,
    .etapa--feito .ponto {
      background: var(--text);
    }
    .etapa--reprovado .ponto {
      background: var(--danger);
    }
  `,
})
export class LinhaStatus {
  readonly status = input.required<StatusTcc>();

  protected readonly etapas = computed<Etapa[]>(() => {
    const status = this.status();
    const atual = status === '0' ? 0 : status === '1' ? 1 : 2;
    const estado = (i: number): EstadoEtapa =>
      i < atual ? 'feito' : i === atual ? 'atual' : 'pendente';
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
