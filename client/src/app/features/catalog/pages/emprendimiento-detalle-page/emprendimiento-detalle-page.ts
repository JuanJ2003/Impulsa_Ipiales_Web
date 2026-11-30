import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EMPTY, catchError, finalize, forkJoin } from 'rxjs';
import {
  LucideArrowUpRight,
  LucideChevronRight,
  LucideFlag,
  LucideGlobe,
  LucideMail,
  LucideMapPin,
  LucideMessageCircle,
  LucidePackage,
  LucidePhone,
  LucideShieldCheck,
} from '@lucide/angular';

import { EmprendimientosApiService } from '../../data-access/emprendimientos-api.service';
import { EmprendimientoDetalle } from '../../models/emprendimiento-detalle.model';
import { PublicacionCatalogo } from '../../models/publicacion-catalogo.model';
import { ReporteModalComponent } from '../../components/reporte-modal/reporte-modal';
import { ImagenNegocioComponent } from '../../../../shared/ui/imagen-negocio/imagen-negocio';
import { EstadisticasService } from '../../../estadisticas/data-access/estadisticas.service';

interface ReporteTarget {
  idEmprendimiento?: number;
  idProducto?: number;
  nombre: string;
  tipo: 'negocio' | 'producto' | 'servicio';
}

@Component({
  selector: 'app-emprendimiento-detalle-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReporteModalComponent,
    ImagenNegocioComponent,
    LucideArrowUpRight,
    LucideChevronRight,
    LucideFlag,
    LucideGlobe,
    LucideMail,
    LucideMapPin,
    LucideMessageCircle,
    LucidePackage,
    LucidePhone,
    LucideShieldCheck,
  ],
  templateUrl: './emprendimiento-detalle-page.html',
  styleUrl: './emprendimiento-detalle-page.css',
})
export class EmprendimientoDetallePageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly emprendimientosApi = inject(EmprendimientosApiService);
  private readonly estadisticasService = inject(EstadisticasService);

  readonly emprendimiento = signal<EmprendimientoDetalle | null>(null);
  readonly publicaciones = signal<PublicacionCatalogo[]>([]);
  readonly cargando = signal<boolean>(true);
  readonly error = signal<string | null>(null);
  readonly idParam = signal<number | null>(null);

  readonly publicacionExpandidaId = signal<number | null>(null);

  readonly modalReporteAbierto = signal<boolean>(false);
  readonly reporteTarget = signal<ReporteTarget | null>(null);

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const idRaw = params.get('id');
      const id = Number(idRaw);

      if (!idRaw || isNaN(id) || id <= 0) {
        this.error.set('El identificador del emprendimiento no es válido.');
        this.cargando.set(false);
        return;
      }

      this.idParam.set(id);
      this.cargarDetalle(id);
    });
  }

  cargarDetalle(id: number): void {
    this.cargando.set(true);
    this.error.set(null);

    forkJoin({
      emprendimiento: this.emprendimientosApi.getEmprendimientoById(id),
      publicaciones: this.emprendimientosApi.getPublicacionesByEmprendimientoId(id),
    })
      .pipe(
        finalize(() => {
          this.cargando.set(false);
        })
      )
      .subscribe({
        next: ({ emprendimiento, publicaciones }) => {
          this.emprendimiento.set(emprendimiento);
          this.publicaciones.set(publicaciones);
          this.publicacionExpandidaId.set(null);

          // HU-17: Registrar visualización deduplicada del perfil sin bloquear la vista
          this.estadisticasService
            .registrarVisualizacionEmprendimiento(id)
            .pipe(catchError(() => EMPTY))
            .subscribe();
        },
        error: (err) => {
          console.error('Error al cargar detalle del emprendimiento:', err);
          if (err.status === 404) {
            this.error.set('El emprendimiento solicitado no existe o no se encuentra publicado.');
          } else {
            this.error.set(
              'No fue posible cargar la información del negocio en este momento. Por favor, intenta de nuevo.'
            );
          }
        },
      });
  }

  reintentar(): void {
    const id = this.idParam();
    if (id) {
      this.cargarDetalle(id);
    } else {
      this.router.navigate(['/catalogo']);
    }
  }

  limpiarNumeroWhatsApp(numero: string | null | undefined): string {
    if (!numero) return '';
    return numero.replace(/\D/g, '');
  }

  urlWhatsApp(numero: string | null | undefined, mensaje: string): string {
    const digitos = this.limpiarNumeroWhatsApp(numero);
    if (!digitos) return '';
    const normalizado =
      digitos.length === 10 && digitos.startsWith('3') ? '57' + digitos : digitos;
    return `https://wa.me/${normalizado}?text=${encodeURIComponent(mensaje)}`;
  }

  urlWhatsAppItem(emp: EmprendimientoDetalle, item: PublicacionCatalogo): string {
    return this.urlWhatsApp(
      emp.whatsapp || emp.telefono,
      `Hola ${emp.nombre}, me interesa "${item.nombre}" que vi en Impulsa Ipiales.`,
    );
  }

  formatearPrecio(precio: number | string | null | undefined): string {
    if (precio === null || precio === undefined || precio === '') {
      return 'Consultar precio';
    }
    const num = Number(precio);
    if (isNaN(num)) {
      return 'Consultar precio';
    }
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(num);
  }

  toggleDetallePublicacion(pub: PublicacionCatalogo): void {
    if (this.publicacionExpandidaId() === pub.id) {
      this.publicacionExpandidaId.set(null);
      return;
    }

    this.publicacionExpandidaId.set(pub.id);

    // HU-17: Registrar visualización deduplicada de producto/servicio al interactuar
    this.estadisticasService
      .registrarVisualizacionProducto(pub.id)
      .pipe(catchError(() => EMPTY))
      .subscribe();
  }

  abrirReporteEmprendimiento(emp: EmprendimientoDetalle): void {
    this.reporteTarget.set({
      idEmprendimiento: emp.id,
      nombre: emp.nombre,
      tipo: 'negocio',
    });
    this.modalReporteAbierto.set(true);
  }

  abrirReportePublicacion(pub: PublicacionCatalogo): void {
    this.reporteTarget.set({
      idProducto: pub.id,
      nombre: pub.nombre,
      tipo: pub.tipo,
    });
    this.modalReporteAbierto.set(true);
  }

  cerrarModalReporte(): void {
    this.modalReporteAbierto.set(false);
    this.reporteTarget.set(null);
  }
}

