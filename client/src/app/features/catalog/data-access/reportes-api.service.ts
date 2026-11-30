import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { CrearReporteDto, ReporteRespuesta } from '../models/reporte.model';

@Injectable({
  providedIn: 'root',
})
export class ReportesApiService {
  private readonly http = inject(HttpClient);

  crearReporte(payload: CrearReporteDto): Observable<ReporteRespuesta> {
    return this.http.post<ReporteRespuesta>(
      `${environment.apiUrl}/reportes`,
      payload
    );
  }
}

