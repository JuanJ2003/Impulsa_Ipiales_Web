import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { EmprendimientoPublico } from '../models/emprendimiento-publico.model';
import { EmprendimientoDetalle } from '../models/emprendimiento-detalle.model';
import {
  FiltrosPublicacionesPublicas,
  PublicacionCatalogo,
  PublicacionDetallePublica,
  PublicacionPublica,
} from '../models/publicacion-catalogo.model';

@Injectable({
  providedIn: 'root',
})
export class EmprendimientosApiService {
  private readonly http = inject(HttpClient);

  getEmprendimientos(q?: string, categoria?: number): Observable<EmprendimientoPublico[]> {
    let params = new HttpParams();

    if (q && q.trim().length > 0) {
      params = params.set('q', q.trim());
    }

    if (categoria !== undefined && categoria !== null && !isNaN(Number(categoria)) && Number(categoria) > 0) {
      params = params.set('categoria', categoria.toString());
    }

    return this.http
      .get<{ data: EmprendimientoPublico[] }>(
        `${environment.apiUrl}/emprendimientos`,
        { params }
      )
      .pipe(map((respuesta) => respuesta.data));
  }

  obtenerEmprendimientosPublicados(q?: string, categoria?: number): Observable<EmprendimientoPublico[]> {
    return this.getEmprendimientos(q, categoria);
  }

  getPublicacionesPublicas(filtros: FiltrosPublicacionesPublicas = {}): Observable<PublicacionPublica[]> {
    let params = new HttpParams();

    if (filtros.q && filtros.q.trim().length > 0) {
      params = params.set('q', filtros.q.trim());
    }

    if (filtros.categoria !== undefined && filtros.categoria !== null && filtros.categoria !== '') {
      const idCat = Number(filtros.categoria);
      if (Number.isInteger(idCat) && idCat > 0) {
        params = params.set('categoria', String(idCat));
      }
    }

    if (filtros.tipo === 'producto' || filtros.tipo === 'servicio') {
      params = params.set('tipo', filtros.tipo);
    }

    if (filtros.precioMin !== undefined && filtros.precioMin !== null && filtros.precioMin !== '') {
      const min = Number(filtros.precioMin);
      if (!Number.isNaN(min) && min >= 0) {
        params = params.set('precioMin', String(min));
      }
    }

    if (filtros.precioMax !== undefined && filtros.precioMax !== null && filtros.precioMax !== '') {
      const max = Number(filtros.precioMax);
      if (!Number.isNaN(max) && max >= 0) {
        params = params.set('precioMax', String(max));
      }
    }

    if (filtros.orden) {
      params = params.set('orden', filtros.orden);
    }

    return this.http
      .get<{ data: PublicacionPublica[] }>(
        `${environment.apiUrl}/publicaciones`,
        { params }
      )
      .pipe(map((respuesta) => respuesta.data));
  }

  getPublicacionPublicaById(id: number): Observable<PublicacionDetallePublica> {
    return this.http
      .get<{ data: PublicacionDetallePublica }>(
        `${environment.apiUrl}/publicaciones/${id}`
      )
      .pipe(map((respuesta) => respuesta.data));
  }

  getEmprendimientoById(id: number): Observable<EmprendimientoDetalle> {
    return this.http
      .get<{ data: EmprendimientoDetalle }>(
        `${environment.apiUrl}/emprendimientos/${id}`
      )
      .pipe(map((respuesta) => respuesta.data));
  }

  getPublicacionesByEmprendimientoId(id: number): Observable<PublicacionCatalogo[]> {
    return this.http
      .get<{ data: PublicacionCatalogo[] }>(
        `${environment.apiUrl}/emprendimientos/${id}/publicaciones`
      )
      .pipe(map((respuesta) => respuesta.data));
  }
}
