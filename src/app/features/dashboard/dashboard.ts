import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/http/api-error';
import { Estatisticas } from '../../core/models/estatisticas.model';
import { TccService } from '../../core/services/tcc.service';
import { EstadoLista } from '../../shared/estado-lista/estado-lista';
import { GraficoBarras } from '../../shared/graficos/grafico-barras';
import { GraficoRosca } from '../../shared/graficos/grafico-rosca';
import { PageHeader } from '../../shared/page-header/page-header';

interface Indicador {
  rotulo: string;
  valor: number;
  classe: string;
}

/** Cor de cada status, alinhada às cores usadas nos selos da aplicação. */
const CORES_STATUS: Record<string, string> = {
  'Em Elaboração': 'var(--warning)',
  Enviado: 'var(--info)',
  Aprovado: 'var(--success)',
  Reprovado: 'var(--danger)',
};

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, EstadoLista, GraficoBarras, GraficoRosca, PageHeader],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private readonly service = inject(TccService);

  protected readonly coresStatus = CORES_STATUS;

  protected readonly dados = signal<Estatisticas | null>(null);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);

  protected readonly indicadores = computed<Indicador[]>(() => {
    const d = this.dados();
    if (!d) {
      return [];
    }
    const status = (nome: string) => d.por_status[nome] ?? 0;
    return [
      { rotulo: 'Total de TCCs', valor: d.total_geral, classe: 'total' },
      { rotulo: 'Em elaboração', valor: status('Em Elaboração'), classe: 'a0' },
      { rotulo: 'Enviados', valor: status('Enviado'), classe: 'a1' },
      { rotulo: 'Aprovados', valor: status('Aprovado'), classe: 'a2' },
      { rotulo: 'Reprovados', valor: status('Reprovado'), classe: 'a3' },
    ];
  });

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    this.carregando.set(true);
    this.erro.set(null);
    this.service
      .estatisticas()
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (d) => this.dados.set(d),
        error: (e) => this.erro.set(mensagemDeErro(e)),
      });
  }
}
