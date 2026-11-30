import { TestBed } from '@angular/core/testing';
import { StatusTcc } from '../../core/models/tcc.model';
import { LinhaStatus } from './linha-status';

describe('LinhaStatus', () => {
  async function renderizar(status: StatusTcc) {
    const fixture = TestBed.createComponent(LinhaStatus);
    fixture.componentRef.setInput('status', status);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const classes = (el: HTMLElement) =>
    [...el.querySelectorAll('li')].map((li) => (li.className.match(/etapa--(feito|atual|pendente)/) ?? [])[1]);

  it('marca "Em elaboração" como etapa atual', async () => {
    expect(classes(await renderizar('0'))).toEqual(['atual', 'pendente', 'pendente']);
  });

  it('marca as etapas anteriores como concluídas', async () => {
    expect(classes(await renderizar('1'))).toEqual(['feito', 'atual', 'pendente']);
  });

  it('mostra o resultado final como Aprovado ou Reprovado', async () => {
    const aprovado = await renderizar('2');
    expect(aprovado.querySelector('.etapa--aprovado .rotulo')?.textContent).toBe('Aprovado');
    const reprovado = await renderizar('3');
    expect(reprovado.querySelector('.etapa--reprovado .rotulo')?.textContent).toBe('Reprovado');
  });
});
