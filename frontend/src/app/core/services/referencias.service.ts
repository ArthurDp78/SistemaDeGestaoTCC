import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, shareReplay, tap } from 'rxjs';
import { Aluno, Curso, Departamento, Professor, UnidadeAcademica } from '../models/entidades.model';
import { EntidadesService } from './entidades.service';

/** Conjunto de entidades de apoio, usado para resolver IDs em nomes. */
export interface Referencias {
  alunos: Aluno[];
  professores: Professor[];
  cursos: Curso[];
  departamentos: Departamento[];
  unidades: UnidadeAcademica[];
}

/** Indexa uma lista por `id` para consultas O(1). */
export function indexar<T extends { id: number }>(lista: readonly T[]): Map<number, T> {
  return new Map(lista.map((item) => [item.id, item]));
}

/**
 * Carrega (uma única vez) as entidades que os TCCs referenciam por ID.
 * O resultado fica em cache; se a carga falhar, a próxima chamada tenta de novo.
 * Após criar, editar ou excluir uma entidade, chame `invalidar()` para recarregar.
 */
@Injectable({ providedIn: 'root' })
export class ReferenciasService {
  private readonly entidades = inject(EntidadesService);
  private cache$?: Observable<Referencias>;

  carregar(): Observable<Referencias> {
    this.cache$ ??= forkJoin({
      alunos: this.entidades.alunos(),
      professores: this.entidades.professores(),
      cursos: this.entidades.cursos(),
      departamentos: this.entidades.departamentos(),
      unidades: this.entidades.unidadesAcademicas(),
    }).pipe(
      tap({ error: () => (this.cache$ = undefined) }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.cache$;
  }

  /** Descarta o cache: a próxima chamada de `carregar()` busca tudo de novo no backend. */
  invalidar(): void {
    this.cache$ = undefined;
  }
}
