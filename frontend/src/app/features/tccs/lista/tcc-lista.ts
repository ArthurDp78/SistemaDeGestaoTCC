import { Component, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, combineLatest, finalize, forkJoin, of, switchMap } from 'rxjs';
import { mensagemDeErro } from '../../../core/http/api-error';
import { Aluno } from '../../../core/models/entidades.model';
import {
  IDIOMA_OPCOES,
  SEMESTRE_OPCOES,
  STATUS_OPCOES,
  StatusTcc,
  TIPO_OPCOES,
  Tcc,
} from '../../../core/models/tcc.model';
import { ConfirmacaoService } from '../../../core/services/confirmacao.service';
import {
  Referencias,
  ReferenciasService,
  indexar,
} from '../../../core/services/referencias.service';
import { TccService } from '../../../core/services/tcc.service';
import { ToastService } from '../../../core/services/toast.service';
import { Busca } from '../../../shared/busca/busca';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';
import { PageHeader } from '../../../shared/page-header/page-header';
import { Paginacao, paginar } from '../../../shared/paginacao/paginacao';
import { StatusEditor } from '../status-editor/status-editor';
import { baixarCsv, gerarCsv, nomeArquivoCsv } from './exportar-csv';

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

/** Valor do filtro de semestre que seleciona os TCCs sem semestre de defesa. */
export const SEM_SEMESTRE = 'sem';

/** Filtros da listagem (exceto status). Texto vazio ou `NaN` significa "não filtrar". */
export interface FiltrosTcc {
  tipo: string;
  semestre: string;
  idioma: string;
  aluno: number;
  orientador: number;
  curso: number;
}

/**
 * Aplica os filtros de tipo, semestre, idioma, aluno, orientador e curso.
 * O curso é o do aluno autor, resolvido por `alunosPorId`.
 */
export function filtrarTccs(
  tccs: readonly Tcc[],
  filtros: FiltrosTcc,
  alunosPorId: ReadonlyMap<number, Aluno>,
): Tcc[] {
  const { tipo, semestre, idioma, aluno, orientador, curso } = filtros;
  const tipos = tipo.split(',');
  const idiomas = idioma.split(',');
  return tccs.filter(
    (t) =>
      (!tipo || tipos.includes(t.tipo)) &&
      (!semestre ||
        (semestre === SEM_SEMESTRE
          ? !t.semestre_letivo_defesa
          : t.semestre_letivo_defesa === semestre)) &&
      (!idioma || idiomas.includes(t.idioma)) &&
      (Number.isNaN(aluno) || t.aluno === aluno) &&
      (Number.isNaN(orientador) || t.orientador === orientador) &&
      (Number.isNaN(curso) || alunosPorId.get(t.aluno)?.curso === curso),
  );
}

/**
 * Separa, entre os TCCs selecionados, os que precisam mudar e os que já estão
 * no status escolhido (esses não geram requisição).
 */
export function planejarLote(
  selecionados: readonly Tcc[],
  status: StatusTcc,
): { alterar: number[]; jaEstao: number } {
  const alterar = selecionados.filter((t) => t.status !== status).map((t) => t.id);
  return { alterar, jaEstao: selecionados.length - alterar.length };
}

/** "1 TCC" / "3 TCCs". */
export const contarTccs = (n: number): string => `${n} ${n === 1 ? 'TCC' : 'TCCs'}`;

/**
 * Listagem de TCCs. Todo o estado de busca/filtro vive na URL (query params),
 * então o link da página pode ser compartilhado e o botão "voltar" funciona.
 */
@Component({
  selector: 'app-tcc-lista',
  imports: [RouterLink, Busca, EstadoLista, PageHeader, Paginacao, StatusEditor],
  templateUrl: './tcc-lista.html',
  styleUrl: './tcc-lista.scss',
})
export class TccLista {
  private readonly tccService = inject(TccService);
  private readonly referencias = inject(ReferenciasService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);
  private readonly confirmacao = inject(ConfirmacaoService);
  private readonly toast = inject(ToastService);

  // Query params ligados como inputs (withComponentInputBinding).
  readonly q = input('', { transform: textoOuVazio });
  readonly status = input('', { transform: textoOuVazio });
  readonly tipo = input('', { transform: textoOuVazio });
  readonly semestre = input('', { transform: textoOuVazio });
  readonly idioma = input('', { transform: textoOuVazio });
  readonly ordem = input<OrdemTcc, string | undefined>('recentes', {
    transform: (v) => (ORDENS.some((o) => o.valor === v) ? (v as OrdemTcc) : 'recentes'),
  });
  /** ID do aluno/orientador (NaN quando ausente). */
  readonly aluno = input<number, unknown>(NaN, { transform: numberAttribute });
  readonly orientador = input<number, unknown>(NaN, { transform: numberAttribute });
  /** ID do curso do aluno autor (NaN quando ausente). */
  readonly curso = input<number, unknown>(NaN, { transform: numberAttribute });
  readonly p = input<number, unknown>(1, { transform: numberAttribute });

  protected readonly statusOpcoes = STATUS_OPCOES;
  protected readonly tipoOpcoes = TIPO_OPCOES;
  protected readonly semestreOpcoes = SEMESTRE_OPCOES;
  protected readonly idiomaOpcoes = IDIOMA_OPCOES;
  protected readonly semSemestre = SEM_SEMESTRE;
  protected readonly ordens = ORDENS;
  protected readonly tamanhoPagina = 12;

  protected readonly tccs = signal<Tcc[]>([]);
  private readonly refs = signal<Referencias | null>(null);
  protected readonly carregando = signal(true);
  protected readonly filtrosAbertos = signal(false);
  protected readonly erro = signal<string | null>(null);

  private readonly alunosPorId = computed(() => indexar(this.refs()?.alunos ?? []));
  private readonly professoresPorId = computed(() => indexar(this.refs()?.professores ?? []));

  /** Cursos para o filtro, em ordem alfabética. */
  protected readonly cursos = computed(() =>
    [...(this.refs()?.cursos ?? [])].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
  );

  protected readonly contagensFiltro = computed(() => {
    const tipo = new Map<string, number>();
    const idioma = new Map<string, number>();
    const curso = new Map<number, number>();
    const alunos = this.alunosPorId();

    for (const trabalho of this.tccs()) {
      tipo.set(trabalho.tipo, (tipo.get(trabalho.tipo) ?? 0) + 1);
      idioma.set(trabalho.idioma, (idioma.get(trabalho.idioma) ?? 0) + 1);
      const cursoId = alunos.get(trabalho.aluno)?.curso;
      if (cursoId != null) curso.set(cursoId, (curso.get(cursoId) ?? 0) + 1);
    }

    return { tipo, idioma, curso };
  });

  /** Resultado da busca + demais filtros (ainda sem o filtro de status). */
  private readonly baseFiltrada = computed(() =>
    filtrarTccs(
      this.tccs(),
      {
        tipo: this.tipo(),
        semestre: this.semestre(),
        idioma: this.idioma(),
        aluno: this.aluno(),
        orientador: this.orientador(),
        curso: this.curso(),
      },
      this.alunosPorId(),
    ),
  );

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

  protected readonly pagina = computed(() =>
    Number.isFinite(this.p()) && this.p() > 0 ? this.p() : 1,
  );
  protected readonly visiveis = computed(() =>
    paginar(this.filtrados(), this.pagina(), this.tamanhoPagina),
  );

  /** Filtros vindos de links de outras telas (ex.: "ver TCCs deste aluno"). */
  protected readonly filtroPessoa = computed(() => {
    const aluno = this.aluno();
    const orientador = this.orientador();
    if (!Number.isNaN(aluno)) {
      return {
        campo: 'aluno',
        rotulo: `Aluno: ${this.alunosPorId().get(aluno)?.nome ?? `#${aluno}`}`,
      };
    }
    if (!Number.isNaN(orientador)) {
      return {
        campo: 'orientador',
        rotulo: `Orientador: ${this.professoresPorId().get(orientador)?.nome ?? `#${orientador}`}`,
      };
    }
    return null;
  });

  // ----- Seleção e alteração de status em lote -----

  /** IDs marcados. Podem incluir TCCs de outras páginas. */
  protected readonly selecionados = signal<ReadonlySet<number>>(new Set());
  /**
   * Selecionados que continuam visíveis com os filtros atuais. Só eles são
   * alterados: um TCC marcado e depois escondido por um filtro não é afetado.
   */
  protected readonly selecao = computed(() =>
    this.filtrados().filter((t) => this.selecionados().has(t.id)),
  );
  protected readonly paginaToda = computed(
    () => this.visiveis().length > 0 && this.visiveis().every((t) => this.selecionados().has(t.id)),
  );
  protected readonly paginaParcial = computed(
    () => !this.paginaToda() && this.visiveis().some((t) => this.selecionados().has(t.id)),
  );
  /** Oferece "selecionar todos os N" quando a página inteira já está marcada. */
  protected readonly podeSelecionarTodos = computed(
    () => this.paginaToda() && this.selecao().length < this.filtrados().length,
  );
  protected readonly novoStatus = signal<StatusTcc | ''>('');
  protected readonly aplicando = signal(false);
  protected readonly contarTccs = contarTccs;

  protected readonly temFiltro = computed(
    () =>
      !!(
        this.status() ||
        this.tipo() ||
        this.semestre() ||
        this.idioma() ||
        !Number.isNaN(this.curso()) ||
        this.filtroPessoa()
      ),
  );

  private readonly tentativa = signal(0);

  constructor() {
    combineLatest([toObservable(this.q), toObservable(this.tentativa)])
      .pipe(
        switchMap(([termo]) => {
          this.carregando.set(true);
          this.erro.set(null);
          return forkJoin({
            refs: this.referencias.carregar(),
            tccs: this.tccService.listar(termo),
          }).pipe(
            catchError((e) => {
              this.erro.set(mensagemDeErro(e));
              return of(null);
            }),
            finalize(() => this.carregando.set(false)),
          );
        }),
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

  protected recarregar(): void {
    this.tentativa.update((n) => n + 1);
  }

  protected alternarFiltro(campo: 'tipo' | 'idioma', valor: string): void {
    const atuais = new Set(this[campo]().split(',').filter(Boolean));
    if (!atuais.delete(valor)) atuais.add(valor);
    this.atualizarUrl({ [campo]: [...atuais].join(',') || null, p: null });
  }

  protected definirSemestre(valor: string): void {
    this.atualizarUrl({ semestre: valor || null, p: null });
  }

  protected definirCurso(valor: string): void {
    this.atualizarUrl({ curso: valor || null, p: null });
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
    this.atualizarUrl({
      q: null,
      status: null,
      tipo: null,
      semestre: null,
      idioma: null,
      curso: null,
      aluno: null,
      orientador: null,
      p: null,
    });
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

  /** Exporta todos os TCCs filtrados (busca, filtros e ordem atuais), não só a página. */
  protected exportarCsv(): void {
    const lista = this.filtrados();
    const refs = this.refs();
    if (!lista.length || !refs) {
      return;
    }
    baixarCsv(gerarCsv(lista, refs), nomeArquivoCsv(new Date()));
    const um = lista.length === 1;
    this.toast.sucesso(`${contarTccs(lista.length)} ${um ? 'exportado' : 'exportados'} em CSV.`);
  }

  protected nomeAluno(tcc: Tcc): string {
    return this.alunosPorId().get(tcc.aluno)?.nome ?? '—';
  }

  protected nomeOrientador(tcc: Tcc): string {
    return this.professoresPorId().get(tcc.orientador)?.nome ?? '—';
  }

  // ----- Seleção e alteração de status em lote -----

  protected alternar(id: number): void {
    this.selecionados.update((atual) => {
      const novo = new Set(atual);
      if (!novo.delete(id)) {
        novo.add(id);
      }
      return novo;
    });
  }

  /** Marca ou desmarca todos os TCCs da página atual. */
  protected alternarPagina(): void {
    const marcar = !this.paginaToda();
    this.selecionados.update((atual) => {
      const novo = new Set(atual);
      for (const t of this.visiveis()) {
        if (marcar) {
          novo.add(t.id);
        } else {
          novo.delete(t.id);
        }
      }
      return novo;
    });
  }

  protected selecionarTodos(): void {
    this.selecionados.set(new Set(this.filtrados().map((t) => t.id)));
  }

  protected limparSelecao(): void {
    this.selecionados.set(new Set());
    this.novoStatus.set('');
  }

  protected async aplicarStatus(): Promise<void> {
    const status = this.novoStatus();
    if (!status || this.aplicando()) {
      return;
    }
    const rotulo = STATUS_OPCOES.find((o) => o.valor === status)?.rotulo ?? status;
    const { alterar, jaEstao } = planejarLote(this.selecao(), status);
    if (!alterar.length) {
      this.toast.info(`Todos os TCCs selecionados já estão como “${rotulo}”.`);
      return;
    }
    const confirmado = await this.confirmacao.confirmar({
      titulo: `Alterar o status de ${contarTccs(alterar.length)}?`,
      mensagem:
        `${alterar.length === 1 ? 'O trabalho passará' : 'Os trabalhos passarão'} para “${rotulo}”.` +
        (jaEstao
          ? ` ${contarTccs(jaEstao)} já ${jaEstao === 1 ? 'está' : 'estão'} assim e não ${jaEstao === 1 ? 'será alterado' : 'serão alterados'}.`
          : ''),
      confirmar: 'Alterar status',
    });
    if (!confirmado) {
      return;
    }
    this.aplicando.set(true);
    this.tccService
      .alterarStatusEmLote(alterar, status)
      .pipe(finalize(() => this.aplicando.set(false)))
      .subscribe(({ atualizados, falhas }) => {
        atualizados.forEach((t) => this.substituir(t));
        if (atualizados.length) {
          const plural = atualizados.length === 1 ? 'alterado' : 'alterados';
          this.toast.sucesso(`${contarTccs(atualizados.length)} ${plural} para “${rotulo}”.`);
        }
        if (falhas.length) {
          // Mantém marcados só os que falharam, para tentar de novo.
          this.selecionados.set(new Set(falhas.map((f) => f.id)));
          const um = falhas.length === 1;
          this.toast.erro(
            `${contarTccs(falhas.length)} não ${um ? 'pôde ser alterado' : 'puderam ser alterados'}: ${falhas[0].erro}`,
          );
        } else {
          this.limparSelecao();
        }
      });
  }
}
