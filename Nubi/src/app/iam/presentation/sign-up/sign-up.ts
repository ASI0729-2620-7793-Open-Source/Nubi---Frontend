import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ChildStore } from '../../../profile/application/child.store';
import { PLAN_CATALOG } from '../../../profile/domain/model/child-profile';
import { ProfileApi } from '../../../profile/infrastructure/profile-api';
import { apiErrorMessage } from '../../../shared/infrastructure/api-error';
import { SessionStore } from '../../application/session.store';
import { TranslatePipe } from '@ngx-translate/core';
import { t } from '../../../shared/infrastructure/i18n-bridge';
import { LanguageSwitch } from '../../../shared/presentation/language-switch/language-switch';

/**
 * Alta en dos pasos: primero la cuenta y después el plan.
 *
 * <p>El plan elegido se aplica directamente en la suscripción (sin pagos):
 * la cuenta ya existe desde el paso 1, así que aquí solo se confirma el plan
 * y se navega a `/bienvenida`.
 *
 * <p>Con `?returnUrl=` (invitación de afiliado) se vuelve a esa URL en lugar
 * de `/bienvenida` al terminar el plan gratuito.
 */
@Component({
  selector: 'app-sign-up',
  imports: [FormsModule, RouterLink, TranslatePipe, LanguageSwitch],
  templateUrl: './sign-up.html',
  styleUrl: '../auth.css',
})
export class SignUp {
  private readonly session = inject(SessionStore);
  private readonly childStore = inject(ChildStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ProfileApi);

  protected fullName = '';
  protected email = '';
  protected password = '';
  /** A dónde volver al terminar (invitación de afiliado, etc.). */
  protected returnUrl = '';
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  /** Paso 1: datos de la cuenta. Paso 2: elección del plan. */
  protected readonly step = signal<1 | 2>(1);
  protected readonly plan = signal<(typeof PLAN_CATALOG)[number]['plan']>('FREEMIUM');

  /** El plan institucional se cotiza a medida: no se elige en línea. */
  protected readonly plans = PLAN_CATALOG.map((item) => ({
    ...item,
    buyable: item.plan !== 'INSTITUTIONAL',
  }));

  constructor() {
    const raw = this.route.snapshot.queryParamMap.get('returnUrl');
    // Solo rutas internas: evita redirigir a otro dominio.
    this.returnUrl = raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '';
  }

  submit(): void {
    if (!this.fullName.trim() || !this.email.trim()) {
      this.error.set(t('signUp.completaTuNombreY'));
      return;
    }
    if (this.password.length < 6) {
      this.error.set(t('signUp.laContrasenaDebeTener'));
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    this.session.signUp({ fullName: this.fullName, email: this.email, password: this.password }).subscribe({
      next: () => {
        this.childStore.clear();
        this.busy.set(false);
        this.step.set(2);
      },
      error: (error) => {
        this.error.set(apiErrorMessage(error));
        this.busy.set(false);
      },
    });
  }

  /** Termina el registro aplicando el plan elegido (gratis o premium). */
  finish(): void {
    if (this.plan() === 'INSTITUTIONAL') {
      this.error.set(t('signUp.ventasInstitucionales'));
      return;
    }
    if (this.plan() === 'FREEMIUM') {
      void this.router.navigateByUrl(this.returnUrl || '/bienvenida');
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    this.api.changePlan(this.plan()).subscribe({
      next: () => {
        this.busy.set(false);
        void this.router.navigateByUrl(this.returnUrl || '/bienvenida');
      },
      error: (error) => {
        this.busy.set(false);
        this.error.set(apiErrorMessage(error));
      },
    });
  }

  /** Se salta la elección de plan y empieza en gratuito. */
  startFree(): void {
    void this.router.navigateByUrl(this.returnUrl || '/bienvenida');
  }
}
