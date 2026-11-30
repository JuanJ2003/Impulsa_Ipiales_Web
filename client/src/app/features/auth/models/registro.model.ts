export interface RegistroRequest {
    nombre: string;
    correo: string;
    password: string;
}

export interface UsuarioPublico {
    id: number;
    nombre: string;
    correo: string;
    rol: string;
    estado: string;
    fecha_registro: string;
}

export interface RegistroResponse {
    message: string;
    data: UsuarioPublico;
}
