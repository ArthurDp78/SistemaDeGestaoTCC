import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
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
import { validarPdf } from '../formulario/tcc-formulario';
import { StatusEditor } from '../status-editor/status-editor';

/** Data e hora no formato brasileiro, usada no rodapé da ficha impressa. */
export function formatarDataImpressao(data: Date): string {
  const dois = (n: number) => String(n).padStart(2, '0');
  return (
    `${dois(data.getDate())}/${dois(data.getMonth() + 1)}/${data.getFullYear()} ` +
    `às ${dois(data.getHours())}:${dois(data.getMinutes())}`
  );
}

@Component({
  selector: 'app-tcc-detalhe',
  imports: [RouterLink, Avatar, EstadoLista, LinhaStatus, Migalhas, PageHeader, StatusEditor],
  templateUrl: './tcc-detalhe.html',
  styleUrl: './tcc-detalhe.scss',
  // Atualiza a data também quando a impressão é aberta pelo Ctrl+P.
  host: { '(window:beforeprint)': 'marcarImpressao()' },
})
export class TccDetalhe {
  private readonly tccService = inject(TccService);
  private readonly referencias = inject(ReferenciasService);
  private readonly router = inject(Router);
  private readonly confirmacao = inject(ConfirmacaoService);
  private readonly toast = inject(ToastService);
  private readonly sanitizer = inject(DomSanitizer);

  /** Parâmetro de rota `:id` (via `withComponentInputBinding`). */
  readonly id = input.required<string>();

  protected readonly tcc = signal<Tcc | null>(null);
  private readonly refs = signal<Referencias | null>(null);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly excluindo = signal(false);
  protected readonly erroExclusao = signal<string | null>(null);

  // ----- Gestão do PDF -----
  protected readonly enviandoArquivo = signal(false);
  protected readonly erroArquivo = signal<string | null>(null);
  protected readonly arrastando = signal(false);
  protected readonly carregandoPrevia = signal(false);
  /** URL `blob:` do PDF exibido no `<iframe>`; `null` quando a visualização está fechada. */
  protected readonly previa = signal<SafeResourceUrl | null>(null);
  /** URL `blob:` crua, guardada para liberar a memória com `revokeObjectURL`. */
  private urlPrevia: string | null = null;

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
      .map((i) => ({ papel: i.papel, id: i.id, nome: this.nomeProfessor(i.id) }));
  });

  /** Momento da impressão, exibido no rodapé visível só no papel. */
  protected readonly dataImpressao = signal(formatarDataImpressao(new Date()));

  constructor() {
    effect(() => this.carregar(this.id()));
    inject(DestroyRef).onDestroy(() => this.fecharPrevia());
  }

  protected marcarImpressao(): void {
    this.dataImpressao.set(formatarDataImpressao(new Date()));
  }

  protected imprimir(): void {
    this.marcarImpressao();
    window.print();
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
          this.fecharPrevia();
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

  // ----- Gestão do PDF -----

  protected aoEscolherArquivo(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const arquivo = entrada.files?.[0];
    entrada.value = '';
    if (arquivo) {
      this.enviarPdf(arquivo);
    }
  }

  protected aoArrastar(evento: DragEvent): void {
    evento.preventDefault();
    this.arrastando.set(true);
  }

  protected aoSoltar(evento: DragEvent): void {
    evento.preventDefault();
    this.arrastando.set(false);
    const arquivo = evento.dataTransfer?.files?.[0];
    if (arquivo) {
      this.enviarPdf(arquivo);
    }
  }

  /** Envia o PDF escolhido (novo ou substituto) direto daqui, sem passar pelo formulário. */
  private enviarPdf(arquivo: File): void {
    const tcc = this.tcc();
    if (!tcc || this.enviandoArquivo()) {
      return;
    }
    const erro = validarPdf(arquivo);
    this.erroArquivo.set(erro);
    if (erro) {
      return;
    }
    const substituindo = !!tcc.arquivo;
    this.enviandoArquivo.set(true);
    this.tccService
      .enviarArquivo(tcc.id, arquivo)
      .pipe(finalize(() => this.enviandoArquivo.set(false)))
      .subscribe({
        next: (atualizado) => {
          this.fecharPrevia();
          this.tcc.set(atualizado);
          this.toast.sucesso(substituindo ? 'PDF substituído.' : 'PDF enviado.');
        },
        error: (e) => this.erroArquivo.set(mensagemDeErro(e)),
      });
  }

  protected async removerPdf(): Promise<void> {
    const tcc = this.tcc();
    if (!tcc?.arquivo) {
      return;
    }
    const confirmado = await this.confirmacao.confirmar({
      titulo: 'Remover o PDF?',
      mensagem: `O arquivo "${this.nomeArquivo()}" será desvinculado deste trabalho. Os demais dados do TCC não mudam.`,
      confirmar: 'Remover PDF',
      perigo: true,
    });
    if (!confirmado) {
      return;
    }
    this.enviandoArquivo.set(true);
    this.erroArquivo.set(null);
    this.tccService
      .removerArquivo(tcc.id)
      .pipe(finalize(() => this.enviandoArquivo.set(false)))
      .subscribe({
        next: (atualizado) => {
          this.fecharPrevia();
          this.tcc.set(atualizado);
          this.toast.sucesso('PDF removido.');
        },
        error: (e) => this.erroArquivo.set(mensagemDeErro(e)),
      });
  }

  /** Abre/fecha a pré-visualização do PDF dentro da página. */
  protected alternarPrevia(): void {
    if (this.previa()) {
      this.fecharPrevia();
      return;
    }
    this.comPdf((url) => {
      this.urlPrevia = url;
      this.previa.set(this.sanitizer.bypassSecurityTrustResourceUrl(url));
      setTimeout(() =>
        document.getElementById('previa-pdf')?.scrollIntoView({ behavior: 'smooth' }),
      );
    });
  }

  /**
   * Baixa o PDF com o nome original. Um `<a download>` apontando direto para o
   * backend não funciona: o navegador ignora `download` em links de outra origem.
   */
  protected baixar(): void {
    this.comPdf((url) => {
      const link = document.createElement('a');
      link.href = url;
      link.download = this.nomeArquivo() || 'tcc.pdf';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url));
    });
  }

  private fecharPrevia(): void {
    if (this.urlPrevia) {
      URL.revokeObjectURL(this.urlPrevia);
      this.urlPrevia = null;
    }
    this.previa.set(null);
  }

  /** Busca o PDF atual como `Blob` e entrega uma URL local (`blob:`) para ele. */
  private comPdf(usar: (url: string) => void): void {
    const arquivo = this.tcc()?.arquivo;
    if (!arquivo || this.carregandoPrevia()) {
      return;
    }
    this.carregandoPrevia.set(true);
    this.erroArquivo.set(null);
    this.tccService
      .baixarArquivo(arquivo)
      .pipe(finalize(() => this.carregandoPrevia.set(false)))
      .subscribe({
        next: (blob) => usar(URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))),
        error: (e) => this.erroArquivo.set(mensagemDeErro(e)),
      });
  }
}
