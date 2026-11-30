import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, finalize, merge } from 'rxjs';
import {
  LucideArrowRight,
  LucideChevronRight,
  LucidePackage,
  LucideSearch,
  LucideSlidersHorizontal,
  LucideStore,
  LucideX,
} from '@lucide/angular';

import { ImagenNegocioComponent } from '../../../../shared/ui/imagen-negocio/imagen-negocio';
import { EmprendimientosApiService } from '../../data-access/emprendimientos-api.service';
import { CategoriasApiService } from '../../data-access/categorias-api.service';
import { EmprendimientoPublico } from '../../models/emprendimiento-publico.model';
import { Categoria } from '../../models/categoria.model';
import { OrdenCatalogo, PublicacionPublica } from '../../models/publicacion-catalogo.model';

export type VistaCatalogo = 'productos' | 'emprendimientos';

@Component({
  selector: 'app-catalogo-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    ImagenNegocioComponent,
    LucideArrowRight,
    LucideChevronRight,
    LucidePackage,
    LucideSearch,
    LucideSlidersHorizontal,
    LucideStore,
    LucideX,
  ],
  templateUrl: './catalogo-page.html',
  styleUrl: './catalogo-page.css',
})
export class CatalogoPageComponent implements OnInit {
  private readonly emprendimientosApi = inject(EmprendimientosApiService);
  private readonly categoriasApi = inject(CategoriasApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);

  readonly vistaActiva = signal<VistaCatalogo>('productos');
  readonly filtrosAbiertos = signal<boolean>(false);

  readonly publicaciones = signal<PublicacionPublica[]>([]);
  readonly emprendimientosRaw = signal<EmprendimientoPublico[]>([]);
  readonly categorias = signal<Categoria[]>([]);
  readonly cargando = signal<boolean>(true);
  readonly error = signal<string | null>(null);

  readonly busquedaControl = new FormControl<string>('', { nonNullable: true });
  readonly categoriaControl = new FormControl<string>('', { nonNullable: true });
  readonly tipoControl = new FormControl<'' | 'producto' | 'servicio'>('', { nonNullable: true });
  readonly precioMinControl = new FormControl<string>('', { nonNullable: true });
  readonly precioMaxControl = new FormControl<string>('', { nonNullable: true });
  readonly ordenControl = new FormControl<OrdenCatalogo>('recientes', { nonNullable: true });

  private readonly ordenTick = signal<OrdenCatalogo>('recientes');

  readonly emprendimientos = computed(() => {
    const lista = [...this.emprendimientosRaw()];
    if (this.ordenTick() === 'recientes') {
      return lista.sort((a, b) => b.id - a.id);
    }
    return lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  });

  readonly totalResultados = computed(() =>
    this.vistaActiva() === 'productos'
      ? this.publicaciones().length
      : this.emprendimientos().length
  );

  readonly tieneFiltrosActivos = computed(
    () =>
      this.busquedaControl.value.trim().length > 0 ||
      this.categoriaControl.value !== '' ||
      this.tipoControl.value !== '' ||
      this.precioMinControl.value.trim() !== '' ||
      this.precioMaxControl.value.trim() !== ''
  );

  ngOnInit(): void {
    this.cargarCategorias();
    this.configurarSuscripcionesFiltros();

    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const vistaParam = params.get('vista');
        if (vistaParam === 'emprendimientos' || vistaParam === 'productos') {
          this.vistaActiva.set(vistaParam);
        }

        const qParam = params.get('q') ?? '';
        this.busquedaControl.setValue(qParam, { emitEvent: false });

        const catParam = Number(params.get('categoria'));
        this.categoriaControl.setValue(
          Number.isInteger(catParam) && catParam > 0 ? String(catParam) : '',
          { emitEvent: false }
        );

        this.cargarResultados();
      });
  }

  cargarCategorias(): void {
    this.categoriasApi.getCategoriasEmprendimientos().subscribe({
      next: (datos) => this.categorias.set(datos),
      error: (err) => console.error('Error al cargar categorías:', err),
    });
  }

  private configurarSuscripcionesFiltros(): void {
    merge(
      this.busquedaControl.valueChanges.pipe(debounceTime(300), distinctUntilChanged()),
      this.precioMinControl.valueChanges.pipe(debounceTime(350), distinctUntilChanged()),
      this.precioMaxControl.valueChanges.pipe(debounceTime(350), distinctUntilChanged())
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cargarResultados());

    merge(this.categoriaControl.valueChanges, this.tipoControl.valueChanges)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cargarResultados());

    this.ordenControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((orden) => {
        this.ordenTick.set(orden);
        if (this.vistaActiva() === 'productos') {
          this.cargarResultados();
        }
      });
  }

  cambiarVista(vista: VistaCatalogo): void {
    if (this.vistaActiva() === vista) return;
    this.vistaActiva.set(vista);
    if (vista === 'emprendimientos' && (this.ordenControl.value === 'precio_asc' || this.ordenControl.value === 'precio_desc')) {
      this.ordenControl.setValue('nombre_asc', { emitEvent: false });
      this.ordenTick.set('nombre_asc');
    }
    this.cargarResultados();
  }

  seleccionarCategoria(id: string): void {
    this.categoriaControl.setValue(id);
  }

  seleccionarTipo(tipo: '' | 'producto' | 'servicio'): void {
    this.tipoControl.setValue(tipo);
  }

  cargarResultados(): void {
    this.cargando.set(true);
    this.error.set(null);

    const q = this.busquedaControl.value.trim();
    const catVal = this.categoriaControl.value;
    const categoriaId = catVal ? Number(catVal) : undefined;

    if (this.vistaActiva() === 'productos') {
      this.emprendimientosApi
        .getPublicacionesPublicas({
          q,
          categoria: categoriaId,
          tipo: this.tipoControl.value,
          precioMin: this.precioMinControl.value.trim() || null,
          precioMax: this.precioMaxControl.value.trim() || null,
          orden: this.ordenControl.value,
        })
        .pipe(finalize(() => this.cargando.set(false)))
        .subscribe({
          next: (datos) => this.publicaciones.set(datos),
          error: (err) => {
            console.error('Error al cargar productos y servicios:', err);
            this.error.set('No fue posible cargar las publicaciones en este momento. Intenta nuevamente.');
          },
        });
      return;
    }

    this.emprendimientosApi
      .getEmprendimientos(q, categoriaId)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (datos) => this.emprendimientosRaw.set(datos),
        error: (err) => {
          console.error('Error al cargar emprendimientos:', err);
          this.error.set('No fue posible cargar el catálogo de emprendimientos en este momento.');
        },
      });
  }

  limpiarFiltros(): void {
    this.busquedaControl.setValue('', { emitEvent: false });
    this.categoriaControl.setValue('', { emitEvent: false });
    this.tipoControl.setValue('', { emitEvent: false });
    this.precioMinControl.setValue('', { emitEvent: false });
    this.precioMaxControl.setValue('', { emitEvent: false });
    this.filtrosAbiertos.set(false);
    this.cargarResultados();
  }

  formatearPrecio(precio: number | string | null | undefined): string {
    if (precio === null || precio === undefined || precio === '') {
      return 'Precio a consultar';
    }
    const num = Number(precio);
    if (Number.isNaN(num)) {
      return 'Precio a consultar';
    }
    return `$ ${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(num)}`;
  }
}
