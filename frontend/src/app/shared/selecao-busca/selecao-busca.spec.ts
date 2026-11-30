import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OpcaoBusca, SelecaoBusca } from './selecao-busca';

const OPCOES: OpcaoBusca[] = [
  { valor: 1, rotulo: 'Ana Paula Ribeiro', detalhe: '20231000' },
  { valor: 2, rotulo: 'Marcos Vinícius Teixeira', detalhe: '20231001' },
  { valor: 3, rotulo: 'Mariana Alves', detalhe: '20231002' },
];

@Component({
  imports: [ReactiveFormsModule, SelecaoBusca],
  template: `<app-selecao-busca [formControl]="controle" [opcoes]="opcoes" [limpavel]="true" />`,
})
class Hospedeiro {
  controle = new FormControl<number | null>(null);
  opcoes = OPCOES;
}

describe('SelecaoBusca', () => {
  async function criar() {
    const fixture = TestBed.createComponent(Hospedeiro);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const entrada = el.querySelector('input') as HTMLInputElement;
    return { fixture, el, entrada, controle: fixture.componentInstance.controle };
  }

  const digitar = async (c: Awaited<ReturnType<typeof criar>>, texto: string) => {
    c.entrada.dispatchEvent(new Event('focus'));
    c.entrada.value = texto;
    c.entrada.dispatchEvent(new Event('input'));
    await c.fixture.whenStable();
  };

  const rotulos = (el: HTMLElement) => [...el.querySelectorAll('[role=option] span')].map((s) => s.textContent);

  it('filtra as opções ignorando acentos e caixa', async () => {
    const c = await criar();
    await digitar(c, 'VINICIUS');
    expect(rotulos(c.el)).toEqual(['Marcos Vinícius Teixeira']);
  });

  it('também pesquisa pelo texto de detalhe (ex.: matrícula)', async () => {
    const c = await criar();
    await digitar(c, '1002');
    expect(rotulos(c.el)).toEqual(['Mariana Alves']);
  });

  it('seleciona com setas + Enter e atualiza o controle do formulário', async () => {
    const c = await criar();
    await digitar(c, 'mari');
    c.entrada.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    c.entrada.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await c.fixture.whenStable();
    expect(c.controle.value).toBe(3);
  });

  it('mostra o rótulo do valor definido pelo formulário', async () => {
    const c = await criar();
    c.controle.setValue(1);
    await c.fixture.whenStable();
    expect(c.entrada.value).toBe('Ana Paula Ribeiro');
  });

  it('informa quando nada é encontrado', async () => {
    const c = await criar();
    await digitar(c, 'zzzz');
    expect(c.el.textContent).toContain('Nenhum resultado');
  });
});
