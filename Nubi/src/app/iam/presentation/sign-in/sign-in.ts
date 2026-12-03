import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ChildStore } from '../../../profile/application/child.store';
import { apiErrorMessage } from '../../../shared/infrastructure/api-error';
import { SessionStore } from '../../application/session.store';
import { TranslatePipe } from '@ngx-translate/core';
import { t } from '../../../shared/infrastructure/i18n-bridge';
import { LanguageSwitch } from '../../../shared/presentation/language-switch/language-switch';

@Component({
  selector: 'app-sign-in',
  imports: [FormsModule, RouterLink, TranslatePipe, LanguageSwitch],
  templateUrl: './sign-in.html',
  styleUrl: '../auth.css',
})
export class SignIn {
  private readonly session = inject(SessionStore);
  private readonly childStore = inject(ChildStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected email = '';
  protected password = '';
  /** A dónde volver tras entrar (invitación de afiliado, etc.). */
  protected returnUrl = '';
  protected readonly showPassword = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    const raw = this.route.snapshot.queryParamMap.get('returnUrl');
    // Solo rutas internas: evita redirigir a otro dominio.
    this.returnUrl = raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '';
  }

  useDemo(): void {
    this.email = 'demo@nubi.app';
    this.password = 'nubi123';
    this.submit();
  }

  submit(): void {
    if (!this.email || !this.password) {
      this.error.set(t('signIn.escribeTuCorreoY'));
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    this.session.signIn({ email: this.email, password: this.password }).subscribe({
      next: () => {
        this.childStore.clear();
        void this.router.navigateByUrl(this.returnUrl || '/inicio');
      },
      error: (error) => {
        this.error.set(apiErrorMessage(error));
        this.busy.set(false);
      },
    });
  }
}
