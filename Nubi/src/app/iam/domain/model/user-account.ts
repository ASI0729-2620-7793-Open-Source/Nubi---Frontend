/** Cuenta del cuidador que inicia sesión (Bounded Context IAM del backend). */
export interface UserAccount {
  id: number;
  email: string;
  fullName: string;
  /**
   * Token de acceso que emite el backend (`AccessTokenFilter` lo exige en toda
   * la API). Se guarda con la sesión para no pedir la contraseña al recargar.
   */
  token?: string;
}

export interface SignInRequest {
  email: string;
  password: string;
}

export interface SignUpRequest extends SignInRequest {
  fullName: string;
}
