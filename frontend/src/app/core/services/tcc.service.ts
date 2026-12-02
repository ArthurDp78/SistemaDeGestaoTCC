import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Estatisticas } from '../models/estatisticas.model';
import { StatusTcc, Tcc, TccPayload } from '../models/tcc.model';
import { ApiService } from './api.service';

const RECURSO = 'tccs';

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

  remover(id: number | string): Observable<void> {
    return this.api.remover(RECURSO, id);
  }

  estatisticas(): Observable<Estatisticas> {
    return this.api.obterRota<Estatisticas>(`${RECURSO}/estatisticas`);
  }
}
