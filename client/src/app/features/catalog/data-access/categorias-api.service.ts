import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { Categoria } from '../models/categoria.model';

@Injectable({
    providedIn: 'root',
})
export class CategoriasApiService {
    private readonly http = inject(HttpClient);

    listarCategoriasEmprendimientos(): Observable<Categoria[]> {
        return this.http
        .get<{ data: Categoria[] }>(
            `${environment.apiUrl}/categorias/emprendimientos`
        )
        .pipe(map((respuesta) => respuesta.data));
    }

    getCategoriasEmprendimientos(): Observable<Categoria[]> {
        return this.listarCategoriasEmprendimientos();
    }

    listarCategoriasPublicaciones(): Observable<Categoria[]> {
        return this.http
        .get<{ data: Categoria[] }>(
            `${environment.apiUrl}/categorias/publicaciones`
        )
        .pipe(map((respuesta) => respuesta.data));
    }
}