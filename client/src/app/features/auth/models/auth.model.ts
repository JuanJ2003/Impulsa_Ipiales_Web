export interface LoginRequest {
    correo: string;
    password: string;
}

export interface UsuarioAutenticado {
    id: number;
    nombre: string;
    correo: string;
    rol: string;
    estado: string;
    mfaHabilitado?: boolean;
    mfaConfiguradoEn?: string | null;
    fecha_registro?: string;
}

export interface LoginResponseData {
    token?: string;
    tokenTemporal?: string;
    mfaToken?: string;
    requiereMfa: boolean;
    usuario: UsuarioAutenticado;
}

export interface LoginResponse {
    message: string;
    data: LoginResponseData;
}

export interface PerfilResponse {
    data: UsuarioAutenticado;
}

export interface LogoutResponse {
    message: string;
}

export interface MfaConfiguracionData {
    secretoManual: string;
    uriOtpauth: string;
    codigoRecuperacion: string;
}

export interface MfaConfiguracionResponse {
    message: string;
    data: MfaConfiguracionData;
}

export interface MfaActivarRequest {
    codigo: string;
}

export interface MfaVerificarRequest {
    mfaToken: string;
    codigo: string;
}

export interface MfaDesactivarRequest {
    password: string;
    codigo: string;
}

export interface MfaEstadoResponse {
    message: string;
    data: {
        mfaHabilitado: boolean;
    };
}

export interface RecuperarPasswordRequest {
    correo: string;
}

export interface RecuperarPasswordResponse {
    message: string;
    devResetUrl?: string;
}

export interface RestablecerPasswordRequest {
    token?: string;
    correo?: string;
    codigo2fa?: string;
    nuevaPassword: string;
}

export interface RestablecerPasswordResponse {
    message: string;
}
