import {
  Component,
  ElementRef,
  OnInit,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/http/api-error';
import { EntidadesService } from '../../core/services/entidades.service';
import { Referencias } from '../../core/services/referencias.service';
import { ToastService } from '../../core/services/toast.service';
import { CampoEntidade, EntidadeConfig } from './entidades.config';

type Item = { id: number } & Record<string, unknown>;

/** Letra final das palavras flexionadas em gênero ("cadastrado"/"cadastrada"). */
export function genero(config: Pick<EntidadeConfig<{ id: number }>, 'feminino'>): 'o' | 'a' {
  return config.feminino ? 'a' : 'o';
}

/**
 * Monta o corpo enviado à API a partir dos valores do formulário: textos sem
 * espaços nas pontas e seleções como número (o `id` da entidade referenciada).
 */
export function montarPayload(
  campos: readonly CampoEntidade[],
  valores: Record<string, unknown>,
): Record<string, string | number | null> {
  const payload: Record<string, string | number | null> = {};
  for (const c of campos) {
    const valor = valores[c.campo];
    payload[c.campo] =
      c.tipo === 'texto' ? String(valor ?? '').trim() : valor === null ? null : Number(valor);
  }
  return payload;
}

/**
 * Diálogo modal (elemento nativo `<dialog>`) para cadastrar ou editar uma
 * entidade acadêmica. Os campos vêm de `campos` em `entidades.config.ts`.
 */
@Component({
  selector: 'app-entidade-formulario',
  imports: [ReactiveFormsModule],
  template: `
    <dialog
      #dialogo
      aria-labelledby="entidade-form-titulo"
      (cancel)="$event.preventDefault(); fechar()"
    >
      <form [formGroup]="form" (ngSubmit)="salvar()" novalidate>
        <h2 id="entidade-form-titulo">{{ titulo() }}</h2>

        @for (c of config().campos; track c.campo) {
          <div class="field">
            <label [for]="'ent-' + c.campo">{{ c.rotulo }} *</label>
            @if (c.tipo === 'texto') {
              <input
                class="input"
                type="text"
                [id]="'ent-' + c.campo"
                [formControlName]="c.campo"
                [attr.maxlength]="c.maximo ?? null"
                [class.invalid]="invalido(c.campo)"
                [attr.aria-invalid]="invalido(c.campo)"
              />
            } @else {
              <select
                class="select"
                [id]="'ent-' + c.campo"
                [formControlName]="c.campo"
                [class.invalid]="invalido(c.campo)"
                [attr.aria-invalid]="invalido(c.campo)"
              >
                <option [ngValue]="null" disabled>Selecione…</option>
                @for (o of c.opcoes?.(refs()) ?? []; track o.valor) {
                  <option [ngValue]="o.valor">{{ o.rotulo }}</option>
                }
              </select>
            }
            @if (c.dica) {
              <span class="hint">{{ c.dica }}</span>
            }
            @if (invalido(c.campo)) {
              <span class="error">
                {{ c.tipo === 'texto' ? 'Informe o campo' : 'Selecione uma opção'
                }}{{ c.maximo ? ' (até ' + c.maximo + ' caracteres)' : '' }}.
              </span>
            }
          </div>
        }

        @if (erro()) {
          <p class="alert alert--error" role="alert">{{ erro() }}</p>
        }

        <div class="acoes">
          <button type="button" class="btn" (click)="fechar()">Cancelar</button>
          <button type="submit" class="btn btn--primary" [disabled]="salvando()">
            {{ salvando() ? 'Salvando…' : 'Salvar' }}
          </button>
        </div>
      </form>
    </dialog>
  `,
  styles: `
    dialog {
      width: min(520px, calc(100vw - 32px));
      padding: 24px;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      background: var(--surface);
      color: var(--text);
    }
    h2 {
      padding-bottom: 16px;
      border-bottom: 1px solid var(--text);
      font-size: 22px;
    }
    dialog::backdrop {
      background: rgb(17 18 20 / 45%);
    }
    form {
      display: grid;
      gap: 16px;
    }
    .acoes {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 4px;
    }
  `,
})
export class EntidadeFormulario implements OnInit {
  private readonly entidades = inject(EntidadesService);
  private readonly toast = inject(ToastService);
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  readonly config = input.required<EntidadeConfig<{ id: number }>>();
  readonly refs = input.required<Referencias>();
  /** Item em edição; `null` para um novo cadastro. */
  readonly item = input<Item | null>(null);

  /** Emitido após salvar com sucesso no backend. */
  readonly salvo = output<void>();
  /** Emitido quando o diálogo é fechado sem salvar. */
  readonly fechado = output<void>();

  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected form = new FormGroup<Record<string, FormControl>>({});

  protected readonly titulo = computed(() => {
    const c = this.config();
    return this.item() ? `Editar ${c.singular}` : `Nov${genero(c)} ${c.singular}`;
  });

  constructor() {
    afterNextRender(() => this.dialogo().nativeElement.showModal());
  }

  ngOnInit(): void {
    // Um controle por campo, já preenchido quando é edição.
    const item = this.item();
    const controles: Record<string, FormControl> = {};
    for (const c of this.config().campos) {
      const validadores = [Validators.required];
      if (c.tipo === 'texto') {
        validadores.push(Validators.pattern(/\S/));
        if (c.maximo) {
          validadores.push(Validators.maxLength(c.maximo));
        }
      }
      const inicial = item?.[c.campo] ?? (c.tipo === 'texto' ? '' : null);
      controles[c.campo] = new FormControl(inicial, validadores);
    }
    this.form = new FormGroup(controles);
  }

  protected invalido(campo: string): boolean {
    const c = this.form.get(campo);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  protected fechar(): void {
    this.dialogo().nativeElement.close();
    this.fechado.emit();
  }

  protected salvar(): void {
    this.erro.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const config = this.config();
    const id = this.item()?.id;
    const dados = montarPayload(config.campos, this.form.getRawValue());

    this.salvando.set(true);
    this.entidades
      .salvar(config.recurso, dados, id)
      .pipe(finalize(() => this.salvando.set(false)))
      .subscribe({
        next: () => {
          const o = genero(config);
          const nome = String(dados['nome'] ?? '');
          this.toast.sucesso(
            id ? `Alterações em “${nome}” salvas.` : `“${nome}” cadastrad${o} com sucesso.`,
          );
          this.dialogo().nativeElement.close();
          this.salvo.emit();
        },
        // Ex.: sigla/matrícula/código repetidos voltam do DRF como {campo: ["..."]}.
        error: (e) => this.erro.set(mensagemDeErro(e)),
      });
  }
}
