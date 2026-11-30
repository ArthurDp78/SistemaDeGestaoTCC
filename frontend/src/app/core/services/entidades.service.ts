import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Aluno, Curso, Departamento, Professor, UnidadeAcademica } from '../models/entidades.model';
import { ApiService } from './api.service';

/** Acesso de leitura às entidades acadêmicas (listagem e busca). */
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
}
