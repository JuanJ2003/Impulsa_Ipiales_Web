import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import {
    ActualizarEmprendimientoDto,
    Emprendimiento,
    RegistrarEmprendimientoDto,
} from '../models/emprendimiento.model';
import { construirFormData } from '../../../shared/utils/form-data';

@Injectable({
    providedIn: 'root',
})
export class EmprendimientosService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = `${environment.apiUrl}/emprendimientos`;

    /**
     * Obtiene el emprendimiento del usuario autenticado (HU-03).
     * El backend responde 200 si existe o 404 si aún no tiene uno.
     */
    obtenerMiPerfil(): Observable<{ data: Emprendimiento }> {
        return this.http.get<{ data: Emprendimiento }>(`${this.baseUrl}/mi-perfil`);
    }

    /**
     * Registra un nuevo emprendimiento para el usuario autenticado (HU-03).
     * Responde 201 Created al crear correctamente.
     */
    registrar(
        dto: RegistrarEmprendimientoDto,
        imagen?: File | null
    ): Observable<{ message: string; data: { id: number; estado: string; imagen_url?: string | null } }> {
        return this.http.post<{ message: string; data: { id: number; estado: string; imagen_url?: string | null } }>(
            this.baseUrl,
            construirFormData(dto, imagen)
        );
    }

    /**
     * Actualiza el perfil de emprendimiento del usuario autenticado (HU-04).
     * Responde 200 OK y devuelve el nuevo estado ('pendiente_revision').
     */
    actualizar(
        dto: ActualizarEmprendimientoDto,
        imagen?: File | null
    ): Observable<{ message: string; data?: { estado: string; imagen_url?: string | null } }> {
        return this.http.put<{ message: string; data?: { estado: string; imagen_url?: string | null } }>(
            `${this.baseUrl}/mi-perfil`,
            construirFormData(dto, imagen)
        );
    }
}