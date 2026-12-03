import { HttpInterceptorFn } from '@angular/common/http';
import { API_BASE, SESSION_KEY } from './api-base';

/**
 * Agrega `Authorization: Bearer <token>` a cada llamada al backend.
 *
 * <p>El backend exige el token en toda la API salvo registro e inicio de sesión
 * (ver `AccessTokenFilter`). El token vive en la sesión guardada en el navegador,
 * así que se lee aquí directamente del almacenamiento local para no depender del
 * store (y evitar dependencias circulares).
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(API_BASE) || request.headers.has('Authorization')) {
    return next(request);
  }
  const token = readToken();
  if (token === null) {
    return next(request);
  }
  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};

function readToken(): string | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const token = (JSON.parse(raw) as { token?: string }).token;
    return token && token.length > 0 ? token : null;
  } catch {
    return null;
  }
}
