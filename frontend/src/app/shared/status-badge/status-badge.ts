import { Component, computed, input } from '@angular/core';
import { STATUS_OPCOES, StatusTcc } from '../../core/models/tcc.model';

/** Selo colorido com o status do TCC (Em Elaboração, Enviado, Aprovado, Reprovado). */
@Component({
  selector: 'app-status-badge',
  template: `<span class="badge" [class]="'badge badge--' + status()">{{ rotulo() }}</span>`,
})
export class StatusBadge {
  readonly status = input.required<StatusTcc>();

  protected readonly rotulo = computed(
    () => STATUS_OPCOES.find((o) => o.valor === this.status())?.rotulo ?? this.status(),
  );
}
