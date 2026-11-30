import { TestBed } from '@angular/core/testing';
import { GraficoRosca } from './grafico-rosca';

describe('GraficoRosca', () => {
  async function renderizar(dados: Record<string, number>) {
    const fixture = TestBed.createComponent(GraficoRosca);
    fixture.componentRef.setInput('dados', dados);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('exibe o total e uma legenda por categoria', async () => {
    const el = await renderizar({ Aprovado: 3, Reprovado: 1 });
    expect(el.querySelector('.total')?.textContent).toBe('4');
    const itens = el.querySelectorAll('.legenda li');
    expect(itens.length).toBe(2);
    expect(itens[0].textContent).toContain('Aprovado');
    expect(itens[0].textContent).toContain('75%');
  });

  it('ignora categorias com valor zero', async () => {
    const el = await renderizar({ A: 2, B: 0 });
    expect(el.querySelectorAll('.legenda li').length).toBe(1);
  });

  it('não desenha fatias quando não há dados', async () => {
    const el = await renderizar({});
    expect(el.querySelectorAll('.fatia').length).toBe(0);
  });
});
