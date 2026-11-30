import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { RegistroRequest, RegistroResponse } from '../models/registro.model';
import {
    LoginRequest,
    LoginResponse,
    PerfilResponse,
    LogoutResponse,
    MfaConfiguracionResponse,
    MfaActivarRequest,
    MfaVerificarRequest,
    MfaDesactivarRequest,
    MfaEstadoResponse,
    RecuperarPasswordRequest,
    RecuperarPasswordResponse,
    RestablecerPasswordRequest,
    RestablecerPasswordResponse,
} from '../models/auth.model';

@Injectable({
    providedIn: 'root',
})
export class AuthApiService {
    private readonly http = inject(HttpClient);

    registrar(datos: RegistroRequest): Observable<RegistroResponse> {
        return this.http.post<RegistroResponse>(
            `${environment.apiUrl}/auth/registro`,
            datos
        );
    }

    login(credenciales: LoginRequest): Observable<LoginResponse> {
        return this.http.post<LoginResponse>(
            `${environment.apiUrl}/auth/login`,
            credenciales
        );
    }

    obtenerPerfil(): Observable<PerfilResponse> {
        return this.http.get<PerfilResponse>(
            `${environment.apiUrl}/auth/perfil`
        );
    }

    logout(): Observable<LogoutResponse> {
        return this.http.post<LogoutResponse>(
            `${environment.apiUrl}/auth/logout`,
            {}
        );
    }

    iniciarConfiguracionMfa(): Observable<MfaConfiguracionResponse> {
        return this.http.post<MfaConfiguracionResponse>(
            `${environment.apiUrl}/auth/mfa/configurar`,
            {}
        );
    }

    activarMfa(datos: MfaActivarRequest): Observable<MfaEstadoResponse> {
        return this.http.post<MfaEstadoResponse>(
            `${environment.apiUrl}/auth/mfa/activar`,
            datos
        );
    }

    verificarMfa(datos: MfaVerificarRequest): Observable<LoginResponse> {
        return this.http.post<LoginResponse>(
            `${environment.apiUrl}/auth/mfa/verificar`,
            datos
        );
    }

    desactivarMfa(datos: MfaDesactivarRequest): Observable<MfaEstadoResponse> {
        return this.http.post<MfaEstadoResponse>(
            `${environment.apiUrl}/auth/mfa/desactivar`,
            datos
        );
    }

    recuperarPassword(datos: RecuperarPasswordRequest): Observable<RecuperarPasswordResponse> {
        return this.http.post<RecuperarPasswordResponse>(
            `${environment.apiUrl}/auth/recuperar-password`,
            datos
        );
    }

    restablecerPassword(datos: RestablecerPasswordRequest): Observable<RestablecerPasswordResponse> {
        return this.http.post<RestablecerPasswordResponse>(
            `${environment.apiUrl}/auth/restablecer-password`,
            datos
        );
    }
}
