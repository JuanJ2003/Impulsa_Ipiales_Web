import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import {
    EstadisticasMiNegocioResponse,
    RegistrarVisualizacionResponse,
} from '../models/estadisticas.model';

@Injectable({ providedIn: 'root' })
export class EstadisticasService {
    private readonly http = inject(HttpClient);
    private readonly apiUrl = `${environment.apiUrl}/estadisticas`;

    registrarVisualizacionEmprendimiento(
        idEmprendimiento: number
    ): Observable<RegistrarVisualizacionResponse> {
        return this.http.post<RegistrarVisualizacionResponse>(
            `${this.apiUrl}/visualizaciones`,
            { id_emprendimiento: idEmprendimiento }
        );
    }

    registrarVisualizacionProducto(
        idProducto: number
    ): Observable<RegistrarVisualizacionResponse> {
        return this.http.post<RegistrarVisualizacionResponse>(
            `${this.apiUrl}/visualizaciones`,
            { id_producto: idProducto }
        );
    }

    obtenerEstadisticasMiNegocio(): Observable<EstadisticasMiNegocioResponse> {
        return this.http.get<EstadisticasMiNegocioResponse>(`${this.apiUrl}/mi-negocio`);
    }
}
