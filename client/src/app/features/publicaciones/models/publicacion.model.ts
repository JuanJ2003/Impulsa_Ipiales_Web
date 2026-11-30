export interface ImagenPublicacion {
    id_imagen: number;
    url_imagen: string;
    orden: number;
}

export interface Publicacion {
    id_producto: number;
    id_emprendimiento: number;
    id_categoria_publicacion: number | null;
    tipo: 'producto' | 'servicio';
    nombre: string;
    descripcion: string | null;
    precio: number | null;
    imagen_url: string | null;
    imagenes?: ImagenPublicacion[];
    estado: 'borrador' | 'pendiente_revision' | 'publicado' | 'rechazado' | 'oculto' | 'retirado';
    fecha_publicacion: string | null;
    fecha_creacion: string;
    actualizado_en: string;
    nombre_categoria?: string | null;
}

export interface CrearPublicacionDto {
    tipo: 'producto' | 'servicio';
    nombre: string;
    descripcion?: string | null;
    precio?: number | null;
    id_categoria_publicacion?: number | null;
}

export interface ActualizarPublicacionDto {
    tipo: 'producto' | 'servicio';
    nombre: string;
    descripcion?: string | null;
    precio?: number | null;
    id_categoria_publicacion?: number | null;
}

