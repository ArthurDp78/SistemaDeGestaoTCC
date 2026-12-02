import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { mensagemDeErro } from '../../core/http/api-error';
import { Tcc } from '../../core/models/tcc.model';
import { ReferenciasService, Referencias, indexar } from '../../core/services/referencias.service';
import { TccService } from '../../core/services/tcc.service';
import { Avatar } from '../../shared/avatar/avatar';
import { EstadoLista } from '../../shared/estado-lista/estado-lista';
import { Migalha, Migalhas } from '../../shared/migalhas/migalhas';
import { PageHeader } from '../../shared/page-header/page-header';
import {
  contarPapeis,
  contarPorStatus,
  idDaRota,
  papeisDoProfessor,
  rotuloDoPapel,
} from './perfis';

/** Perfil do professor: dados acadêmicos, contagem por papel e TCCs em que participa. */
@Component({
  selector: 'app-perfil-professor',
  imports: [RouterLink, Avatar, EstadoLista, Migalhas, PageHeader],
  templateUrl: './perfil-professor.html',
  styleUrl: './perfis.scss',
})
export class PerfilProfessor {
  private readonly tccService = inject(TccService);
  private readonly referencias = inject(ReferenciasService);

  /** Parâmetro de rota `:id` (via `withComponentInputBinding`). */
  readonly id = input.required<string>();

  private readonly refs = signal<Referencias | null>(null);
  private readonly tccs = signal<Tcc[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);

  protected readonly rotuloDoPapel = rotuloDoPapel;

  protected readonly professor = computed(() => {
    const id = idDaRota(this.id());
    return id === null ? undefined : this.refs()?.professores.find((p) => p.id === id);
  });

  protected readonly departamento = computed(() =>
    this.refs()?.departamentos.find((d) => d.id === this.professor()?.departamento),
  );

  protected readonly unidade = computed(() =>
    this.refs()?.unidades.find((u) => u.id === this.departamento()?.unidade_academica),
  );

  private readonly alunos = computed(() => indexar(this.refs()?.alunos ?? []));

  protected readonly participacoes = computed(() => {
    const p = this.professor();
    return p ? papeisDoProfessor(this.tccs(), p.id) : [];
  });

  protected readonly cartoes = computed(() => {
    const c = contarPapeis(this.participacoes());
    return [
      { rotulo: 'Orientações', total: c.orientacoes },
      { rotulo: 'Coorientações', total: c.coorientacoes },
      { rotulo: 'Presidências de banca', total: c.presidencias },
      { rotulo: '1º ou 2º membro', total: c.membro },
    ];
  });

  protected readonly porStatus = computed(() =>
    contarPorStatus(this.participacoes().map((p) => p.tcc)),
  );

  protected readonly subtitulo = computed(() => {
    const d = this.departamento();
    const u = this.unidade();
    return [d && `${d.nome} (${d.sigla})`, u?.nome].filter(Boolean).join(' · ');
  });

  protected readonly migalhas = computed<Migalha[]>(() => [
    { rotulo: 'Professores', rota: '/professores' },
    { rotulo: this.professor()?.nome ?? 'Perfil' },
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

  protected nomeAluno(id: number): string {
    return this.alunos().get(id)?.nome ?? '—';
  }
}
