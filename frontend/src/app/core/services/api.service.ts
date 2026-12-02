import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';

/** Resposta paginada do DRF (caso o backend passe a paginar). */
interface Pagina<T> {
  results: T[];
}

function ehPagina<T>(dado: T[] | Pagina<T>): dado is Pagina<T> {
  return !Array.isArray(dado) && Array.isArray((dado as Pagina<T>).results);
}

/** Cliente HTTP fino sobre a API REST: concentra a URL base e a busca (`?search=`). */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  listar<T>(recurso: string, busca?: string): Observable<T[]> {
    let params = new HttpParams();
    const termo = busca?.trim();
    if (termo) {
      params = params.set('search', termo);
    }
    return this.http
      .get<T[] | Pagina<T>>(`${this.base}/${recurso}/`, { params })
      .pipe(map((dado) => (ehPagina(dado) ? dado.results : dado)));
  }

  obter<T>(recurso: string, id: number | string): Observable<T> {
    return this.http.get<T>(`${this.base}/${recurso}/${id}/`);
  }

  criar<T>(recurso: string, corpo: unknown): Observable<T> {
    return this.http.post<T>(`${this.base}/${recurso}/`, corpo);
  }

  atualizar<T>(recurso: string, id: number | string, corpo: unknown): Observable<T> {
    return this.http.put<T>(`${this.base}/${recurso}/${id}/`, corpo);
  }

  atualizarParcial<T>(recurso: string, id: number | string, corpo: unknown): Observable<T> {
    return this.http.patch<T>(`${this.base}/${recurso}/${id}/`, corpo);
  }

  remover(recurso: string, id: number | string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${recurso}/${id}/`);
  }

  /** Rota customizada de coleção (ex.: `tccs/estatisticas`). */
  obterRota<T>(caminho: string): Observable<T> {
    return this.http.get<T>(`${this.base}/${caminho}/`);
  }

  /** Baixa um arquivo (URL absoluta, ex.: o PDF em `/media/`) como `Blob`. */
  obterArquivo(url: string): Observable<Blob> {
    return this.http.get(url, { responseType: 'blob' });
  }
}
