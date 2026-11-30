import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  LucideArrowRight,
  LucideBriefcase,
  LucideChevronRight,
  LucideCircleCheck,
  LucideHouse,
  LucideLaptop,
  LucideMessageCircle,
  LucidePackage,
  LucideShieldCheck,
  LucideShirt,
  LucideShoppingBag,
  LucideSparkles,
  LucideStore,
  LucideTag,
  LucideUtensils,
} from '@lucide/angular';
import { finalize } from 'rxjs';

import { AuthService } from '../../../../core/auth/auth.service';
import { CategoriasApiService } from '../../../catalog/data-access/categorias-api.service';
import { EmprendimientosApiService } from '../../../catalog/data-access/emprendimientos-api.service';
import { Categoria } from '../../../catalog/models/categoria.model';
import { EmprendimientoPublico } from '../../../catalog/models/emprendimiento-publico.model';
import { PublicacionPublica } from '../../../catalog/models/publicacion-catalogo.model';
import { ImagenNegocioComponent } from '../../../../shared/ui/imagen-negocio/imagen-negocio';

const MAX_PUBLICACIONES_RECIENTES = 5;
const MAX_DESTACADOS = 4;
const MAX_CARACTERES_DESCRIPCION = 115;

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ImagenNegocioComponent,
    LucideArrowRight,
    LucideBriefcase,
    LucideChevronRight,
    LucideCircleCheck,
    LucideHouse,
    LucideLaptop,
    LucideMessageCircle,
    LucidePackage,
    LucideShieldCheck,
    LucideShirt,
    LucideShoppingBag,
    LucideSparkles,
    LucideStore,
    LucideTag,
    LucideUtensils,
  ],
  templateUrl: './home-page.html',
  styleUrl: './home-page.css',
})
export class HomePageComponent implements OnInit {
  private readonly categoriasApi = inject(CategoriasApiService);
  private readonly emprendimientosApi = inject(EmprendimientosApiService);
  readonly authService = inject(AuthService);

  readonly usuario = this.authService.usuario;

  readonly categorias = signal<Categoria[]>([]);
  readonly cargandoCategorias = signal<boolean>(true);

  readonly publicacionesRecientes = signal<PublicacionPublica[]>([]);
  readonly cargandoPublicaciones = signal<boolean>(true);

  readonly destacados = signal<EmprendimientoPublico[]>([]);
  readonly cargandoDestacados = signal<boolean>(true);
  readonly errorDestacados = signal<string | null>(null);

  ngOnInit(): void {
    this.cargarCategorias();
    this.cargarPublicacionesRecientes();
    this.cargarDestacados();
  }

  cargarCategorias(): void {
    this.cargandoCategorias.set(true);
    this.categoriasApi
      .getCategoriasEmprendimientos()
      .pipe(finalize(() => this.cargandoCategorias.set(false)))
      .subscribe({
        next: (datos) => this.categorias.set(datos),
        error: () => this.categorias.set([]),
      });
  }

  cargarPublicacionesRecientes(): void {
    this.cargandoPublicaciones.set(true);
    this.emprendimientosApi
      .getPublicacionesPublicas({ orden: 'recientes' })
      .pipe(finalize(() => this.cargandoPublicaciones.set(false)))
      .subscribe({
        next: (datos) =>
          this.publicacionesRecientes.set(datos.slice(0, MAX_PUBLICACIONES_RECIENTES)),
        error: () => this.publicacionesRecientes.set([]),
      });
  }

  cargarDestacados(): void {
    this.cargandoDestacados.set(true);
    this.errorDestacados.set(null);

    this.emprendimientosApi
      .getEmprendimientos()
      .pipe(finalize(() => this.cargandoDestacados.set(false)))
      .subscribe({
        next: (datos) => this.destacados.set(datos.slice(0, MAX_DESTACADOS)),
        error: () => {
          this.destacados.set([]);
          this.errorDestacados.set(
            'No fue posible cargar los emprendimientos en este momento.'
          );
        },
      });
  }

  iconoCategoria(nombre: string): string {
    const n = nombre.toLowerCase();
    if (n.includes('alimento') || n.includes('bebida')) return 'alimentos';
    if (n.includes('ropa') || n.includes('accesorio')) return 'ropa';
    if (n.includes('belleza') || n.includes('cuidado')) return 'belleza';
    if (n.includes('hogar') || n.includes('decoraci')) return 'hogar';
    if (n.includes('servicio')) return 'servicios';
    if (n.includes('tecnolog')) return 'tecnologia';
    return 'otros';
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

  resumir(texto: string | null | undefined): string {
    const limpio = (texto ?? '').trim();
    if (!limpio) {
      return 'Conoce la oferta de este negocio local de Ipiales.';
    }
    return limpio.length > MAX_CARACTERES_DESCRIPCION
      ? `${limpio.slice(0, MAX_CARACTERES_DESCRIPCION).trimEnd()}…`
      : limpio;
  }
}
