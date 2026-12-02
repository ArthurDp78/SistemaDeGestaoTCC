import { Injectable, inject } from '@angular/core';
import { Observable, catchError, from, map, mergeMap, of, toArray } from 'rxjs';
import { mensagemDeErro } from '../http/api-error';
import { Estatisticas } from '../models/estatisticas.model';
import { StatusTcc, Tcc, TccPayload } from '../models/tcc.model';
import { ApiService } from './api.service';

const RECURSO = 'tccs';

/** Quantas requisições da alteração em lote ficam em andamento ao mesmo tempo. */
export const CONCORRENCIA_LOTE = 4;

/** Resultado de uma alteração em lote: o que deu certo e o que falhou (com o motivo). */
export interface ResultadoLote {
  atualizados: Tcc[];
  falhas: { id: number; erro: string }[];
}

/**
 * Monta o `FormData` exigido pelo backend (multipart/form-data) para suportar
 * o upload do PDF. Valores nulos são enviados vazios para limpar o campo.
 */
export function montarFormData(dados: TccPayload, arquivo?: File | null): FormData {
  const form = new FormData();
  for (const [campo, valor] of Object.entries(dados)) {
    form.append(campo, valor === null || valor === undefined ? '' : String(valor));
  }
  if (arquivo) {
    form.append('arquivo', arquivo, arquivo.name);
  }
  return form;
}

@Injectable({ providedIn: 'root' })
export class TccService {
  private readonly api = inject(ApiService);

  listar(busca?: string): Observable<Tcc[]> {
    return this.api.listar<Tcc>(RECURSO, busca);
  }

  obter(id: number | string): Observable<Tcc> {
    return this.api.obter<Tcc>(RECURSO, id);
  }

  criar(dados: TccPayload, arquivo?: File | null): Observable<Tcc> {
    return this.api.criar<Tcc>(RECURSO, montarFormData(dados, arquivo));
  }

  atualizar(id: number | string, dados: TccPayload, arquivo?: File | null): Observable<Tcc> {
    return this.api.atualizar<Tcc>(RECURSO, id, montarFormData(dados, arquivo));
  }

  alterarStatus(id: number | string, status: StatusTcc): Observable<Tcc> {
    return this.api.atualizarParcial<Tcc>(RECURSO, id, { status });
  }

  /** Envia (ou substitui) só o PDF, via PATCH multipart: os demais campos não mudam. */
  enviarArquivo(id: number | string, arquivo: File): Observable<Tcc> {
    const form = new FormData();
    form.append('arquivo', arquivo, arquivo.name);
    return this.api.atualizarParcial<Tcc>(RECURSO, id, form);
  }

  /** Remove o PDF: no multipart, `arquivo` vazio faz o DRF gravar `null` no campo. */
  removerArquivo(id: number | string): Observable<Tcc> {
    const form = new FormData();
    form.append('arquivo', '');
    return this.api.atualizarParcial<Tcc>(RECURSO, id, form);
  }

  /**
   * Baixa o PDF como `Blob`. Necessário para a pré-visualização: o Django envia
   * `X-Frame-Options: DENY`, então a URL do PDF não abre direto num `<iframe>`.
   */
  baixarArquivo(url: string): Observable<Blob> {
    return this.api.obterArquivo(url);
  }

  /**
   * Altera o status de vários TCCs. A API não tem rota de lote, então é um PATCH
   * por TCC, no máximo `CONCORRENCIA_LOTE` por vez. Uma falha não interrompe as
   * demais: cada erro é capturado e devolvido em `falhas`.
   */
  alterarStatusEmLote(ids: readonly number[], status: StatusTcc): Observable<ResultadoLote> {
    return from(ids).pipe(
      mergeMap(
        (id) =>
          this.alterarStatus(id, status).pipe(
            map((tcc) => ({ id, tcc, erro: null as string | null })),
            catchError((e) => of({ id, tcc: null, erro: mensagemDeErro(e) })),
          ),
        CONCORRENCIA_LOTE,
      ),
      toArray(),
      map((resultados) => ({
        atualizados: resultados.flatMap((r) => (r.tcc ? [r.tcc] : [])),
        falhas: resultados.flatMap((r) => (r.erro !== null ? [{ id: r.id, erro: r.erro }] : [])),
      })),
    );
  }

  remover(id: number | string): Observable<void> {
    return this.api.remover(RECURSO, id);
  }

  estatisticas(): Observable<Estatisticas> {
    return this.api.obterRota<Estatisticas>(`${RECURSO}/estatisticas`);
  }
}
