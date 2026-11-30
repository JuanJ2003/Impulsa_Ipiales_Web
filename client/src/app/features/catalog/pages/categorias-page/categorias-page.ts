import { Component, OnInit, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { Categoria } from '../../models/categoria.model';
import { CategoriasApiService } from '../../data-access/categorias-api.service';

@Component({
    selector: 'app-categorias-page',
    standalone: true,
    templateUrl: './categorias-page.html',
})
export class CategoriasPageComponent implements OnInit {
    private readonly categoriasApi = inject(CategoriasApiService);

    readonly categorias = signal<Categoria[]>([]);
    readonly cargando = signal(true);
    readonly error = signal<string | null>(null);

    ngOnInit(): void {
        this.categoriasApi
        .listarCategoriasEmprendimientos()
        .pipe(
            finalize(() => {
            this.cargando.set(false);
            })
        )
        .subscribe({
            next: (categorias) => {
            console.log('Categorías recibidas:', categorias);
            this.categorias.set(categorias);
            },
            error: (error) => {
            console.error('Error consultando las categorías:', error);

            this.error.set(
                `No fue posible cargar las categorías. Estado HTTP: ${error.status}`
            );
            },
        });
    }
}