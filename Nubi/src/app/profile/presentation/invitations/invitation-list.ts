import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TitleCasePipe } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { ToastStore } from '../../../shared/application/toast.store';
import { formatDate } from '../../../shared/domain/dates';
import { apiErrorMessage } from '../../../shared/infrastructure/api-error';
import { t } from '../../../shared/infrastructure/i18n-bridge';
import { InvitationResponse, InvitationStatus } from '../../domain/model/child-profile';
import { ProfileApi } from '../../infrastructure/profile-api';

@Component({
  selector: 'app-invitation-list',
  imports: [RouterLink, TranslatePipe, TitleCasePipe],
  template: `
    <div class="page">
      <header class="page-head">
        <div>
          <p class="eyebrow">{{ 'invitations.title' | translate }}</p>
          <h1>{{ 'invitations.afiliadosDelNino' | translate }}</h1>
        </div>
        <a class="btn btn-primary" routerLink="../">{{ 'invitations.volver' | translate }}</a>
      </header>

      @if (loading()) {
        <div class="empty">
          <span class="icon spin">hourglass_empty</span>
          <p>{{ 'invitations.cargando' | translate }}</p>
        </div>
      } @else if (invitations().length === 0) {
        <div class="empty">
          <span class="icon">person_off</span>
          <p>{{ 'invitations.sinInvitaciones' | translate }}</p>
        </div>
      } @else {
        <table class="invitations-table">
          <thead>
            <tr>
              <th>{{ 'invitations.email' | translate }}</th>
              <th>{{ 'invitations.rol' | translate }}</th>
              <th>{{ 'invitations.estado' | translate }}</th>
              <th>{{ 'invitations.invitado' | translate }}</th>
              <th>{{ 'invitations.vence' | translate }}</th>
              <th>{{ 'invitations.acciones' | translate }}</th>
            </tr>
          </thead>
          <tbody>
            @for (inv of invitations(); track inv.caregiverId) {
              <tr>
                <td><strong>{{ inv.childName }}</strong><br><span class="muted">{{ inv.profileId }}</span></td>
                <td>{{ inv.role | titlecase }}</td>
                <td><span class="badge" [class]="badgeClass(inv.status)">{{ inv.status | titlecase }}</span></td>
                <td>{{ formatDate(inv.invitedAt) }}</td>
                <td>{{ inv.expiresAt ? formatDate(inv.expiresAt) : '-' }}</td>
                <td class="actions">
                  @if (inv.status === 'PENDING') {
                    <button class="btn btn-ghost btn-sm" (click)="resend(inv.caregiverId)" title="{{ 'invitations.reenviar' | translate }}">
                      <span class="icon">refresh</span>
                    </button>
                    <button class="btn btn-ghost btn-sm btn-danger" (click)="revoke(inv.caregiverId)" title="{{ 'invitations.revocar' | translate }}">
                      <span class="icon">block</span>
                    </button>
                  } @else {
                    <span class="muted">-</span>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styles: `
    .page { max-width: 700px; margin: 0 auto; padding: 24px; }
    .page-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    .page-head div { display: flex; flex-direction: column; gap: 4px; }
    .eyebrow { font-size: 0.85rem; color: var(--slate-500); text-transform: uppercase; letter-spacing: 0.05em; }
    h1 { font-size: 1.5rem; margin: 0; }
    .empty { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 60px 24px; text-align: center; color: var(--slate-500); }
    .empty .icon { font-size: 48px; margin-bottom: 12px; opacity: 0.4; }
    .empty .icon.spin { animation: spin 1s linear infinite; opacity: 0.7; }
    .invitations-table { width: 100%; border-collapse: collapse; background: var(--card-bg); border: 1px solid var(--border); border-radius: 8px; overflow: hidden; }
    .invitations-table th { background: var(--slate-50); text-align: left; padding: 12px 16px; font-size: 0.85rem; font-weight: 600; color: var(--slate-600); border-bottom: 1px solid var(--border); }
    .invitations-table td { padding: 12px 16px; border-bottom: 1px solid var(--border); font-size: 0.9rem; }
    .invitations-table tr:last-child td { border-bottom: none; }
    .invitations-table tr:hover { background: var(--slate-25); }
    .actions { display: flex; gap: 6px; }
    .badge { display: inline-block; padding: 4px 8px; border-radius: 12px; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
    .badge.PENDING { background: var(--amber-100); color: var(--amber-800); }
    .badge.ACTIVE { background: var(--mint-100); color: var(--mint-800); }
    .badge.REVOKED { background: var(--slate-100); color: var(--slate-600); }
    .badge.EXPIRED { background: var(--coral-100); color: var(--coral-800); }
    .btn-sm { padding: 4px 8px; font-size: 0.8rem; }
    .btn-danger { color: var(--coral-600); }
    .btn-danger:hover { background: var(--coral-50); }
    .muted { color: var(--slate-500); font-size: 0.85rem; }
    @keyframes spin { to { transform: rotate(360deg); } }
  `,
})
export class InvitationList {
  private readonly api = inject(ProfileApi);
  private readonly toast = inject(ToastStore);

  readonly profileId = input.required<number>();

  protected readonly loading = signal(false);
  protected readonly invitations = signal<InvitationResponse[]>([]);
  protected readonly formatDate = formatDate;

  ngOnInit(): void {
    this.load('PENDING');
    this.load('ACTIVE');
    this.load('REVOKED');
    this.load('EXPIRED');
  }

  private load(status: InvitationStatus): void {
    this.loading.set(true);
    this.api.listInvitationsByStatus(this.profileId(), status).subscribe({
      next: (list) => {
        const current = this.invitations();
        this.invitations.set([...current, ...list]);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.toast.error(apiErrorMessage(error));
      },
    });
  }

  protected badgeClass(status: InvitationStatus): string {
    return status;
  }

  protected resend(caregiverId: number): void {
    this.api.resendInvitation(this.profileId(), caregiverId).subscribe({
      next: () => {
        this.toast.ok(t('invitations.reenviado'));
        this.invitations.set([]);
        this.load('PENDING');
        this.load('ACTIVE');
        this.load('REVOKED');
        this.load('EXPIRED');
      },
      error: (error) => this.toast.error(apiErrorMessage(error)),
    });
  }

  protected revoke(caregiverId: number): void {
    if (!confirm(t('invitations.confirmarRevocacion'))) return;
    this.api.revokeCaregiver(this.profileId(), caregiverId).subscribe({
      next: () => {
        this.toast.ok(t('invitations.revocado'));
        this.invitations.set([]);
        this.load('PENDING');
        this.load('ACTIVE');
        this.load('REVOKED');
        this.load('EXPIRED');
      },
      error: (error) => this.toast.error(apiErrorMessage(error)),
    });
  }
}
