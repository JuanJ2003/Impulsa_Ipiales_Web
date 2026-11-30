export interface EmprendimientoDetalle {
  id: number;
  nombre: string;
  descripcion: string | null;
  telefono: string | null;
  correo_contacto: string | null;
  direccion: string | null;
  whatsapp: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  sitio_web_url: string | null;
  imagen_url: string | null;
  categoria: string | null;
  estado?: string;
  fecha_publicacion?: string | null;
}

