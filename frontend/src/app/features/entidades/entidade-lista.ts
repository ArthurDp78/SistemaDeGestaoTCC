import { Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of, switchMap, tap } from 'rxjs';
import { mensagemDeErro } from '../../core/http/api-error';
import { EntidadesService } from '../../core/services/entidades.service';
import { ReferenciasService } from '../../core/services/referencias.service';
import { TccService } from '../../core/services/tcc.service';
import { Avatar } from '../../shared/avatar/avatar';
import { Busca } from '../../shared/busca/busca';
import { EstadoLista } from '../../shared/estado-lista/estado-lista';
import { PageHeader } from '../../shared/page-header/page-header';
import { Paginacao, paginar } from '../../shared/paginacao/paginacao';
import { ChaveEntidade, Contexto, ENTIDADES } from './entidades.config';

/** Remove acentos e caixa para comparar textos na busca feita no cliente. */
function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/**
 * Listagem genérica (com busca) das entidades acadêmicas. A entidade exibida é
 * definida em `data: { entidade }` na rota e descrita em `entidades.config.ts`.
 */
@Component({
  selector: 'app-entidade-lista',
  imports: [RouterLink, Avatar, Busca, EstadoLista, PageHeader, Paginacao],
  templateUrl: './entidade-lista.html',
  styleUrl: './entidade-lista.scss',
})
export class EntidadeLista {
  private readonly entidades = inject(EntidadesService);
  private readonly referencias = inject(ReferenciasService);
  private readonly tccService = inject(TccService);

  /** Chave da entidade, vinda de `data` da rota (`withComponentInputBinding`). */
  readonly entidade = input.required<ChaveEntidade>();

  protected readonly config = computed(() => ENTIDADES[this.entidade()]);

  private readonly itens = signal<{ id: number }[]>([]);
  private readonly contexto = signal<Contexto | null>(null);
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
      celulas: config.colunas.map((c) => ({
        valor: c.valor(item, ctx),
        // Só vira link quando há algo a mostrar (contagem maior que zero).
        link: c.link && Number(c.valor(item, ctx)) > 0 ? c.link(item) : null,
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
  protected readonly visiveis = computed(() => paginar(this.linhas(), this.pagina(), this.tamanhoPagina));

  /** O que dispara uma nova carga: troca de entidade ou, no modo servidor, novo termo. */
  private readonly consulta = computed(() => ({
    chave: this.entidade(),
    busca: this.config().buscaNoServidor ? this.termo() : '',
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
            itens: ENTIDADES[chave].carregar(this.entidades, busca),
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
}
