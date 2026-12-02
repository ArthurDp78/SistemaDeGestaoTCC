import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { mensagemDeErro } from '../../core/http/api-error';
import { Tcc } from '../../core/models/tcc.model';
import { ReferenciasService, Referencias, indexar } from '../../core/services/referencias.service';
import { TccService } from '../../core/services/tcc.service';
import { Avatar } from '../../shared/avatar/avatar';
import { EstadoLista } from '../../shared/estado-lista/estado-lista';
import { LinhaStatus } from '../../shared/linha-status/linha-status';
import { Migalha, Migalhas } from '../../shared/migalhas/migalhas';
import { PageHeader } from '../../shared/page-header/page-header';
import { idDaRota, tccsDoAluno } from './perfis';

/** Perfil do aluno: matrícula, curso e os TCCs de sua autoria. */
@Component({
  selector: 'app-perfil-aluno',
  imports: [RouterLink, Avatar, EstadoLista, LinhaStatus, Migalhas, PageHeader],
  templateUrl: './perfil-aluno.html',
  styleUrl: './perfis.scss',
})
export class PerfilAluno {
  private readonly tccService = inject(TccService);
  private readonly referencias = inject(ReferenciasService);

  /** Parâmetro de rota `:id` (via `withComponentInputBinding`). */
  readonly id = input.required<string>();

  private readonly refs = signal<Referencias | null>(null);
  private readonly tccs = signal<Tcc[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);

  protected readonly aluno = computed(() => {
    const id = idDaRota(this.id());
    return id === null ? undefined : this.refs()?.alunos.find((a) => a.id === id);
  });

  protected readonly curso = computed(() =>
    this.refs()?.cursos.find((c) => c.id === this.aluno()?.curso),
  );

  private readonly professores = computed(() => indexar(this.refs()?.professores ?? []));

  protected readonly trabalhos = computed(() => {
    const a = this.aluno();
    return a ? tccsDoAluno(this.tccs(), a.id) : [];
  });

  protected readonly subtitulo = computed(() => {
    const a = this.aluno();
    const c = this.curso();
    return a ? [`Matrícula ${a.matricula}`, c?.nome].filter(Boolean).join(' · ') : '';
  });

  protected readonly migalhas = computed<Migalha[]>(() => [
    { rotulo: 'Alunos', rota: '/alunos' },
    { rotulo: this.aluno()?.nome ?? 'Perfil' },
  ]);

  constructor() {
    effect(() => this.carregar(this.id()));
  }

  private carregar(_id: string): void {
    this.carregando.set(true);
    this.erro.set(null);
    forkJoin({ refs: this.referencias.carregar(), tccs: this.tccService.listar() })
      .pipe(
        catchError((e) => {
          this.erro.set(mensagemDeErro(e));
          return of(null);
        }),
        finalize(() => this.carregando.set(false)),
      )
      .subscribe((r) => {
        if (r) {
          this.refs.set(r.refs);
          this.tccs.set(r.tccs);
        }
      });
  }

  protected professor(id: number) {
    return this.professores().get(id);
  }
}
