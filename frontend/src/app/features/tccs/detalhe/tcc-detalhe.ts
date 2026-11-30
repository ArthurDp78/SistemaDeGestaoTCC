import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { mensagemDeErro } from '../../../core/http/api-error';
import { Tcc } from '../../../core/models/tcc.model';
import { ReferenciasService, Referencias, indexar } from '../../../core/services/referencias.service';
import { ConfirmacaoService } from '../../../core/services/confirmacao.service';
import { TccService } from '../../../core/services/tcc.service';
import { ToastService } from '../../../core/services/toast.service';
import { Avatar } from '../../../shared/avatar/avatar';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';
import { LinhaStatus } from '../../../shared/linha-status/linha-status';
import { Migalha, Migalhas } from '../../../shared/migalhas/migalhas';
import { PageHeader } from '../../../shared/page-header/page-header';
import { StatusEditor } from '../status-editor/status-editor';

@Component({
  selector: 'app-tcc-detalhe',
  imports: [RouterLink, Avatar, EstadoLista, LinhaStatus, Migalhas, PageHeader, StatusEditor],
  templateUrl: './tcc-detalhe.html',
  styleUrl: './tcc-detalhe.scss',
})
export class TccDetalhe {
  private readonly tccService = inject(TccService);
  private readonly referencias = inject(ReferenciasService);
  private readonly router = inject(Router);
  private readonly confirmacao = inject(ConfirmacaoService);
  private readonly toast = inject(ToastService);

  /** Parâmetro de rota `:id` (via `withComponentInputBinding`). */
  readonly id = input.required<string>();

  protected readonly tcc = signal<Tcc | null>(null);
  private readonly refs = signal<Referencias | null>(null);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly excluindo = signal(false);
  protected readonly erroExclusao = signal<string | null>(null);

  private readonly alunos = computed(() => indexar(this.refs()?.alunos ?? []));
  private readonly professores = computed(() => indexar(this.refs()?.professores ?? []));
  private readonly cursos = computed(() => indexar(this.refs()?.cursos ?? []));

  protected readonly aluno = computed(() => this.alunos().get(this.tcc()?.aluno ?? -1));
  protected readonly curso = computed(() => this.cursos().get(this.aluno()?.curso ?? -1));

  protected readonly palavras = computed(() =>
    (this.tcc()?.palavras_chave ?? '')
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean),
  );

  protected readonly migalhas = computed<Migalha[]>(() => [
    { rotulo: 'TCCs', rota: '/tccs' },
    { rotulo: this.tcc()?.titulo ?? 'Detalhes' },
  ]);

  protected readonly subtitulo = computed(() => {
    const t = this.tcc();
    if (!t) {
      return '';
    }
    return [t.tipo_display, t.idioma_display, t.semestre_letivo_defesa && `Defesa ${t.semestre_letivo_defesa}`]
      .filter(Boolean)
      .join(' · ');
  });

  protected readonly nomeArquivo = computed(() => {
    const url = this.tcc()?.arquivo;
    if (!url) {
      return '';
    }
    try {
      return decodeURIComponent(url.split('/').pop() ?? url);
    } catch {
      return url;
    }
  });

  /** Orientação e banca examinadora, na ordem de exibição. */
  protected readonly banca = computed(() => {
    const t = this.tcc();
    if (!t) {
      return [];
    }
    const itens = [
      { papel: 'Orientador(a)', id: t.orientador },
      { papel: 'Coorientador(a)', id: t.coorientador },
      { papel: 'Presidente da banca', id: t.presidente },
      { papel: '1º membro da banca', id: t.primeiro_membro },
      { papel: '2º membro da banca', id: t.segundo_membro },
    ];
    return itens
      .filter((i) => i.id !== null)
      .map((i) => ({ papel: i.papel, nome: this.nomeProfessor(i.id) }));
  });

  constructor() {
    effect(() => this.carregar(this.id()));
  }

  private carregar(id: string): void {
    this.carregando.set(true);
    this.erro.set(null);
    forkJoin({ tcc: this.tccService.obter(id), refs: this.referencias.carregar() })
      .pipe(
        catchError((e) => {
          this.erro.set(mensagemDeErro(e));
          return of(null);
        }),
        finalize(() => this.carregando.set(false)),
      )
      .subscribe((r) => {
        if (r) {
          this.tcc.set(r.tcc);
          this.refs.set(r.refs);
        }
      });
  }

  protected nomeProfessor(id: number | null): string {
    return id === null ? '—' : (this.professores().get(id)?.nome ?? '—');
  }

  protected atualizar(tcc: Tcc): void {
    this.tcc.set(tcc);
  }

  protected async excluir(): Promise<void> {
    const tcc = this.tcc();
    if (!tcc) {
      return;
    }
    const confirmado = await this.confirmacao.confirmar({
      titulo: 'Excluir este TCC?',
      mensagem: `"${tcc.titulo}" será removido definitivamente. Esta ação não pode ser desfeita.`,
      confirmar: 'Excluir',
      perigo: true,
    });
    if (!confirmado) {
      return;
    }
    this.excluindo.set(true);
    this.erroExclusao.set(null);
    this.tccService
      .remover(tcc.id)
      .pipe(finalize(() => this.excluindo.set(false)))
      .subscribe({
        next: () => {
          this.toast.sucesso('TCC excluído.');
          this.router.navigate(['/tccs']);
        },
        error: (e) => this.erroExclusao.set(mensagemDeErro(e)),
      });
  }
}
