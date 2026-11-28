import { Component, OnInit, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ToastStore } from '../../../../shared/application/toast.store';
import { apiErrorMessage } from '../../../../shared/infrastructure/api-error';
import { t } from '../../../../shared/infrastructure/i18n-bridge';
import { Drawing } from '../../../domain/model/calm';
import { CalmApi } from '../../../infrastructure/calm-api';

/** Dibujos que el niño guardó desde el lienzo tranquilo. */
@Component({
  selector: 'app-drawing-gallery',
  imports: [DatePipe, RouterLink, TranslatePipe],
  template: `
    <section class="card stack">
      <div class="card-head">
        <h2><span class="icon">palette</span> {{ 'gallery.title' | translate }}</h2>
        <a class="btn btn-soft btn-sm" routerLink="/calma">{{ 'gallery.draw' | translate }}</a>
      </div>
      <div class="gallery">
        @for (drawing of drawings(); track drawing.id) {
          <figure>
            <img [src]="drawing.imageData" [alt]="'gallery.alt' | translate" />
            <figcaption>
              <span class="muted small">{{ drawing.createdAt | date: 'dd/MM/yyyy HH:mm' }}</span>
              <a class="btn btn-ghost btn-icon" [href]="drawing.imageData" [download]="'nubi-' + drawing.id + '.jpg'" [title]="'gallery.download' | translate"><span class="icon">download</span></a>
              <button class="btn btn-ghost btn-icon" type="button" [title]="'gallery.remove' | translate" (click)="remove(drawing)"><span class="icon">delete</span></button>
            </figcaption>
          </figure>
        } @empty {
          <p class="muted small">{{ 'gallery.empty' | translate }}</p>
        }
      </div>
    </section>
  `,
  styles: `
    .gallery {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 14px;
    }
    figure {
      margin: 0;
    }
    img {
      width: 100%;
      aspect-ratio: 4 / 3;
      object-fit: contain;
      border-radius: 16px;
      background: #fffaf2;
      border: 1px solid var(--surface-2);
    }
    figcaption {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    figcaption span {
      flex: 1;
    }
  `,
})
export class DrawingGallery implements OnInit {
  readonly profileId = input.required<number>();
  private readonly api = inject(CalmApi);
  private readonly toast = inject(ToastStore);
  protected readonly drawings = signal<Drawing[]>([]);

  ngOnInit(): void {
    this.api.drawings(this.profileId()).subscribe({
      next: (list) => this.drawings.set(list),
      error: (error) => this.toast.error(apiErrorMessage(error)),
    });
  }

  remove(drawing: Drawing): void {
    if (!confirm(t('gallery.confirm'))) return;
    this.api.deleteDrawing(this.profileId(), drawing.id).subscribe({
      next: () => this.drawings.update((list) => list.filter((item) => item.id !== drawing.id)),
      error: (error) => this.toast.error(apiErrorMessage(error)),
    });
  }
}
