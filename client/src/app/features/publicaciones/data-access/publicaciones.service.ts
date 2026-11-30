import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import {
    ActualizarPublicacionDto,
    CrearPublicacionDto,
    Publicacion,
} from '../models/publicacion.model';
import { construirFormDataGaleria } from '../../../shared/utils/form-data';

@Injectable({
    providedIn: 'root',
})
export class PublicacionesService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = `${environment.apiUrl}/publicaciones`;

    /**
     * Registra un nuevo producto o servicio para el emprendimiento del usuario (HU-05).
     * Permite adjuntar hasta 4 imágenes de galería.
     */
    crear(dto: CrearPublicacionDto, imagenes: File[] = []): Observable<{ message: string; data: Publicacion }> {
        return this.http.post<{ message: string; data: Publicacion }>(
            this.baseUrl,
            construirFormDataGaleria(dto, imagenes)
        );
    }

    /**
     * Obtiene el listado de publicaciones del emprendimiento del usuario autenticado.
     */
    listarMisPublicaciones(): Observable<{ data: Publicacion[] }> {
        return this.http.get<{ data: Publicacion[] }>(`${this.baseUrl}/mis-publicaciones`);
    }

    /**
     * Actualiza un producto o servicio propio; fuerza re-moderación (HU-06).
     * Permite conservar imágenes existentes y añadir nuevas hasta completar máximo 4.
     */
    actualizar(
        id: number,
        dto: ActualizarPublicacionDto,
        imagenesNuevas: File[] = [],
        imagenesConservadas?: string[]
    ): Observable<{ message: string; data: Publicacion }> {
        return this.http.put<{ message: string; data: Publicacion }>(
            `${this.baseUrl}/${id}`,
            construirFormDataGaleria(dto, imagenesNuevas, imagenesConservadas)
        );
    }

    /**
     * Retira (soft delete) una publicación propia sin eliminarla físicamente (HU-07).
     * El backend responde 200 OK con mensaje de confirmación.
     */
    retirar(id: number): Observable<{ message: string }> {
        return this.http.patch<{ message: string }>(`${this.baseUrl}/${id}/retirar`, {});
    }
}

