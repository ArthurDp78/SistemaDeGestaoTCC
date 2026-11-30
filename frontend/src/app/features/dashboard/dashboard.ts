import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/http/api-error';
import { Contagem, Estatisticas } from '../../core/models/estatisticas.model';
import { TccService } from '../../core/services/tcc.service';
import { EstadoLista } from '../../shared/estado-lista/estado-lista';
import { BarraEmpilhada } from '../../shared/graficos/barra-empilhada';
import { GraficoBarras } from '../../shared/graficos/grafico-barras';
import { GraficoRosca } from '../../shared/graficos/grafico-rosca';
import { Ranking } from '../../shared/graficos/ranking';
import { PageHeader } from '../../shared/page-header/page-header';

/** Cor de cada status, alinhada às cores usadas nos selos da aplicação. */
const CORES_STATUS: Record<string, string> = {
  'Em Elaboração': 'var(--warning)',
  Enviado: 'var(--info)',
  Aprovado: 'var(--success)',
  Reprovado: 'var(--danger)',
};

/** Entrada de maior valor de um dicionário de contagens. */
export function maiorEntrada(contagem: Contagem): { nome: string; valor: number } | null {
  const maior = Object.entries(contagem).sort((a, b) => b[1] - a[1])[0];
  return maior ? { nome: maior[0], valor: maior[1] } : null;
}

@Component({
  selector: 'app-dashboard',
  imports: [
    RouterLink,
    BarraEmpilhada,
    EstadoLista,
    GraficoBarras,
    GraficoRosca,
    PageHeader,
    Ranking,
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private readonly service = inject(TccService);

  protected readonly coresStatus = CORES_STATUS;

  protected readonly dados = signal<Estatisticas | null>(null);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);

  /** Frase-resumo do andamento geral (aprovação entre os já avaliados). */
  protected readonly resumo = computed(() => {
    const d = this.dados();
    if (!d) {
      return '';
    }
    const status = (nome: string) => d.por_status[nome] ?? 0;
    const aprovados = status('Aprovado');
    const avaliados = aprovados + status('Reprovado');
    const andamento = status('Em Elaboração') + status('Enviado');
    const partes: string[] = [];
    if (avaliados > 0) {
      const taxa = Math.round((aprovados / avaliados) * 100);
      partes.push(`Entre os ${avaliados} trabalhos já avaliados, ${taxa}% foram aprovados.`);
    }
    if (andamento > 0) {
      partes.push(
        `${andamento} ${andamento === 1 ? 'segue' : 'seguem'} em andamento, entre elaboração e envio.`,
      );
    }
    return partes.join(' ');
  });

  protected readonly destaques = computed(() => {
    const d = this.dados();
    if (!d) {
      return [];
    }
    return [
      { rotulo: 'Semestre com mais defesas', item: maiorEntrada(d.por_semestre) },
      { rotulo: 'Curso com mais trabalhos', item: maiorEntrada(d.por_curso) },
      { rotulo: 'Orientador(a) mais ativo(a)', item: maiorEntrada(d.por_orientador) },
    ].filter((x) => x.item !== null);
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
