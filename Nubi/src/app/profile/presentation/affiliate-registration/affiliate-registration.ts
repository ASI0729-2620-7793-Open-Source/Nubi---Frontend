import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { SessionStore } from '../../../iam/application/session.store';
import { ToastStore } from '../../../shared/application/toast.store';
import { apiErrorCode, apiErrorMessage } from '../../../shared/infrastructure/api-error';
import { t } from '../../../shared/infrastructure/i18n-bridge';
import { ProfileApi } from '../../infrastructure/profile-api';

/**
 * Registro de afiliado (cuidador) aceptando una invitación por token.
 *
 * <p>El token viaja en el correo de Brevo y se recibe como parámetro de consulta
 * (?token=xxx) en la URL. Aceptar exige una sesión cuyo correo coincida con el
 * invitado: si todavía no hay sesión, se ofrecen crear cuenta / ingresar con
 * returnUrl para volver aquí y aceptar automáticamente.
 */
@Component({
  selector: 'app-affiliate-registration',
  imports: [TranslatePipe, RouterLink],
  template: `
    <div class="page">
      <section class="card">
        @if (state() === 'working') {
          <div class="loading">
            <span class="icon spin">hourglass_empty</span>
            <h1>{{ 'affiliateRegistration.procesando' | translate }}</h1>
            <p class="muted">{{ 'affiliateRegistration.aceptandoInvitacion' | translate }}</p>
          </div>
        }

        @if (state() === 'auth') {
          <div class="need-auth">
            <span class="icon">account_circle</span>
            <h1>{{ 'affiliateRegistration.sinSesion' | translate }}</h1>
            <p class="muted">{{ 'affiliateRegistration.sinSesionHint' | translate }}</p>
            <div class="actions">
              <a class="btn btn-primary" [routerLink]="['/registro']" [queryParams]="{ returnUrl: returnUrl }">
                {{ 'affiliateRegistration.crearCuenta' | translate }}
              </a>
              <a class="btn btn-ghost" [routerLink]="['/ingresar']" [queryParams]="{ returnUrl: returnUrl }">
                {{ 'affiliateRegistration.ingresar' | translate }}
              </a>
            </div>
          </div>
        }

        @if (state() === 'ok') {
          <div class="success">
            <span class="icon">check_circle</span>
            <h1>{{ 'affiliateRegistration.listo' | translate }}</h1>
            <p class="muted">{{ 'affiliateRegistration.cuentaVinculada' | translate }}</p>
            <div class="actions">
              <a class="btn btn-primary" routerLink="/inicio">{{ 'affiliateRegistration.verPerfil' | translate }}</a>
            </div>
          </div>
        }

        @if (state() === 'error') {
          <div class="error">
            <span class="icon warn">error</span>
            <h1>{{ 'affiliateRegistration.error' | translate }}</h1>
            <p class="muted">{{ message() }}</p>
            <div class="actions">
              <button class="btn btn-primary" type="button" (click)="retry()">
                {{ 'affiliateRegistration.reintentar' | translate }}
              </button>
              <button class="btn btn-ghost" type="button" (click)="switchAccount()">
                {{ 'affiliateRegistration.cambiarCuenta' | translate }}
              </button>
            </div>
          </div>
        }
      </section>
    </div>
  `,
  styles: `
    .page { display: flex; justify-content: center; padding-top: 48px; }
    .card { width: min(460px, 100%); text-align: center; padding: 32px 28px; background: var(--card-bg); border: 1px solid var(--border); border-radius: 8px; }
    .card h1 { font-size: 1.35rem; margin: 0 0 8px 0; }
    .card .muted { color: var(--slate-500); margin: 0 0 20px 0; font-size: 0.95rem; }
    .card .icon { font-size: 46px; margin-bottom: 12px; color: var(--mint-400); }
    .card .icon.warn { color: var(--coral-600); }
    .card .icon.spin { animation: spin 1s linear infinite; color: var(--teal-700); }
    .actions { display: flex; gap: 10px; justify-content: center; margin-top: 16px; flex-wrap: wrap; }
    .loading, .success, .error, .need-auth { display: flex; flex-direction: column; align-items: center; }
    @keyframes spin { to { transform: rotate(360deg); } }
  `,
})
export class AffiliateRegistration {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ProfileApi);
  private readonly session = inject(SessionStore);
  private readonly toast = inject(ToastStore);

  protected readonly state = signal<'working' | 'auth' | 'ok' | 'error'>('working');
  protected readonly message = signal('');
  /** URL de vuelta (con el token) tras crear cuenta o iniciar sesión. */
  protected returnUrl = '';

  constructor() {
    const token = this.route.snapshot.queryParamMap.get('token');
    if (!token) {
      this.state.set('error');
      this.message.set(t('affiliateRegistration.tokenFaltante'));
      return;
    }
    this.returnUrl = `/afiliado/registro?token=${encodeURIComponent(token)}`;
    if (!this.session.signedIn()) {
      this.state.set('auth');
      return;
    }
    this.accept(token);
  }

  private accept(token: string): void {
    this.api.acceptInvitationByToken(token).subscribe({
      next: () => {
        this.state.set('ok');
        this.toast.ok(t('affiliateRegistration.invitacionAceptada'));
      },
      error: (error) => {
        const code = apiErrorCode(error);
        // Sesión muerta (token inválido): pedir de nuevo el ingreso.
        if (code === 'auth.token.invalid') {
          this.session.signOut();
          this.state.set('auth');
          return;
        }
        this.message.set(apiErrorMessage(error));
        this.state.set('error');
      },
    });
  }

  protected retry(): void {
    const token = this.route.snapshot.queryParamMap.get('token');
    if (!token) {
      return;
    }
    if (!this.session.signedIn()) {
      this.state.set('auth');
      return;
    }
    this.state.set('working');
    this.message.set('');
    this.accept(token);
  }

  /** Cambia a la cuenta invitada (el correo de la invitación debe coincidir). */
  protected switchAccount(): void {
    this.session.signOut();
    void this.router.navigate(['/ingresar'], { queryParams: { returnUrl: this.returnUrl } });
  }
}
