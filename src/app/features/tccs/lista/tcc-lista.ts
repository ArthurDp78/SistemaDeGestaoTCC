import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, catchError, finalize, forkJoin, of, switchMap, tap } from 'rxjs';
import { mensagemDeErro } from '../../../core/http/api-error';
import {
  STATUS_OPCOES,
  TIPO_OPCOES,
  Tcc,
} from '../../../core/models/tcc.model';
import { ReferenciasService, indexar } from '../../../core/services/referencias.service';
import { TccService } from '../../../core/services/tcc.service';
import { Busca } from '../../../shared/busca/busca';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';
import { PageHeader } from '../../../shared/page-header/page-header';
import { Paginacao, paginar } from '../../../shared/paginacao/paginacao';
import { StatusEditor } from '../status-editor/status-editor';

@Component({
  selector: 'app-tcc-lista',
  imports: [RouterLink, Busca, EstadoLista, PageHeader, Paginacao, StatusEditor],
  templateUrl: './tcc-lista.html',
  styleUrl: './tcc-lista.scss',
})
export class TccLista {
  private readonly tccService = inject(TccService);
  private readonly referencias = inject(ReferenciasService);
  private readonly termo$ = new BehaviorSubject('');

  protected readonly statusOpcoes = STATUS_OPCOES;
  protected readonly tipoOpcoes = TIPO_OPCOES;

  protected readonly tccs = signal<Tcc[]>([]);
  protected readonly alunosPorId = signal(new Map<number, { nome: string; matricula: string }>());
  protected readonly professoresPorId = signal(new Map<number, { nome: string }>());

  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly termo = signal('');
  protected readonly filtroStatus = signal('');
  protected readonly filtroTipo = signal('');

  /** Aplica no cliente os filtros de status e tipo sobre o resultado da busca. */
  protected readonly filtrados = computed(() => {
    const status = this.filtroStatus();
    const tipo = this.filtroTipo();
    return this.tccs().filter((t) => (!status || t.status === status) && (!tipo || t.tipo === tipo));
  });

  protected readonly pagina = signal(1);
  protected readonly tamanhoPagina = 15;
  protected readonly visiveis = computed(() => paginar(this.filtrados(), this.pagina(), this.tamanhoPagina));

  constructor() {
    this.termo$
      .pipe(
        tap(() => {
          this.carregando.set(true);
          this.erro.set(null);
        }),
        switchMap((termo) =>
          forkJoin({
            refs: this.referencias.carregar(),
            tccs: this.tccService.listar(termo),
          }).pipe(
            catchError((e) => {
              this.erro.set(mensagemDeErro(e));
              return of(null);
            }),
            finalize(() => this.carregando.set(false)),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((resultado) => {
        if (!resultado) {
          return;
        }
        this.alunosPorId.set(indexar(resultado.refs.alunos));
        this.professoresPorId.set(indexar(resultado.refs.professores));
        this.tccs.set(resultado.tccs);
      });
  }

  protected buscar(termo: string): void {
    this.termo.set(termo);
    this.pagina.set(1);
    this.termo$.next(termo);
  }

  protected filtrar(campo: 'status' | 'tipo', valor: string): void {
    (campo === 'status' ? this.filtroStatus : this.filtroTipo).set(valor);
    this.pagina.set(1);
  }

  protected limparFiltros(): void {
    this.filtroStatus.set('');
    this.filtroTipo.set('');
    this.pagina.set(1);
  }

  /** Substitui na lista o TCC que teve o status alterado. */
  protected substituir(atualizado: Tcc): void {
    this.tccs.update((lista) => lista.map((t) => (t.id === atualizado.id ? atualizado : t)));
  }

  protected nomeAluno(tcc: Tcc): string {
    return this.alunosPorId().get(tcc.aluno)?.nome ?? '—';
  }

  protected nomeProfessor(id: number | null): string {
    return id === null ? '—' : (this.professoresPorId().get(id)?.nome ?? '—');
  }
}
