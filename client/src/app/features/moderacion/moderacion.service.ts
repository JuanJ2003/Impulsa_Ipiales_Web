import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ModeracionResumen {
    emprendimientosPendientes: number;
    publicacionesPendientes: number;
    reportesPendientes: number;
    reportesEnRevision: number;
    reportesActivos: number;
}

export interface EmprendimientoModeracion {
    id_emprendimiento: number;
    nombre: string;
    descripcion: string | null;
    telefono: string | null;
    correo_contacto: string | null;
    direccion: string | null;
    imagen_url: string | null;
    estado: 'borrador' | 'pendiente_revision' | 'publicado' | 'rechazado' | 'oculto';
    fecha_publicacion: string | null;
    fecha_creacion: string;
    id_categoria_emprendimiento: number | null;
    categoria: string;
    propietario_nombre: string;
    propietario_correo: string;
    propietario: {
        id_usuario: number;
        nombre: string;
        correo: string;
    };
}

export interface PublicacionModeracion {
    id_producto: number;
    id_emprendimiento: number;
    id_categoria_publicacion: number | null;
    tipo: 'producto' | 'servicio';
    nombre: string;
    descripcion: string | null;
    precio: number | null;
    imagen_url: string | null;
    emprendimiento_nombre: string;
    categoria: string;
    estado: 'borrador' | 'pendiente_revision' | 'publicado' | 'rechazado' | 'oculto' | 'retirado';
    fecha_publicacion: string | null;
    fecha_creacion: string;
}

export interface ReporteModeracion {
    id_reporte: number;
    motivo:
        | 'informacion_enganosa'
        | 'suplantacion'
        | 'spam'
        | 'contenido_ofensivo'
        | 'posible_actividad_ilicita'
        | 'derechos_de_terceros'
        | 'otro';
    descripcion: string | null;
    estado: 'pendiente' | 'en_revision' | 'resuelto' | 'descartado';
    fecha_creacion: string;
    fecha_resolucion: string | null;
    notas_resolucion: string | null;
    administrador_resolucion_nombre: string | null;
    id_emprendimiento: number | null;
    id_producto: number | null;
    tipo_objetivo: 'emprendimiento' | 'producto';
    id_objetivo: number;
    objetivo: {
        tipo: 'emprendimiento' | 'producto';
        id: number;
        nombre: string;
        subtipo: string | null;
        estado: string;
        emprendimiento: string;
    };
}

export interface HistorialModeracion {
    id_accion: number;
    id_administrador: number;
    administrador_nombre: string;
    id_reporte: number | null;
    id_emprendimiento: number | null;
    id_producto: number | null;
    tipo_elemento: 'emprendimiento' | 'producto';
    id_objetivo: number;
    nombre_objetivo: string;
    accion: 'aprobar' | 'rechazar' | 'ocultar' | 'restablecer' | 'retirar';
    detalle: string | null;
    fecha_accion: string;
}

export type AccionModeracionTipo =
    | 'aprobar'
    | 'rechazar'
    | 'ocultar'
    | 'restablecer'
    | 'retirar';

export interface RegistrarAccionPayload {
    tipoObjetivo: 'emprendimiento' | 'producto';
    idObjetivo: number;
    accion: AccionModeracionTipo;
    detalle?: string;
    idReporte?: number | null;
}

export interface CambiarEstadoReportePayload {
    estado: 'en_revision' | 'resuelto' | 'descartado';
    notas_resolucion?: string;
}

@Injectable({
    providedIn: 'root',
})
export class ModeracionService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = `${environment.apiUrl}/moderacion`;

    obtenerResumen(): Observable<{ data: ModeracionResumen }> {
        return this.http.get<{ data: ModeracionResumen }>(`${this.baseUrl}/resumen`);
    }

    listarEmprendimientos(estado?: string): Observable<{ data: EmprendimientoModeracion[] }> {
        let params = new HttpParams();
        if (estado) {
            params = params.set('estado', estado);
        }
        return this.http.get<{ data: EmprendimientoModeracion[] }>(
            `${this.baseUrl}/emprendimientos`,
            { params }
        );
    }

    listarPublicaciones(estado?: string): Observable<{ data: PublicacionModeracion[] }> {
        let params = new HttpParams();
        if (estado) {
            params = params.set('estado', estado);
        }
        return this.http.get<{ data: PublicacionModeracion[] }>(
            `${this.baseUrl}/publicaciones`,
            { params }
        );
    }

    listarReportes(estado?: string): Observable<{ data: ReporteModeracion[] }> {
        let params = new HttpParams();
        if (estado) {
            params = params.set('estado', estado);
        }
        return this.http.get<{ data: ReporteModeracion[] }>(
            `${this.baseUrl}/reportes`,
            { params }
        );
    }

    listarHistorial(): Observable<{ data: HistorialModeracion[] }> {
        return this.http.get<{ data: HistorialModeracion[] }>(`${this.baseUrl}/historial`);
    }

    registrarAccion(payload: RegistrarAccionPayload): Observable<{
        message: string;
        data: unknown;
    }> {
        return this.http.post<{ message: string; data: unknown }>(
            `${this.baseUrl}/acciones`,
            payload
        );
    }

    cambiarEstadoReporte(
        idReporte: number,
        payload: CambiarEstadoReportePayload
    ): Observable<{ message: string; data: unknown }> {
        return this.http.patch<{ message: string; data: unknown }>(
            `${this.baseUrl}/reportes/${idReporte}/estado`,
            payload
        );
    }
}

