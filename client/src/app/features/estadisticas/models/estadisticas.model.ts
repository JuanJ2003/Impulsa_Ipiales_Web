export interface RegistrarVisualizacionResponse {
    message: string;
    registrada: boolean;
}

export interface ResumenPerfil {
    totalVisitasPerfil: number;
    visitasUltimos7Dias: number;
    visitasUltimos30Dias: number;
}

export interface ResumenPublicaciones {
    totalVistaProductos: number;
    publicacionesActivas: number;
}

export interface MetricaPublicacion {
    id_producto: number;
    nombre: string;
    tipo: 'producto' | 'servicio' | string;
    estado: 'publicado' | 'oculto' | 'retirado' | string;
    total_vistas: number;
    vistas_ultimos_30_dias: number;
}

export interface EstadisticasMiNegocio {
    resumenPerfil: ResumenPerfil;
    resumenPublicaciones: ResumenPublicaciones;
    metricasPorPublicacion: MetricaPublicacion[];
}

export interface EstadisticasMiNegocioResponse {
    data: EstadisticasMiNegocio;
}
