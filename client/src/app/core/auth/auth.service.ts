import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, finalize, tap } from 'rxjs';

import { AuthApiService } from '../../features/auth/data-access/auth-api.service';
import {
    LoginRequest,
    LoginResponse,
    LogoutResponse,
    PerfilResponse,
    UsuarioAutenticado,
    MfaConfiguracionResponse,
    MfaEstadoResponse,
    RecuperarPasswordResponse,
    RestablecerPasswordRequest,
    RestablecerPasswordResponse,
} from '../../features/auth/models/auth.model';

const TOKEN_KEY = 'impulsa_token';
const USER_KEY = 'impulsa_usuario';

@Injectable({
    providedIn: 'root',
})
export class AuthService {
    private readonly authApi = inject(AuthApiService);
    private readonly router = inject(Router);

    readonly usuario = signal<UsuarioAutenticado | null>(
        this.obtenerUsuarioAlmacenado()
    );
    readonly token = signal<string | null>(this.obtenerTokenAlmacenado());

    readonly estaAutenticado = computed(
        () => this.token() !== null && this.usuario() !== null
    );

    getToken(): string | null {
        return this.token();
    }

    login(credenciales: LoginRequest): Observable<LoginResponse> {
        return this.authApi.login(credenciales).pipe(
            tap((respuesta) => {
                const { token, requiereMfa, usuario } = respuesta.data;

                // CP-10: Solo se guarda la sesión si no requiere MFA o ya está verificado
                if (!requiereMfa && token) {
                    this.guardarSesion(token, usuario);
                }
            })
        );
    }

    verificarSegundoFactor(mfaToken: string, codigo: string): Observable<LoginResponse> {
        return this.authApi.verificarMfa({ mfaToken, codigo }).pipe(
            tap((respuesta) => {
                const { token, requiereMfa, usuario } = respuesta.data;

                if (!requiereMfa && token) {
                    this.guardarSesion(token, usuario);
                }
            })
        );
    }

    iniciarConfiguracionMfa(): Observable<MfaConfiguracionResponse> {
        return this.authApi.iniciarConfiguracionMfa();
    }

    activarMfa(codigo: string): Observable<MfaEstadoResponse> {
        return this.authApi.activarMfa({ codigo }).pipe(
            tap(() => {
                const actual = this.usuario();
                if (actual) {
                    const actualizado: UsuarioAutenticado = {
                        ...actual,
                        mfaHabilitado: true,
                        mfaConfiguradoEn: new Date().toISOString(),
                    };
                    this.usuario.set(actualizado);
                    this.guardarEnAlmacenamiento(USER_KEY, JSON.stringify(actualizado));
                }
            })
        );
    }

    desactivarMfa(password: string, codigo: string): Observable<MfaEstadoResponse> {
        return this.authApi.desactivarMfa({ password, codigo }).pipe(
            tap(() => {
                const actual = this.usuario();
                if (actual) {
                    const actualizado: UsuarioAutenticado = {
                        ...actual,
                        mfaHabilitado: false,
                        mfaConfiguradoEn: null,
                    };
                    this.usuario.set(actualizado);
                    this.guardarEnAlmacenamiento(USER_KEY, JSON.stringify(actualizado));
                }
            })
        );
    }

    obtenerPerfil(): Observable<PerfilResponse> {
        return this.authApi.obtenerPerfil().pipe(
            tap((respuesta) => {
                if (respuesta?.data) {
                    this.usuario.set(respuesta.data);
                    this.guardarEnAlmacenamiento(USER_KEY, JSON.stringify(respuesta.data));
                }
            })
        );
    }

    solicitarRecuperacionPassword(correo: string): Observable<RecuperarPasswordResponse> {
        return this.authApi.recuperarPassword({ correo });
    }

    restablecerPassword(datos: RestablecerPasswordRequest): Observable<RestablecerPasswordResponse> {
        return this.authApi.restablecerPassword(datos);
    }

    logout(): Observable<LogoutResponse> {
        return this.authApi.logout().pipe(
            finalize(() => {
                this.limpiarSesion();
                this.router.navigate(['/login']);
            })
        );
    }

    limpiarSesion(): void {
        this.removerDeAlmacenamiento(TOKEN_KEY);
        this.removerDeAlmacenamiento(USER_KEY);
        this.token.set(null);
        this.usuario.set(null);
    }

    private guardarSesion(token: string, usuario: UsuarioAutenticado): void {
        this.guardarEnAlmacenamiento(TOKEN_KEY, token);
        this.guardarEnAlmacenamiento(USER_KEY, JSON.stringify(usuario));
        this.token.set(token);
        this.usuario.set(usuario);
    }

    private obtenerTokenAlmacenado(): string | null {
        return this.leerDeAlmacenamiento(TOKEN_KEY);
    }

    private obtenerUsuarioAlmacenado(): UsuarioAutenticado | null {
        const raw = this.leerDeAlmacenamiento(USER_KEY);
        if (!raw) {
            return null;
        }

        try {
            return JSON.parse(raw) as UsuarioAutenticado;
        } catch {
            return null;
        }
    }

    private leerDeAlmacenamiento(key: string): string | null {
        if (typeof window === 'undefined' || !window.sessionStorage) {
            return null;
        }
        return window.sessionStorage.getItem(key);
    }

    private guardarEnAlmacenamiento(key: string, value: string): void {
        if (typeof window !== 'undefined' && window.sessionStorage) {
            window.sessionStorage.setItem(key, value);
        }
    }

    private removerDeAlmacenamiento(key: string): void {
        if (typeof window !== 'undefined' && window.sessionStorage) {
            window.sessionStorage.removeItem(key);
        }
    }
}
