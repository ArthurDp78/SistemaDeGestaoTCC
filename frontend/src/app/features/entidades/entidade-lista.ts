import { Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Observable, catchError, finalize, forkJoin, of, switchMap, tap } from 'rxjs';
import { mensagemDeErro } from '../../core/http/api-error';
import { ConfirmacaoService } from '../../core/services/confirmacao.service';
import { EntidadesService } from '../../core/services/entidades.service';
import { ReferenciasService } from '../../core/services/referencias.service';
import { TccService } from '../../core/services/tcc.service';
import { ToastService } from '../../core/services/toast.service';
import { Avatar } from '../../shared/avatar/avatar';
import { Busca } from '../../shared/busca/busca';
import { EstadoLista } from '../../shared/estado-lista/estado-lista';
import { PageHeader } from '../../shared/page-header/page-header';
import { Paginacao, paginar } from '../../shared/paginacao/paginacao';
import { EntidadeFormulario, genero } from './entidade-formulario';
import { ChaveEntidade, Contexto, ENTIDADES, descreverImpacto } from './entidades.config';

type Item = { id: number } & Record<string, unknown>;

/** Remove acentos e caixa para comparar textos na busca feita no cliente. */
function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/**
 * Listagem genérica (com busca, cadastro, edição e exclusão) das entidades
 * acadêmicas. A entidade exibida é definida em `data: { entidade }` na rota e
 * descrita em `entidades.config.ts`.
 */
@Component({
  selector: 'app-entidade-lista',
  imports: [RouterLink, Avatar, Busca, EntidadeFormulario, EstadoLista, PageHeader, Paginacao],
  templateUrl: './entidade-lista.html',
  styleUrl: './entidade-lista.scss',
})
export class EntidadeLista {
  private readonly entidades = inject(EntidadesService);
  private readonly referencias = inject(ReferenciasService);
  private readonly tccService = inject(TccService);
  private readonly confirmacao = inject(ConfirmacaoService);
  private readonly toast = inject(ToastService);

  /** Chave da entidade, vinda de `data` da rota (`withComponentInputBinding`). */
  readonly entidade = input.required<ChaveEntidade>();

  protected readonly config = computed(() => ENTIDADES[this.entidade()]);

  private readonly itens = signal<Item[]>([]);
  protected readonly contexto = signal<Contexto | null>(null);
  protected readonly termo = signal('');
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);

  /** Linhas já formatadas (e filtradas, quando a busca é local). */
  protected readonly linhas = computed(() => {
    const ctx = this.contexto();
    if (!ctx) {
      return [];
    }
    const config = this.config();
    const termo = normalizar(this.termo());
    const linhas = this.itens().map((item) => ({
      id: item.id,
      item,
      celulas: config.colunas.map((c) => ({
        valor: c.valor(item, ctx),
        // Só vira link quando há algo a mostrar (contagem maior que zero).
        link: c.link && Number(c.valor(item, ctx)) > 0 ? c.link(item) : null,
        perfil: c.perfil ? c.perfil(item) : null,
      })),
    }));
    if (config.buscaNoServidor || !termo) {
      return linhas;
    }
    return linhas.filter((l) =>
      normalizar(l.celulas.map((c) => c.valor).join(' ')).includes(termo),
    );
  });

  protected readonly pagina = signal(1);
  protected readonly tamanhoPagina = 15;
  protected readonly visiveis = computed(() =>
    paginar(this.linhas(), this.pagina(), this.tamanhoPagina),
  );

  /** Diálogo de cadastro: `undefined` = fechado, `null` = novo, item = edição. */
  protected readonly emEdicao = signal<Item | null | undefined>(undefined);
  /** Id do item sendo excluído (desabilita o botão da linha). */
  protected readonly excluindo = signal<number | null>(null);
  /** Incrementado para forçar uma nova carga após salvar ou excluir. */
  private readonly versao = signal(0);

  /**
   * O que dispara uma nova carga: troca de entidade, novo termo (no modo
   * servidor) ou alteração nos dados.
   */
  private readonly consulta = computed(() => ({
    chave: this.entidade(),
    busca: this.config().buscaNoServidor ? this.termo() : '',
    versao: this.versao(),
  }));

  constructor() {
    toObservable(this.consulta)
      .pipe(
        tap(() => {
          this.carregando.set(true);
          this.erro.set(null);
        }),
        switchMap(({ chave, busca }) =>
          forkJoin({
            itens: ENTIDADES[chave].carregar(this.entidades, busca) as Observable<Item[]>,
            refs: this.referencias.carregar(),
            tccs: this.tccService.listar(),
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
      .subscribe((r) => {
        if (r) {
          this.itens.set(r.itens);
          this.contexto.set({ refs: r.refs, tccs: r.tccs });
        }
      });
  }

  protected buscar(termo: string): void {
    this.termo.set(termo);
    this.pagina.set(1);
  }

  /** Chamado pelo diálogo após salvar: invalida o cache e recarrega a lista. */
  protected aoSalvar(): void {
    this.emEdicao.set(undefined);
    this.recarregar();
  }

  protected async excluir(item: Item): Promise<void> {
    const ctx = this.contexto();
    if (!ctx) {
      return;
    }
    const config = this.config();
    const nome = String(item['nome'] ?? '');
    const impacto = descreverImpacto(config.impactoExclusao(item, ctx));
    const confirmado = await this.confirmacao.confirmar({
      titulo: `Excluir ${config.singular}?`,
      mensagem:
        `“${nome}” será removid${genero(config)} definitivamente.` +
        (impacto ? ` Também serão excluídos: ${impacto}.` : '') +
        ' Esta ação não pode ser desfeita.',
      confirmar: 'Excluir',
      perigo: true,
    });
    if (!confirmado) {
      return;
    }
    this.excluindo.set(item.id);
    this.entidades
      .remover(config.recurso, item.id)
      .pipe(finalize(() => this.excluindo.set(null)))
      .subscribe({
        next: () => {
          this.toast.sucesso(`“${nome}” excluíd${genero(config)}.`);
          this.recarregar();
        },
        error: (e) => this.toast.erro(mensagemDeErro(e)),
      });
  }

  protected recarregar(): void {
    this.referencias.invalidar();
    this.versao.update((v) => v + 1);
  }
}
