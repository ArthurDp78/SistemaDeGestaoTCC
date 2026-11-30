import { Observable } from 'rxjs';
import { Aluno, Curso, Departamento, Professor, UnidadeAcademica } from '../../core/models/entidades.model';
import { Tcc } from '../../core/models/tcc.model';
import { EntidadesService } from '../../core/services/entidades.service';
import { Referencias, indexar } from '../../core/services/referencias.service';

/** Dados auxiliares disponíveis para montar as colunas de cada listagem. */
export interface Contexto {
  refs: Referencias;
  tccs: Tcc[];
}

export interface Coluna<T> {
  titulo: string;
  valor: (item: T, ctx: Contexto) => string | number;
  /** Destaca a coluna (negrito), usada para o nome principal. */
  destaque?: boolean;
  /** Alinha à direita (colunas numéricas). */
  numerica?: boolean;
  /** Mostra um avatar com as iniciais ao lado do texto (colunas de nome de pessoa). */
  avatar?: boolean;
  /** Transforma a célula em link para a lista de TCCs filtrada (query params). */
  link?: (item: T) => Record<string, number>;
}

export interface EntidadeConfig<T extends { id: number }> {
  titulo: string;
  subtitulo: string;
  placeholderBusca: string;
  mensagemVazia: string;
  /** Quando `true`, a busca é feita pelo backend (`?search=`); senão, no cliente. */
  buscaNoServidor: boolean;
  carregar: (servico: EntidadesService, busca: string) => Observable<T[]>;
  colunas: Coluna<T>[];
}

export type ChaveEntidade =
  | 'alunos'
  | 'professores'
  | 'cursos'
  | 'departamentos'
  | 'unidades-academicas';

const contar = <T>(lista: readonly T[], predicado: (item: T) => boolean): number =>
  lista.filter(predicado).length;

const alunos: EntidadeConfig<Aluno> = {
  titulo: 'Alunos',
  subtitulo: 'Estudantes cadastrados e a quantidade de TCCs de cada um.',
  placeholderBusca: 'Buscar por nome ou matrícula',
  mensagemVazia: 'Nenhum aluno encontrado.',
  buscaNoServidor: true,
  carregar: (s, busca) => s.alunos(busca),
  colunas: [
    { titulo: 'Nome', valor: (a) => a.nome, destaque: true, avatar: true },
    { titulo: 'Matrícula', valor: (a) => a.matricula },
    {
      titulo: 'Curso',
      valor: (a, c) => indexar(c.refs.cursos).get(a.curso)?.nome ?? '—',
    },
    {
      titulo: 'TCCs',
      valor: (a, c) => contar(c.tccs, (t) => t.aluno === a.id),
      numerica: true,
      link: (a) => ({ aluno: a.id }),
    },
  ],
};

const professores: EntidadeConfig<Professor> = {
  titulo: 'Professores',
  subtitulo: 'Docentes e a quantidade de trabalhos que orientam.',
  placeholderBusca: 'Buscar por nome',
  mensagemVazia: 'Nenhum professor encontrado.',
  buscaNoServidor: true,
  carregar: (s, busca) => s.professores(busca),
  colunas: [
    { titulo: 'Nome', valor: (p) => p.nome, destaque: true, avatar: true },
    {
      titulo: 'Departamento',
      valor: (p, c) => {
        const d = indexar(c.refs.departamentos).get(p.departamento);
        return d ? `${d.nome} (${d.sigla})` : '—';
      },
    },
    {
      titulo: 'Unidade acadêmica',
      valor: (p, c) => {
        const d = indexar(c.refs.departamentos).get(p.departamento);
        return d ? (indexar(c.refs.unidades).get(d.unidade_academica)?.sigla ?? '—') : '—';
      },
    },
    {
      titulo: 'Orientações',
      valor: (p, c) => contar(c.tccs, (t) => t.orientador === p.id),
      numerica: true,
      link: (p) => ({ orientador: p.id }),
    },
  ],
};

const cursos: EntidadeConfig<Curso> = {
  titulo: 'Cursos',
  subtitulo: 'Cursos de graduação e o número de alunos de cada um.',
  placeholderBusca: 'Buscar por nome, sigla ou código',
  mensagemVazia: 'Nenhum curso encontrado.',
  buscaNoServidor: false,
  carregar: (s) => s.cursos(),
  colunas: [
    { titulo: 'Nome', valor: (c) => c.nome, destaque: true },
    { titulo: 'Sigla', valor: (c) => c.sigla },
    { titulo: 'Código', valor: (c) => c.codigo },
    {
      titulo: 'Alunos',
      valor: (c, ctx) => contar(ctx.refs.alunos, (a) => a.curso === c.id),
      numerica: true,
    },
  ],
};

const departamentos: EntidadeConfig<Departamento> = {
  titulo: 'Departamentos',
  subtitulo: 'Departamentos, suas unidades acadêmicas e seus professores.',
  placeholderBusca: 'Buscar por nome, sigla ou unidade',
  mensagemVazia: 'Nenhum departamento encontrado.',
  buscaNoServidor: false,
  carregar: (s) => s.departamentos(),
  colunas: [
    { titulo: 'Nome', valor: (d) => d.nome, destaque: true },
    { titulo: 'Sigla', valor: (d) => d.sigla },
    {
      titulo: 'Unidade acadêmica',
      valor: (d, c) => indexar(c.refs.unidades).get(d.unidade_academica)?.nome ?? '—',
    },
    {
      titulo: 'Professores',
      valor: (d, c) => contar(c.refs.professores, (p) => p.departamento === d.id),
      numerica: true,
    },
  ],
};

const unidades: EntidadeConfig<UnidadeAcademica> = {
  titulo: 'Unidades Acadêmicas',
  subtitulo: 'Unidades acadêmicas e a quantidade de departamentos vinculados.',
  placeholderBusca: 'Buscar por nome ou sigla',
  mensagemVazia: 'Nenhuma unidade acadêmica encontrada.',
  buscaNoServidor: false,
  carregar: (s) => s.unidadesAcademicas(),
  colunas: [
    { titulo: 'Nome', valor: (u) => u.nome, destaque: true },
    { titulo: 'Sigla', valor: (u) => u.sigla },
    {
      titulo: 'Departamentos',
      valor: (u, c) => contar(c.refs.departamentos, (d) => d.unidade_academica === u.id),
      numerica: true,
    },
  ],
};

/** Registro das listagens, indexado pela chave informada em `data` da rota. */
export const ENTIDADES: Record<ChaveEntidade, EntidadeConfig<{ id: number }>> = {
  alunos: alunos as unknown as EntidadeConfig<{ id: number }>,
  professores: professores as unknown as EntidadeConfig<{ id: number }>,
  cursos: cursos as unknown as EntidadeConfig<{ id: number }>,
  departamentos: departamentos as unknown as EntidadeConfig<{ id: number }>,
  'unidades-academicas': unidades as unknown as EntidadeConfig<{ id: number }>,
};
