import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Aluno, Curso, Departamento, Professor, UnidadeAcademica } from '../models/entidades.model';
import { ApiService } from './api.service';

/** Acesso às entidades acadêmicas: listagem, busca e cadastro (criar, editar, excluir). */
@Injectable({ providedIn: 'root' })
export class EntidadesService {
  private readonly api = inject(ApiService);

  unidadesAcademicas(): Observable<UnidadeAcademica[]> {
    return this.api.listar<UnidadeAcademica>('unidades-academicas');
  }

  departamentos(): Observable<Departamento[]> {
    return this.api.listar<Departamento>('departamentos');
  }

  cursos(): Observable<Curso[]> {
    return this.api.listar<Curso>('cursos');
  }

  alunos(busca?: string): Observable<Aluno[]> {
    return this.api.listar<Aluno>('alunos', busca);
  }

  professores(busca?: string): Observable<Professor[]> {
    return this.api.listar<Professor>('professores', busca);
  }

  /** Cria (sem `id`) ou atualiza (com `id`, via PUT) um registro do recurso informado. */
  salvar<T>(recurso: string, dados: unknown, id?: number): Observable<T> {
    return id === undefined
      ? this.api.criar<T>(recurso, dados)
      : this.api.atualizar<T>(recurso, id, dados);
  }

  remover(recurso: string, id: number): Observable<void> {
    return this.api.remover(recurso, id);
  }
}
