import { Component, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of, switchMap, tap } from 'rxjs';
import { mensagemDeErro } from '../../../core/http/api-error';
import { STATUS_OPCOES, TIPO_OPCOES, Tcc } from '../../../core/models/tcc.model';
import { Referencias, ReferenciasService, indexar } from '../../../core/services/referencias.service';
import { TccService } from '../../../core/services/tcc.service';
import { Avatar } from '../../../shared/avatar/avatar';
import { Busca } from '../../../shared/busca/busca';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';
import { PageHeader } from '../../../shared/page-header/page-header';
import { Paginacao, paginar } from '../../../shared/paginacao/paginacao';
import { StatusEditor } from '../status-editor/status-editor';

/** O roteador entrega `undefined` quando o parâmetro não está na URL. */
const textoOuVazio = (valor: string | undefined): string => valor ?? '';

export type OrdemTcc = 'recentes' | 'titulo' | 'status';

export const ORDENS: { valor: OrdemTcc; rotulo: string }[] = [
  { valor: 'recentes', rotulo: 'Defesa mais recente' },
  { valor: 'titulo', rotulo: 'Título (A–Z)' },
  { valor: 'status', rotulo: 'Status' },
];

/** Ordena uma cópia da lista pelo critério escolhido. */
export function ordenarTccs(lista: readonly Tcc[], ordem: OrdemTcc): Tcc[] {
  const porTitulo = (a: Tcc, b: Tcc) => a.titulo.localeCompare(b.titulo, 'pt-BR');
  const copia = [...lista];
  switch (ordem) {
    case 'titulo':
      return copia.sort(porTitulo);
    case 'status':
      return copia.sort((a, b) => a.status.localeCompare(b.status) || porTitulo(a, b));
    default:
      // Sem semestre definido vai para o fim; depois, do mais recente para o mais antigo.
      return copia.sort(
        (a, b) =>
          (b.semestre_letivo_defesa || '').localeCompare(a.semestre_letivo_defesa || '') ||
          porTitulo(a, b),
      );
  }
}

/**
 * Listagem de TCCs. Todo o estado de busca/filtro vive na URL (query params),
 * então o link da página pode ser compartilhado e o botão "voltar" funciona.
 */
@Component({
  selector: 'app-tcc-lista',
  imports: [RouterLink, Avatar, Busca, EstadoLista, PageHeader, Paginacao, StatusEditor],
  templateUrl: './tcc-lista.html',
  styleUrl: './tcc-lista.scss',
})
export class TccLista {
  private readonly tccService = inject(TccService);
  private readonly referencias = inject(ReferenciasService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  // Query params ligados como inputs (withComponentInputBinding).
  readonly q = input('', { transform: textoOuVazio });
  readonly status = input('', { transform: textoOuVazio });
  readonly tipo = input('', { transform: textoOuVazio });
  readonly ordem = input<OrdemTcc, string | undefined>('recentes', {
    transform: (v) => (ORDENS.some((o) => o.valor === v) ? (v as OrdemTcc) : 'recentes'),
  });
  /** ID do aluno/orientador (NaN quando ausente). */
  readonly aluno = input<number, unknown>(NaN, { transform: numberAttribute });
  readonly orientador = input<number, unknown>(NaN, { transform: numberAttribute });
  readonly p = input<number, unknown>(1, { transform: numberAttribute });

  protected readonly statusOpcoes = STATUS_OPCOES;
  protected readonly tipoOpcoes = TIPO_OPCOES;
  protected readonly ordens = ORDENS;
  protected readonly tamanhoPagina = 12;

  protected readonly tccs = signal<Tcc[]>([]);
  private readonly refs = signal<Referencias | null>(null);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);

  private readonly alunosPorId = computed(() => indexar(this.refs()?.alunos ?? []));
  private readonly professoresPorId = computed(() => indexar(this.refs()?.professores ?? []));

  /** Resultado da busca + filtros de tipo/aluno/orientador (ainda sem o filtro de status). */
  private readonly baseFiltrada = computed(() => {
    const tipo = this.tipo();
    const aluno = this.aluno();
    const orientador = this.orientador();
    return this.tccs().filter(
      (t) =>
        (!tipo || t.tipo === tipo) &&
        (Number.isNaN(aluno) || t.aluno === aluno) &&
        (Number.isNaN(orientador) || t.orientador === orientador),
    );
  });

  /** Chips de status com a contagem de cada um dentro da base filtrada. */
  protected readonly chips = computed(() => {
    const base = this.baseFiltrada();
    return [
      { valor: '', rotulo: 'Todos', total: base.length },
      ...STATUS_OPCOES.map((o) => ({
        valor: o.valor as string,
        rotulo: o.rotulo,
        total: base.filter((t) => t.status === o.valor).length,
      })),
    ];
  });

  protected readonly filtrados = computed(() => {
    const status = this.status();
    const base = this.baseFiltrada().filter((t) => !status || t.status === status);
    return ordenarTccs(base, this.ordem());
  });

  protected readonly pagina = computed(() => (Number.isFinite(this.p()) && this.p() > 0 ? this.p() : 1));
  protected readonly visiveis = computed(() =>
    paginar(this.filtrados(), this.pagina(), this.tamanhoPagina),
  );

  /** Filtros vindos de links de outras telas (ex.: "ver TCCs deste aluno"). */
  protected readonly filtroPessoa = computed(() => {
    const aluno = this.aluno();
    const orientador = this.orientador();
    if (!Number.isNaN(aluno)) {
      return { campo: 'aluno', rotulo: `Aluno: ${this.alunosPorId().get(aluno)?.nome ?? `#${aluno}`}` };
    }
    if (!Number.isNaN(orientador)) {
      return {
        campo: 'orientador',
        rotulo: `Orientador: ${this.professoresPorId().get(orientador)?.nome ?? `#${orientador}`}`,
      };
    }
    return null;
  });

  protected readonly temFiltro = computed(
    () => !!(this.status() || this.tipo() || this.filtroPessoa()),
  );

  constructor() {
    toObservable(this.q)
      .pipe(
        tap(() => {
          this.carregando.set(true);
          this.erro.set(null);
        }),
        switchMap((termo) =>
          forkJoin({ refs: this.referencias.carregar(), tccs: this.tccService.listar(termo) }).pipe(
            catchError((e) => {
              this.erro.set(mensagemDeErro(e));
              return of(null);
            }),
            finalize(() => this.carregando.set(false)),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((r) => {
        if (r) {
          this.refs.set(r.refs);
          this.tccs.set(r.tccs);
        }
      });
  }

  // ----- Ações (escrevem na URL) -----

  protected buscar(termo: string): void {
    this.atualizarUrl({ q: termo || null, p: null });
  }

  protected definirStatus(valor: string): void {
    this.atualizarUrl({ status: valor || null, p: null });
  }

  protected definirTipo(valor: string): void {
    this.atualizarUrl({ tipo: valor || null, p: null });
  }

  protected definirOrdem(valor: string): void {
    this.atualizarUrl({ ordem: valor === 'recentes' ? null : valor, p: null });
  }

  protected irParaPagina(pagina: number): void {
    this.atualizarUrl({ p: pagina > 1 ? String(pagina) : null });
  }

  protected removerFiltroPessoa(): void {
    this.atualizarUrl({ aluno: null, orientador: null, p: null });
  }

  protected limparFiltros(): void {
    this.atualizarUrl({ status: null, tipo: null, aluno: null, orientador: null, p: null });
  }

  private atualizarUrl(params: Record<string, string | null>): void {
    this.router.navigate([], {
      relativeTo: this.rota,
      queryParams: params,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  /** Substitui na lista o TCC que teve o status alterado. */
  protected substituir(atualizado: Tcc): void {
    this.tccs.update((lista) => lista.map((t) => (t.id === atualizado.id ? atualizado : t)));
  }

  protected nomeAluno(tcc: Tcc): string {
    return this.alunosPorId().get(tcc.aluno)?.nome ?? '—';
  }

  protected nomeOrientador(tcc: Tcc): string {
    return this.professoresPorId().get(tcc.orientador)?.nome ?? '—';
  }
}
