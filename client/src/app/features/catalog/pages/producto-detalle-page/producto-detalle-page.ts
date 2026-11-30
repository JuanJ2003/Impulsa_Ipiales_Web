import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, catchError, finalize } from 'rxjs';
import {
  LucideArrowRight,
  LucideArrowUpRight,
  LucideCheck,
  LucideChevronRight,
  LucideFlag,
  LucideMail,
  LucideMapPin,
  LucideMessageCircle,
  LucidePackage,
  LucidePhone,
  LucidePlus,
  LucideShieldCheck,
  LucideStore,
  LucideWrench,
} from '@lucide/angular';

import { EmprendimientosApiService } from '../../data-access/emprendimientos-api.service';
import { PublicacionDetallePublica } from '../../models/publicacion-catalogo.model';
import { ConsultaWhatsappService } from '../../services/consulta-whatsapp.service';
import { ReporteModalComponent } from '../../components/reporte-modal/reporte-modal';
import { ImagenNegocioComponent } from '../../../../shared/ui/imagen-negocio/imagen-negocio';
import { EstadisticasService } from '../../../estadisticas/data-access/estadisticas.service';

@Component({
  selector: 'app-producto-detalle-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReporteModalComponent,
    ImagenNegocioComponent,
    LucideArrowRight,
    LucideArrowUpRight,
    LucideCheck,
    LucideChevronRight,
    LucideFlag,
    LucideMail,
    LucideMapPin,
    LucideMessageCircle,
    LucidePackage,
    LucidePhone,
    LucidePlus,
    LucideShieldCheck,
    LucideStore,
    LucideWrench,
  ],
  templateUrl: './producto-detalle-page.html',
  styleUrl: './producto-detalle-page.css',
})
export class ProductoDetallePageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly emprendimientosApi = inject(EmprendimientosApiService);
  private readonly estadisticasService = inject(EstadisticasService);
  readonly consultaService = inject(ConsultaWhatsappService);

  readonly producto = signal<PublicacionDetallePublica | null>(null);
  readonly cargando = signal<boolean>(true);
  readonly error = signal<string | null>(null);
  readonly idParam = signal<number | null>(null);

  readonly vistaActiva = signal<number | 'negocio'>(0);
  readonly agregadoReciente = signal<boolean>(false);
  readonly modalReporteAbierto = signal<boolean>(false);

  readonly galeriaProducto = computed(() => {
    const prod = this.producto();
    if (!prod) return [];
    if (prod.imagenes && prod.imagenes.length > 0) {
      return prod.imagenes;
    }
    return [
      {
        id_imagen: 0,
        url_imagen: prod.imagen_url || '',
        orden: 1,
      },
    ];
  });

  readonly imagenProductoActivaUrl = computed(() => {
    const vista = this.vistaActiva();
    if (vista === 'negocio') return null;
    const galeria = this.galeriaProducto();
    const seleccionada = galeria[vista] ?? galeria[0];
    return seleccionada?.url_imagen || null;
  });

  private timerAgregado: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.timerAgregado) {
        clearTimeout(this.timerAgregado);
      }
    });
  }

  ngOnInit(): void {
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const idRaw = params.get('id');
        const id = Number(idRaw);

        if (!idRaw || !Number.isInteger(id) || id <= 0) {
          this.error.set('El identificador de la publicación no es válido.');
          this.producto.set(null);
          this.cargando.set(false);
          return;
        }

        this.idParam.set(id);
        this.vistaActiva.set(0);
        this.agregadoReciente.set(false);
        this.cargarProducto(id);
      });
  }

  cargarProducto(id: number): void {
    this.cargando.set(true);
    this.error.set(null);

    this.emprendimientosApi
      .getPublicacionPublicaById(id)
      .pipe(
        finalize(() => {
          this.cargando.set(false);
        })
      )
      .subscribe({
        next: (detalle) => {
          this.producto.set(detalle);

          // HU-17: Registrar visualización deduplicada de producto sin bloquear la vista
          this.estadisticasService
            .registrarVisualizacionProducto(id)
            .pipe(catchError(() => EMPTY))
            .subscribe();
        },
        error: (err) => {
          console.error('Error al cargar detalle de producto:', err);
          this.producto.set(null);
          if (err.status === 404) {
            this.error.set('La publicación solicitada no existe o ya no está disponible.');
          } else {
            this.error.set(
              'No fue posible cargar la ficha del producto en este momento. Intenta de nuevo.'
            );
          }
        },
      });
  }

  reintentar(): void {
    const id = this.idParam();
    if (id) {
      this.cargarProducto(id);
    } else {
      this.router.navigate(['/catalogo']);
    }
  }

  seleccionarVista(vista: number | 'negocio'): void {
    this.vistaActiva.set(vista);
  }

  contactoWhatsApp(prod: PublicacionDetallePublica): string | null {
    return prod.whatsapp_emprendimiento || prod.telefono_emprendimiento || null;
  }

  urlWhatsAppDirecto(prod: PublicacionDetallePublica): string {
    return this.consultaService.generarUrlWhatsAppProducto(
      prod.nombre_emprendimiento,
      this.contactoWhatsApp(prod),
      prod.nombre,
      prod.precio
    );
  }

  agregarALista(prod: PublicacionDetallePublica): void {
    this.consultaService.agregarItem({
      id_producto: prod.id_producto,
      nombre: prod.nombre,
      precio: prod.precio,
      tipo: prod.tipo,
      imagen_url: prod.imagen_url,
      id_emprendimiento: prod.id_emprendimiento,
      nombre_emprendimiento: prod.nombre_emprendimiento,
      telefono_emprendimiento: this.contactoWhatsApp(prod),
    });

    this.agregadoReciente.set(true);
    if (this.timerAgregado) {
      clearTimeout(this.timerAgregado);
    }
    this.timerAgregado = setTimeout(() => {
      this.agregadoReciente.set(false);
    }, 2400);

    this.consultaService.abrirDrawer();
  }

  formatearPrecio(precio: number | string | null | undefined): string {
    return this.consultaService.formatearPrecio(precio);
  }

  abrirReporte(): void {
    this.modalReporteAbierto.set(true);
  }

  cerrarReporte(): void {
    this.modalReporteAbierto.set(false);
  }
}
