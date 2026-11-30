export type MotivoReporte =
  | 'informacion_enganosa'
  | 'suplantacion'
  | 'spam'
  | 'contenido_ofensivo'
  | 'posible_actividad_ilicita'
  | 'derechos_de_terceros'
  | 'otro';

export interface OpcionMotivoReporte {
  valor: MotivoReporte;
  etiqueta: string;
}

export const OPCIONES_MOTIVOS_REPORTE: OpcionMotivoReporte[] = [
  { valor: 'informacion_enganosa', etiqueta: 'Información engañosa o inexacta' },
  { valor: 'suplantacion', etiqueta: 'Suplantación de identidad o marca' },
  { valor: 'spam', etiqueta: 'Spam o publicidad indebida' },
  { valor: 'contenido_ofensivo', etiqueta: 'Contenido ofensivo o inapropiado' },
  { valor: 'posible_actividad_ilicita', etiqueta: 'Posible actividad ilícita o prohibida' },
  { valor: 'derechos_de_terceros', etiqueta: 'Infracción de derechos de autor o propiedad' },
  { valor: 'otro', etiqueta: 'Otro motivo' },
];

export interface CrearReporteDto {
  id_emprendimiento?: number;
  id_producto?: number;
  motivo: MotivoReporte | string;
  descripcion?: string;
}

export interface ReporteRespuesta {
  message: string;
  data: {
    id: number;
  };
}

