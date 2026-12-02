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
  /** Rota (`routerLink`) da página de perfil; transforma o nome em link, mantendo o avatar. */
  perfil?: (item: T) => unknown[];
}

/** Opção de um campo de seleção que referencia outra entidade pelo `id`. */
export interface OpcaoId {
  valor: number;
  rotulo: string;
}

/** Campo do formulário de cadastro/edição, espelhando um campo do model no backend. */
export interface CampoEntidade {
  /** Nome do campo na API (ex.: `matricula`, `curso`). */
  campo: string;
  rotulo: string;
  /** `texto` vira um input; `selecao` vira um select com opções vindas das referências. */
  tipo: 'texto' | 'selecao';
  /** Limite de caracteres (`max_length` do model). */
  maximo?: number;
  dica?: string;
  opcoes?: (refs: Referencias) => OpcaoId[];
}

/** Registros que o backend apaga em cascata (`on_delete=CASCADE`) junto com a entidade. */
export interface Impacto {
  departamentos?: number;
  professores?: number;
  alunos?: number;
  tccs: number;
}

export interface EntidadeConfig<T extends { id: number }> {
  titulo: string;
  /** Nome no singular e minúsculo, usado nas mensagens (ex.: "aluno"). */
  singular: string;
  /** Flexiona as mensagens no feminino ("Nova unidade acadêmica", "excluída"). */
  feminino?: boolean;
  /** Caminho do recurso na API (ex.: `unidades-academicas`). */
  recurso: string;
  subtitulo: string;
  placeholderBusca: string;
  mensagemVazia: string;
  /** Quando `true`, a busca é feita pelo backend (`?search=`); senão, no cliente. */
  buscaNoServidor: boolean;
  carregar: (servico: EntidadesService, busca: string) => Observable<T[]>;
  colunas: Coluna<T>[];
  campos: CampoEntidade[];
  /** O que mais será excluído junto com o item, para avisar o usuário antes. */
  impactoExclusao: (item: T, ctx: Contexto) => Impacto;
}

export type ChaveEntidade =
  | 'alunos'
  | 'professores'
  | 'cursos'
  | 'departamentos'
  | 'unidades-academicas';

const contar = <T>(lista: readonly T[], predicado: (item: T) => boolean): number =>
  lista.filter(predicado).length;

/** Opções de seleção ordenadas pelo nome. */
const opcoes = <T extends { id: number; nome: string }>(
  lista: readonly T[],
  rotulo: (item: T) => string = (i) => i.nome,
): OpcaoId[] =>
  lista
    .map((i) => ({ valor: i.id, rotulo: rotulo(i) }))
    .sort((a, b) => a.rotulo.localeCompare(b.rotulo, 'pt-BR'));

/*
 * Regras de exclusão do backend (core/models.py):
 * - TCC → aluno, orientador, presidente, 1º e 2º membro: CASCADE (o TCC é apagado);
 *   coorientador: SET_NULL (o TCC fica, só perde o coorientador).
 * - Aluno → curso, Professor → departamento, Departamento → unidade: CASCADE.
 */
const ids = <T extends { id: number }>(lista: readonly T[]): Set<number> =>
  new Set(lista.map((i) => i.id));

export function tccsDosAlunos(tccs: readonly Tcc[], alunos: Set<number>): number {
  return contar(tccs, (t) => alunos.has(t.aluno));
}

export function tccsDosProfessores(tccs: readonly Tcc[], professores: Set<number>): number {
  return contar(
    tccs,
    (t) =>
      professores.has(t.orientador) ||
      professores.has(t.presidente) ||
      professores.has(t.primeiro_membro) ||
      professores.has(t.segundo_membro),
  );
}

const plural = (n: number, singular: string, pluralTexto: string): string =>
  `${n} ${n === 1 ? singular : pluralTexto}`;

/** Descreve o impacto em texto ("2 professores e 5 TCCs"); vazio se nada mais for apagado. */
export function descreverImpacto(impacto: Impacto): string {
  const partes = [
    impacto.departamentos ? plural(impacto.departamentos, 'departamento', 'departamentos') : '',
    impacto.professores ? plural(impacto.professores, 'professor', 'professores') : '',
    impacto.alunos ? plural(impacto.alunos, 'aluno', 'alunos') : '',
    impacto.tccs ? plural(impacto.tccs, 'TCC', 'TCCs') : '',
  ].filter(Boolean);
  return partes.length > 1
    ? `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}`
    : (partes[0] ?? '');
}

const alunos: EntidadeConfig<Aluno> = {
  titulo: 'Alunos',
  singular: 'aluno',
  recurso: 'alunos',
  subtitulo: 'Estudantes cadastrados e a quantidade de TCCs de cada um.',
  placeholderBusca: 'Buscar por nome ou matrícula',
  mensagemVazia: 'Nenhum aluno encontrado.',
  buscaNoServidor: true,
  carregar: (s, busca) => s.alunos(busca),
  colunas: [
    {
      titulo: 'Nome',
      valor: (a) => a.nome,
      destaque: true,
      avatar: true,
      perfil: (a) => ['/alunos', a.id],
    },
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
  campos: [
    { campo: 'nome', rotulo: 'Nome', tipo: 'texto', maximo: 255 },
    { campo: 'matricula', rotulo: 'Matrícula', tipo: 'texto', maximo: 50, dica: 'Deve ser única.' },
    { campo: 'curso', rotulo: 'Curso', tipo: 'selecao', opcoes: (r) => opcoes(r.cursos) },
  ],
  impactoExclusao: (a, c) => ({ tccs: tccsDosAlunos(c.tccs, new Set([a.id])) }),
};

const professores: EntidadeConfig<Professor> = {
  titulo: 'Professores',
  singular: 'professor',
  recurso: 'professores',
  subtitulo: 'Docentes e a quantidade de trabalhos que orientam.',
  placeholderBusca: 'Buscar por nome',
  mensagemVazia: 'Nenhum professor encontrado.',
  buscaNoServidor: true,
  carregar: (s, busca) => s.professores(busca),
  colunas: [
    {
      titulo: 'Nome',
      valor: (p) => p.nome,
      destaque: true,
      avatar: true,
      perfil: (p) => ['/professores', p.id],
    },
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
  campos: [
    { campo: 'nome', rotulo: 'Nome', tipo: 'texto', maximo: 255 },
    {
      campo: 'departamento',
      rotulo: 'Departamento',
      tipo: 'selecao',
      opcoes: (r) => opcoes(r.departamentos, (d) => `${d.nome} (${d.sigla})`),
    },
  ],
  impactoExclusao: (p, c) => ({ tccs: tccsDosProfessores(c.tccs, new Set([p.id])) }),
};

const cursos: EntidadeConfig<Curso> = {
  titulo: 'Cursos',
  singular: 'curso',
  recurso: 'cursos',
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
  campos: [
    { campo: 'nome', rotulo: 'Nome', tipo: 'texto', maximo: 255 },
    { campo: 'sigla', rotulo: 'Sigla', tipo: 'texto', maximo: 10, dica: 'Deve ser única.' },
    { campo: 'codigo', rotulo: 'Código', tipo: 'texto', maximo: 50, dica: 'Deve ser único.' },
  ],
  impactoExclusao: (curso, c) => {
    const alunosDoCurso = c.refs.alunos.filter((a) => a.curso === curso.id);
    return { alunos: alunosDoCurso.length, tccs: tccsDosAlunos(c.tccs, ids(alunosDoCurso)) };
  },
};

const departamentos: EntidadeConfig<Departamento> = {
  titulo: 'Departamentos',
  singular: 'departamento',
  recurso: 'departamentos',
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
  campos: [
    { campo: 'nome', rotulo: 'Nome', tipo: 'texto', maximo: 255 },
    { campo: 'sigla', rotulo: 'Sigla', tipo: 'texto', maximo: 10, dica: 'Deve ser única.' },
    {
      campo: 'unidade_academica',
      rotulo: 'Unidade acadêmica',
      tipo: 'selecao',
      opcoes: (r) => opcoes(r.unidades, (u) => `${u.nome} (${u.sigla})`),
    },
  ],
  impactoExclusao: (d, c) => {
    const profs = c.refs.professores.filter((p) => p.departamento === d.id);
    return { professores: profs.length, tccs: tccsDosProfessores(c.tccs, ids(profs)) };
  },
};

const unidades: EntidadeConfig<UnidadeAcademica> = {
  titulo: 'Unidades Acadêmicas',
  singular: 'unidade acadêmica',
  feminino: true,
  recurso: 'unidades-academicas',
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
  campos: [
    { campo: 'nome', rotulo: 'Nome', tipo: 'texto', maximo: 255 },
    { campo: 'sigla', rotulo: 'Sigla', tipo: 'texto', maximo: 10, dica: 'Deve ser única.' },
  ],
  impactoExclusao: (u, c) => {
    const deptos = ids(c.refs.departamentos.filter((d) => d.unidade_academica === u.id));
    const profs = c.refs.professores.filter((p) => deptos.has(p.departamento));
    return {
      departamentos: deptos.size,
      professores: profs.length,
      tccs: tccsDosProfessores(c.tccs, ids(profs)),
    };
  },
};

/** Registro das listagens, indexado pela chave informada em `data` da rota. */
export const ENTIDADES: Record<ChaveEntidade, EntidadeConfig<{ id: number }>> = {
  alunos: alunos as unknown as EntidadeConfig<{ id: number }>,
  professores: professores as unknown as EntidadeConfig<{ id: number }>,
  cursos: cursos as unknown as EntidadeConfig<{ id: number }>,
  departamentos: departamentos as unknown as EntidadeConfig<{ id: number }>,
  'unidades-academicas': unidades as unknown as EntidadeConfig<{ id: number }>,
};
