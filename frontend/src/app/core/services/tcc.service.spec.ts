import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { TccPayload } from '../models/tcc.model';
import { CONCORRENCIA_LOTE, ResultadoLote, TccService, montarFormData } from './tcc.service';

const PAYLOAD: TccPayload = {
  titulo: 'Um título',
  resumo: 'Um resumo',
  palavras_chave: 'a, b',
  tipo: 'ARTIGO',
  idioma: 'PT',
  aluno: 1,
  orientador: 2,
  coorientador: null,
  presidente: 2,
  primeiro_membro: 3,
  segundo_membro: 4,
  semestre_letivo_defesa: null,
  status: '0',
};

describe('montarFormData', () => {
  it('serializa os campos e envia nulos como texto vazio', () => {
    const form = montarFormData(PAYLOAD);
    expect(form.get('titulo')).toBe('Um título');
    expect(form.get('aluno')).toBe('1');
    expect(form.get('coorientador')).toBe('');
    expect(form.get('semestre_letivo_defesa')).toBe('');
    expect(form.has('arquivo')).toBe(false);
  });

  it('anexa o PDF no campo "arquivo"', () => {
    const pdf = new File(['%PDF'], 'tcc.pdf', { type: 'application/pdf' });
    const form = montarFormData(PAYLOAD, pdf);
    expect((form.get('arquivo') as File).name).toBe('tcc.pdf');
  });
});

describe('TccService', () => {
  let service: TccService;
  let http: HttpTestingController;
  const base = `${environment.apiUrl}/tccs`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TccService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista sem parâmetro de busca quando o termo está vazio', () => {
    service.listar('   ').subscribe();
    const req = http.expectOne(`${base}/`);
    expect(req.request.params.has('search')).toBe(false);
    req.flush([]);
  });

  it('envia o termo de busca em ?search=', () => {
    service.listar('machine').subscribe();
    const req = http.expectOne((r) => r.url === `${base}/`);
    expect(req.request.params.get('search')).toBe('machine');
    req.flush([]);
  });

  it('aceita resposta paginada ({ results })', () => {
    let recebido: unknown[] = [];
    service.listar().subscribe((l) => (recebido = l));
    http.expectOne(`${base}/`).flush({ count: 1, results: [{ id: 1 }] });
    expect(recebido).toEqual([{ id: 1 }]);
  });

  it('cria o TCC com multipart/form-data', () => {
    service.criar(PAYLOAD).subscribe();
    const req = http.expectOne(`${base}/`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBeInstanceOf(FormData);
    req.flush({});
  });

  it('altera o status com PATCH parcial', () => {
    service.alterarStatus(7, '2').subscribe();
    const req = http.expectOne(`${base}/7/`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ status: '2' });
    req.flush({});
  });

  it('consulta o endpoint de estatísticas', () => {
    service.estatisticas().subscribe();
    const req = http.expectOne(`${base}/estatisticas/`);
    expect(req.request.method).toBe('GET');
    req.flush({});
  });
});

describe('TccService · arquivo', () => {
  let service: TccService;
  let http: HttpTestingController;
  const base = `${environment.apiUrl}/tccs`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TccService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envia só o PDF com PATCH multipart', () => {
    const pdf = new File(['%PDF'], 'novo.pdf', { type: 'application/pdf' });
    service.enviarArquivo(3, pdf).subscribe();
    const req = http.expectOne(`${base}/3/`);
    expect(req.request.method).toBe('PATCH');
    const corpo = req.request.body as FormData;
    expect((corpo.get('arquivo') as File).name).toBe('novo.pdf');
    expect([...corpo.keys()]).toEqual(['arquivo']);
    req.flush({});
  });

  it('remove o PDF enviando "arquivo" vazio', () => {
    service.removerArquivo(3).subscribe();
    const req = http.expectOne(`${base}/3/`);
    expect(req.request.method).toBe('PATCH');
    expect((req.request.body as FormData).get('arquivo')).toBe('');
    req.flush({});
  });

  it('baixa o PDF como Blob', () => {
    const url = 'http://127.0.0.1:8000/media/tccs/a.pdf';
    service.baixarArquivo(url).subscribe();
    const req = http.expectOne(url);
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['%PDF']));
  });
});

describe('TccService · status em lote', () => {
  let service: TccService;
  let http: HttpTestingController;
  const base = `${environment.apiUrl}/tccs`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TccService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envia um PATCH por TCC e separa sucessos de falhas', () => {
    let resultado: ResultadoLote | undefined;
    service.alterarStatusEmLote([1, 2, 3], '2').subscribe((r) => (resultado = r));

    http.expectOne(`${base}/1/`).flush({ id: 1, status: '2' });
    http
      .expectOne(`${base}/2/`)
      .flush({ status: ['"9" não é um escolha válido.'] }, { status: 400, statusText: 'Bad Request' });
    const req3 = http.expectOne(`${base}/3/`);
    expect(req3.request.body).toEqual({ status: '2' });
    req3.flush({ id: 3, status: '2' });

    expect(resultado?.atualizados.map((t) => t.id)).toEqual([1, 3]);
    expect(resultado?.falhas).toEqual([{ id: 2, erro: 'Status: "9" não é um escolha válido.' }]);
  });

  it(`mantém no máximo ${CONCORRENCIA_LOTE} requisições em andamento`, () => {
    let resultado: ResultadoLote | undefined;
    service.alterarStatusEmLote([1, 2, 3, 4, 5, 6], '1').subscribe((r) => (resultado = r));

    const primeiras = http.match(() => true);
    expect(primeiras.length).toBe(CONCORRENCIA_LOTE);

    // Ao terminar uma, só então a próxima da fila é enviada.
    primeiras[0].flush({ id: 1 });
    const quinta = http.match(() => true);
    expect(quinta.map((r) => r.request.url)).toEqual([`${base}/5/`]);

    [...primeiras.slice(1), ...quinta].forEach((r) => r.flush({ id: 0 }));
    http.expectOne(`${base}/6/`).flush({ id: 6 });

    expect(resultado?.atualizados.length).toBe(6);
    expect(resultado?.falhas).toEqual([]);
  });
});
