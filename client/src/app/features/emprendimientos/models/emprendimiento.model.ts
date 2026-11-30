export interface Emprendimiento {
    id_emprendimiento: number;
    id_usuario: number;
    nombre: string;
    descripcion: string | null;
    telefono: string | null;
    correo_contacto: string | null;
    whatsapp: string | null;
    instagram_url: string | null;
    facebook_url: string | null;
    sitio_web_url: string | null;
    imagen_url: string | null;
    estado: 'borrador' | 'pendiente_revision' | 'publicado' | 'rechazado' | 'oculto';
    fecha_creacion: string;
    actualizado_en: string;
    id_categoria_emprendimiento: number | null;
    nombre_categoria: string | null;
}

export interface RegistrarEmprendimientoDto {
    nombre: string;
    descripcion?: string;
    id_categoria_emprendimiento?: number | null;
    telefono_contacto?: string;
    correo_contacto?: string;
    enlaces_redes?: {
        whatsapp?: string;
        instagram_url?: string;
        facebook_url?: string;
        sitio_web_url?: string;
    };
}

export type ActualizarEmprendimientoDto = RegistrarEmprendimientoDto;
