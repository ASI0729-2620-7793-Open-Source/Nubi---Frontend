import { Component, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * Ejercicio para volver al presente: nombrar cinco cosas que se ven, cuatro que se tocan, tres
 * que se escuchan, dos que se huelen y una que se saborea. Se avanza sin prisa, con un botón.
 */
@Component({
  selector: 'app-five-senses',
  imports: [TranslatePipe],
  template: `
    <div class="senses" role="status">
      @if (steps[index()]; as step) {
        <span class="big">{{ step.emoji }}</span>
        <p class="count">{{ step.count }}</p>
        <h2>{{ 'fiveSenses.' + step.key | translate }}</h2>
        <button class="btn btn-primary" type="button" (click)="next()">{{ 'fiveSenses.done' | translate }}</button>
      } @else {
        <span class="big">🌟</span>
        <h2>{{ 'fiveSenses.end' | translate }}</h2>
        <button class="btn btn-soft" type="button" (click)="index.set(0)">{{ 'fiveSenses.again' | translate }}</button>
      }
    </div>
  `,
  styles: `
    .senses {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
      max-width: 520px;
      text-align: center;
    }
    .big {
      font-size: 5rem;
      line-height: 1;
    }
    .count {
      font-size: 3rem;
      font-weight: 800;
      color: var(--teal-700);
    }
  `,
})
export class FiveSenses {
  protected readonly steps = [
    { key: 'see', count: 5, emoji: '👀' },
    { key: 'touch', count: 4, emoji: '✋' },
    { key: 'hear', count: 3, emoji: '👂' },
    { key: 'smell', count: 2, emoji: '👃' },
    { key: 'taste', count: 1, emoji: '👅' },
  ];
  protected readonly index = signal(0);

  next(): void {
    this.index.update((value) => value + 1);
  }
}
