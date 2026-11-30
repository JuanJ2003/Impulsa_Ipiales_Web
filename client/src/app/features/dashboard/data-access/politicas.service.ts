import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';

export interface PoliticaPublicacion {
    id_politica: number;
    id?: number;
    version: string;
    contenido: string;
    estado: 'borrador' | 'vigente' | 'retirada';
    creada_en?: string;
    vigente_desde?: string | null;
}

export interface PoliticaVigenteResponse {
    data: PoliticaPublicacion;
}

export interface EstadoAceptacionData {
    aceptada: boolean;
    id_politica: number | null;
    version: string | null;
    aceptada_en: string | null;
}

export interface EstadoAceptacionResponse {
    data: EstadoAceptacionData;
}

export interface AceptarPoliticaResponse {
    message: string;
    data: EstadoAceptacionData;
}

@Injectable({
    providedIn: 'root',
})
export class PoliticasService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = `${environment.apiUrl}/politicas`;

    obtenerVigente(): Observable<PoliticaVigenteResponse> {
        return this.http.get<PoliticaVigenteResponse>(`${this.baseUrl}/vigente`);
    }

    obtenerEstadoAceptacion(): Observable<EstadoAceptacionResponse> {
        return this.http.get<EstadoAceptacionResponse>(
            `${this.baseUrl}/estado-aceptacion`
        );
    }

    aceptarPolitica(id_politica?: number): Observable<AceptarPoliticaResponse> {
        return this.http.post<AceptarPoliticaResponse>(
            `${this.baseUrl}/aceptar`,
            id_politica !== undefined ? { id_politica } : {}
        );
    }
}

