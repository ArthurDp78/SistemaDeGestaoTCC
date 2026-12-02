import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { mensagemDeErro } from '../../../core/http/api-error';
import {
  IDIOMA_OPCOES,
  IdiomaTcc,
  SEMESTRE_OPCOES,
  STATUS_OPCOES,
  StatusTcc,
  TIPO_OPCOES,
  Tcc,
  TccPayload,
  TipoTcc,
} from '../../../core/models/tcc.model';
import { Referencias, ReferenciasService } from '../../../core/services/referencias.service';
import { TccService } from '../../../core/services/tcc.service';
import { ToastService } from '../../../core/services/toast.service';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';
import { Migalha, Migalhas } from '../../../shared/migalhas/migalhas';
import { PageHeader } from '../../../shared/page-header/page-header';
import { OpcaoBusca, SelecaoBusca } from '../../../shared/selecao-busca/selecao-busca';

/** Tamanho máximo aceito para o PDF no cliente (o backend não impõe limite). */
export const TAMANHO_MAXIMO_PDF = 20 * 1024 * 1024;

/** Retorna uma mensagem de erro se o arquivo não for um PDF válido; senão, `null`. */
export function validarPdf(arquivo: File): string | null {
  const ehPdf = arquivo.type === 'application/pdf' || arquivo.name.toLowerCase().endsWith('.pdf');
  if (!ehPdf) {
    return 'Envie um arquivo no formato PDF.';
  }
  if (arquivo.size > TAMANHO_MAXIMO_PDF) {
    return 'O PDF deve ter no máximo 20 MB.';
  }
  return null;
}

@Component({
  selector: 'app-tcc-formulario',
  imports: [ReactiveFormsModule, RouterLink, EstadoLista, Migalhas, PageHeader, SelecaoBusca],
  templateUrl: './tcc-formulario.html',
  styleUrl: './tcc-formulario.scss',
})
export class TccFormulario {
  private readonly tccService = inject(TccService);
  private readonly referencias = inject(ReferenciasService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  /** Parâmetro de rota `:id`; ausente no cadastro, presente na edição. */
  readonly id = input<string>();
  protected readonly editando = computed(() => !!this.id());

  protected readonly migalhas = computed<Migalha[]>(() =>
    this.editando()
      ? [
          { rotulo: 'TCCs', rota: '/tccs' },
          { rotulo: 'Detalhes', rota: ['/tccs', this.id()] },
          { rotulo: 'Editar' },
        ]
      : [{ rotulo: 'TCCs', rota: '/tccs' }, { rotulo: 'Novo TCC' }],
  );

  protected readonly tipoOpcoes = TIPO_OPCOES;
  protected readonly idiomaOpcoes = IDIOMA_OPCOES;
  protected readonly statusOpcoes = STATUS_OPCOES;
  protected readonly semestreOpcoes = SEMESTRE_OPCOES;

  /** Campos do formulário que referenciam um professor. */
  protected readonly camposProfessor = [
    { campo: 'orientador', rotulo: 'Orientador', obrigatorio: true },
    { campo: 'coorientador', rotulo: 'Coorientador', obrigatorio: false },
    { campo: 'presidente', rotulo: 'Presidente da banca', obrigatorio: true },
    { campo: 'primeiro_membro', rotulo: '1º membro da banca', obrigatorio: true },
    { campo: 'segundo_membro', rotulo: '2º membro da banca', obrigatorio: true },
  ] as const;

  protected readonly camposObrigatorios = [
    { rotulo: 'Identificação', campos: ['titulo', 'resumo', 'palavras_chave', 'tipo', 'idioma'] },
    {
      rotulo: 'Pessoas',
      campos: [
        'aluno',
        ...this.camposProfessor.filter((item) => item.obrigatorio).map((item) => item.campo),
      ],
    },
  ] as const;

  protected totalPreenchido(campos: readonly (keyof typeof this.form.controls)[]): number {
    return campos.filter((campo) => this.form.controls[campo].valid).length;
  }

  protected readonly refs = signal<Referencias | null>(null);
  protected readonly carregando = signal(true);
  protected readonly erroCarga = signal<string | null>(null);
  protected readonly salvando = signal(false);
  protected readonly erroEnvio = signal<string | null>(null);

  protected readonly opcoesAlunos = computed<OpcaoBusca[]>(() =>
    (this.refs()?.alunos ?? []).map((a) => ({ valor: a.id, rotulo: a.nome, detalhe: a.matricula })),
  );
  protected readonly opcoesProfessores = computed<OpcaoBusca[]>(() =>
    (this.refs()?.professores ?? []).map((p) => ({ valor: p.id, rotulo: p.nome })),
  );

  protected readonly arquivo = signal<File | null>(null);
  protected readonly erroArquivo = signal<string | null>(null);
  protected readonly arquivoAtual = signal<string | null>(null);
  protected readonly arrastando = signal(false);

  protected readonly form = new FormGroup({
    titulo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(255)],
    }),
    resumo: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    palavras_chave: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(255)],
    }),
    tipo: new FormControl<TipoTcc | null>(null, Validators.required),
    idioma: new FormControl<IdiomaTcc | null>('PT', Validators.required),
    aluno: new FormControl<number | null>(null, Validators.required),
    orientador: new FormControl<number | null>(null, Validators.required),
    coorientador: new FormControl<number | null>(null),
    presidente: new FormControl<number | null>(null, Validators.required),
    primeiro_membro: new FormControl<number | null>(null, Validators.required),
    segundo_membro: new FormControl<number | null>(null, Validators.required),
    semestre_letivo_defesa: new FormControl<string | null>(null),
    status: new FormControl<StatusTcc>('0', { nonNullable: true }),
  });

  constructor() {
    effect(() => this.carregar(this.id()));
  }

  private carregar(id: string | undefined): void {
    this.carregando.set(true);
    this.erroCarga.set(null);
    forkJoin({
      refs: this.referencias.carregar(),
      tcc: id ? this.tccService.obter(id) : of(null),
    })
      .pipe(
        catchError((e) => {
          this.erroCarga.set(mensagemDeErro(e));
          return of(null);
        }),
        finalize(() => this.carregando.set(false)),
      )
      .subscribe((r) => {
        if (!r) {
          return;
        }
        this.refs.set(r.refs);
        if (r.tcc) {
          this.preencher(r.tcc);
        }
      });
  }

  private preencher(tcc: Tcc): void {
    this.form.patchValue({
      titulo: tcc.titulo,
      resumo: tcc.resumo,
      palavras_chave: tcc.palavras_chave,
      tipo: tcc.tipo,
      idioma: tcc.idioma,
      aluno: tcc.aluno,
      orientador: tcc.orientador,
      coorientador: tcc.coorientador,
      presidente: tcc.presidente,
      primeiro_membro: tcc.primeiro_membro,
      segundo_membro: tcc.segundo_membro,
      semestre_letivo_defesa: tcc.semestre_letivo_defesa || null,
      status: tcc.status,
    });
    this.arquivoAtual.set(tcc.arquivo);
  }

  protected invalido(campo: string): boolean {
    const c = this.form.get(campo);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  // ----- Upload de PDF -----

  protected aoEscolherArquivo(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    this.definirArquivo(entrada.files?.[0] ?? null);
    entrada.value = '';
  }

  protected aoSoltar(evento: DragEvent): void {
    evento.preventDefault();
    this.arrastando.set(false);
    this.definirArquivo(evento.dataTransfer?.files?.[0] ?? null);
  }

  protected aoArrastar(evento: DragEvent): void {
    evento.preventDefault();
    this.arrastando.set(true);
  }

  protected removerArquivo(): void {
    this.arquivo.set(null);
    this.erroArquivo.set(null);
  }

  private definirArquivo(arquivo: File | null): void {
    if (!arquivo) {
      return;
    }
    const erro = validarPdf(arquivo);
    this.erroArquivo.set(erro);
    if (!erro) {
      this.arquivo.set(arquivo);
    }
  }

  protected tamanho(arquivo: File): string {
    const mb = arquivo.size / (1024 * 1024);
    return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(arquivo.size / 1024))} KB`;
  }

  // ----- Envio -----

  protected salvar(): void {
    this.erroEnvio.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dados: TccPayload = {
      titulo: v.titulo.trim(),
      resumo: v.resumo.trim(),
      palavras_chave: v.palavras_chave.trim(),
      tipo: v.tipo as TipoTcc,
      idioma: v.idioma as IdiomaTcc,
      aluno: v.aluno as number,
      orientador: v.orientador as number,
      coorientador: v.coorientador,
      presidente: v.presidente as number,
      primeiro_membro: v.primeiro_membro as number,
      segundo_membro: v.segundo_membro as number,
      semestre_letivo_defesa: v.semestre_letivo_defesa,
      status: v.status,
    };

    const id = this.id();
    const arquivo = this.arquivo();
    const requisicao = id
      ? this.tccService.atualizar(id, dados, arquivo)
      : this.tccService.criar(dados, arquivo);

    this.salvando.set(true);
    requisicao.pipe(finalize(() => this.salvando.set(false))).subscribe({
      next: (tcc) => {
        this.toast.sucesso(id ? 'Alterações salvas.' : 'TCC cadastrado com sucesso.');
        this.router.navigate(['/tccs', tcc.id]);
      },
      error: (e) => {
        this.erroEnvio.set(mensagemDeErro(e));
        this.toast.erro('Não foi possível salvar o TCC.');
      },
    });
  }
}
