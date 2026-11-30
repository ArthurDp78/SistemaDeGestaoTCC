import { TestBed } from '@angular/core/testing';
import { GraficoBarras } from './grafico-barras';

describe('GraficoBarras', () => {
  async function renderizar(entradas: Record<string, unknown>) {
    const fixture = TestBed.createComponent(GraficoBarras);
    for (const [nome, valor] of Object.entries(entradas)) {
      fixture.componentRef.setInput(nome, valor);
    }
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const rotulos = (el: HTMLElement) =>
    [...el.querySelectorAll('.rotulo')].map((n) => n.textContent?.trim());

  it('ordena do maior para o menor por padrão', async () => {
    const el = await renderizar({ dados: { A: 1, B: 5, C: 3 } });
    expect(rotulos(el)).toEqual(['B', 'C', 'A']);
  });

  it('limita a quantidade de barras e informa os omitidos', async () => {
    const el = await renderizar({ dados: { A: 1, B: 5, C: 3 }, limite: 2 });
    expect(rotulos(el)).toEqual(['B', 'C']);
    expect(el.querySelector('.nota')?.textContent).toContain('1 item');
  });

  it('permite ordenar por rótulo (ex.: semestres)', async () => {
    const el = await renderizar({ dados: { '2021/1': 1, '2020/2': 9 }, ordem: 'rotulo' });
    expect(rotulos(el)).toEqual(['2020/2', '2021/1']);
  });

  it('mostra mensagem quando não há dados', async () => {
    const el = await renderizar({ dados: {} });
    expect(el.textContent).toContain('Sem dados');
  });
});
