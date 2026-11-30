import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import {
    LucideBan,
    LucideCheck,
    LucideClock,
    LucideEyeOff,
    LucideFlag,
    LucidePackage,
    LucideRefreshCw,
    LucideRotateCcw,
    LucideStore,
    LucideTrash,
} from '@lucide/angular';

import { AuthService } from '../../../../core/auth/auth.service';
import { ImagenNegocioComponent } from '../../../../shared/ui/imagen-negocio/imagen-negocio';
import {
    AccionModeracionTipo,
    EmprendimientoModeracion,
    HistorialModeracion,
    ModeracionResumen,
    ModeracionService,
    PublicacionModeracion,
    ReporteModeracion,
} from '../../moderacion.service';

export type PestanaModeracion =
    | 'reportes'
    | 'emprendimientos'
    | 'publicaciones'
    | 'historial';

@Component({
    selector: 'app-bandeja-moderacion-page',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        RouterLink,
        ImagenNegocioComponent,
        LucideBan,
        LucideCheck,
        LucideClock,
        LucideEyeOff,
        LucideFlag,
        LucidePackage,
        LucideRefreshCw,
        LucideRotateCcw,
        LucideStore,
        LucideTrash,
    ],
    templateUrl: './bandeja-moderacion-page.html',
    styleUrl: './bandeja-moderacion-page.css',
})
export class BandejaModeracionPageComponent implements OnInit {
    private readonly moderacionService = inject(ModeracionService);
    readonly authService = inject(AuthService);

    readonly embebido = input(false);
    readonly resumenActualizado = output<ModeracionResumen>();
    readonly pestanaActiva = signal<PestanaModeracion>('reportes');

    readonly resumen = signal<ModeracionResumen>({
        emprendimientosPendientes: 0,
        publicacionesPendientes: 0,
        reportesPendientes: 0,
        reportesEnRevision: 0,
        reportesActivos: 0,
    });

    // Filtros
    readonly filtroReportes = signal<string>('pendiente');
    readonly filtroEmprendimientos = signal<string>('pendiente_revision');
    readonly filtroPublicaciones = signal<string>('pendiente_revision');

    // Listas de datos
    readonly reportes = signal<ReporteModeracion[]>([]);
    readonly emprendimientos = signal<EmprendimientoModeracion[]>([]);
    readonly publicaciones = signal<PublicacionModeracion[]>([]);
    readonly historial = signal<HistorialModeracion[]>([]);

    // Estados de carga y mensajes
    readonly cargandoReportes = signal(false);
    readonly cargandoEmprendimientos = signal(false);
    readonly cargandoPublicaciones = signal(false);
    readonly cargandoHistorial = signal(false);
    readonly cargando = computed(() => {
        switch (this.pestanaActiva()) {
            case 'reportes':
                return this.cargandoReportes();
            case 'emprendimientos':
                return this.cargandoEmprendimientos();
            case 'publicaciones':
                return this.cargandoPublicaciones();
            case 'historial':
                return this.cargandoHistorial();
        }
    });
    readonly procesandoAccion = signal(false);
    readonly mensajeExito = signal<string | null>(null);
    readonly mensajeError = signal<string | null>(null);

    // Campos de texto de auditoría indexados por clave de ítem
    detallesAuditoria: Record<string, string> = {};

    private readonly etiquetasMotivo: Record<string, string> = {
        informacion_enganosa: 'Información engañosa',
        suplantacion: 'Suplantación de identidad o marca',
        spam: 'Spam o contenido repetitivo',
        contenido_ofensivo: 'Contenido ofensivo o inapropiado',
        posible_actividad_ilicita: 'Posible actividad ilícita',
        derechos_de_terceros: 'Infracción de derechos de terceros',
        otro: 'Otro motivo',
    };

    ngOnInit(): void {
        this.recargarTodo();
    }

    cambiarPestana(pestana: PestanaModeracion): void {
        this.limpiarMensajes();
        this.pestanaActiva.set(pestana);

        if (pestana === 'reportes') {
            this.cargarReportes();
        } else if (pestana === 'emprendimientos') {
            this.cargarEmprendimientos();
        } else if (pestana === 'publicaciones') {
            this.cargarPublicaciones();
        } else if (pestana === 'historial') {
            this.cargarHistorial();
        }
    }

    recargarTodo(): void {
        this.cargarResumen();
        this.cargarReportes();
        this.cargarEmprendimientos();
        this.cargarPublicaciones();
        this.cargarHistorial();
    }

    cargarResumen(): void {
        this.moderacionService.obtenerResumen().subscribe({
            next: (res) => {
                this.resumen.set(res.data);
                this.resumenActualizado.emit(res.data);
            },
            error: () => {
                // El error principal se muestra en la lista activa
            },
        });
    }

    cargarReportes(): void {
        this.cargandoReportes.set(true);
        const estado = this.filtroReportes();

        this.moderacionService.listarReportes(estado || undefined).subscribe({
            next: (res) => {
                this.reportes.set(res.data ?? []);
                this.cargandoReportes.set(false);
            },
            error: (err: HttpErrorResponse) => {
                this.cargandoReportes.set(false);
                this.mostrarError(
                    err,
                    'No fue posible cargar la bandeja de reportes.'
                );
            },
        });
    }

    cargarEmprendimientos(): void {
        this.cargandoEmprendimientos.set(true);
        const estado = this.filtroEmprendimientos();

        this.moderacionService.listarEmprendimientos(estado || undefined).subscribe({
            next: (res) => {
                this.emprendimientos.set(res.data ?? []);
                this.cargandoEmprendimientos.set(false);
            },
            error: (err: HttpErrorResponse) => {
                this.cargandoEmprendimientos.set(false);
                this.mostrarError(
                    err,
                    'No fue posible cargar la lista de emprendimientos.'
                );
            },
        });
    }

    cargarPublicaciones(): void {
        this.cargandoPublicaciones.set(true);
        const estado = this.filtroPublicaciones();

        this.moderacionService.listarPublicaciones(estado || undefined).subscribe({
            next: (res) => {
                this.publicaciones.set(res.data ?? []);
                this.cargandoPublicaciones.set(false);
            },
            error: (err: HttpErrorResponse) => {
                this.cargandoPublicaciones.set(false);
                this.mostrarError(
                    err,
                    'No fue posible cargar la lista de publicaciones.'
                );
            },
        });
    }

    cargarHistorial(): void {
        this.cargandoHistorial.set(true);

        this.moderacionService.listarHistorial().subscribe({
            next: (res) => {
                this.historial.set(res.data ?? []);
                this.cargandoHistorial.set(false);
            },
            error: (err: HttpErrorResponse) => {
                this.cargandoHistorial.set(false);
                this.mostrarError(
                    err,
                    'No fue posible cargar el historial de auditoría.'
                );
            },
        });
    }

    actualizarFiltroReportes(nuevoEstado: string): void {
        this.filtroReportes.set(nuevoEstado);
        this.cargarReportes();
    }

    actualizarFiltroEmprendimientos(nuevoEstado: string): void {
        this.filtroEmprendimientos.set(nuevoEstado);
        this.cargarEmprendimientos();
    }

    actualizarFiltroPublicaciones(nuevoEstado: string): void {
        this.filtroPublicaciones.set(nuevoEstado);
        this.cargarPublicaciones();
    }

    obtenerDetalle(clave: string): string {
        return this.detallesAuditoria[clave] ?? '';
    }

    establecerDetalle(clave: string, valor: string): void {
        this.detallesAuditoria[clave] = valor;
    }

    cambiarEstadoReporte(
        reporte: ReporteModeracion,
        nuevoEstado: 'en_revision' | 'resuelto' | 'descartado'
    ): void {
        this.limpiarMensajes();
        this.procesandoAccion.set(true);

        const clave = `rep_${reporte.id_reporte}`;
        const notas = this.obtenerDetalle(clave).trim();

        this.moderacionService
            .cambiarEstadoReporte(reporte.id_reporte, {
                estado: nuevoEstado,
                notas_resolucion: notas || this.notaResolucionPorDefecto(nuevoEstado),
            })
            .subscribe({
                next: (res) => {
                    this.procesandoAccion.set(false);
                    this.detallesAuditoria[clave] = '';
                    this.mensajeExito.set(res.message);
                    this.cargarResumen();
                    this.cargarReportes();
                },
                error: (err: HttpErrorResponse) => {
                    this.procesandoAccion.set(false);
                    this.mostrarError(
                        err,
                        'No fue posible actualizar el estado del reporte.'
                    );
                },
            });
    }

    private notaResolucionPorDefecto(
        estado: 'en_revision' | 'resuelto' | 'descartado'
    ): string {
        switch (estado) {
            case 'resuelto':
                return 'Reporte marcado como resuelto tras revisión administrativa.';
            case 'descartado':
                return 'Reporte descartado tras revisión administrativa.';
            case 'en_revision':
                return 'Reporte en revisión por administración.';
        }
    }

    ejecutarAccionDesdeReporte(
        reporte: ReporteModeracion,
        accion: AccionModeracionTipo
    ): void {
        this.limpiarMensajes();
        this.procesandoAccion.set(true);

        const clave = `rep_${reporte.id_reporte}`;
        const detalle =
            this.obtenerDetalle(clave).trim() ||
            (accion === 'restablecer'
                ? `Contenido restablecido al catálogo tras revisión del reporte #${reporte.id_reporte}.`
                : `Acción '${accion}' aplicada a partir del reporte #${reporte.id_reporte}.`);

        this.moderacionService
            .registrarAccion({
                tipoObjetivo: reporte.tipo_objetivo,
                idObjetivo: reporte.id_objetivo,
                accion,
                detalle,
                idReporte: reporte.id_reporte,
            })
            .subscribe({
                next: (res) => {
                    this.procesandoAccion.set(false);
                    this.detallesAuditoria[clave] = '';
                    this.mensajeExito.set(res.message);
                    this.recargarTodo();
                },
                error: (err: HttpErrorResponse) => {
                    this.procesandoAccion.set(false);
                    this.mostrarError(
                        err,
                        'No fue posible ejecutar la acción sobre el elemento reportado.'
                    );
                },
            });
    }

    moderarEmprendimiento(
        emp: EmprendimientoModeracion,
        accion: AccionModeracionTipo
    ): void {
        this.limpiarMensajes();
        this.procesandoAccion.set(true);

        const clave = `emp_${emp.id_emprendimiento}`;
        const detalle =
            this.obtenerDetalle(clave).trim() ||
            `Decisión administrativa '${accion}' sobre emprendimiento '${emp.nombre}'.`;

        this.moderacionService
            .registrarAccion({
                tipoObjetivo: 'emprendimiento',
                idObjetivo: emp.id_emprendimiento,
                accion,
                detalle,
            })
            .subscribe({
                next: (res) => {
                    this.procesandoAccion.set(false);
                    this.detallesAuditoria[clave] = '';
                    this.mensajeExito.set(res.message);
                    this.cargarResumen();
                    this.cargarEmprendimientos();
                    this.cargarHistorial();
                },
                error: (err: HttpErrorResponse) => {
                    this.procesandoAccion.set(false);
                    this.mostrarError(
                        err,
                        'No fue posible moderar el emprendimiento.'
                    );
                },
            });
    }

    moderarPublicacion(
        pub: PublicacionModeracion,
        accion: AccionModeracionTipo
    ): void {
        this.limpiarMensajes();
        this.procesandoAccion.set(true);

        const clave = `pub_${pub.id_producto}`;
        const detalle =
            this.obtenerDetalle(clave).trim() ||
            `Decisión administrativa '${accion}' sobre publicación '${pub.nombre}'.`;

        this.moderacionService
            .registrarAccion({
                tipoObjetivo: 'producto',
                idObjetivo: pub.id_producto,
                accion,
                detalle,
            })
            .subscribe({
                next: (res) => {
                    this.procesandoAccion.set(false);
                    this.detallesAuditoria[clave] = '';
                    this.mensajeExito.set(res.message);
                    this.cargarResumen();
                    this.cargarPublicaciones();
                    this.cargarHistorial();
                },
                error: (err: HttpErrorResponse) => {
                    this.procesandoAccion.set(false);
                    this.mostrarError(
                        err,
                        'No fue posible moderar la publicación.'
                    );
                },
            });
    }

    formatearMotivo(motivo: string): string {
        return this.etiquetasMotivo[motivo] || motivo;
    }

    formatearEstado(estado: string): string {
        switch (estado) {
            case 'pendiente_revision':
                return 'Pendiente de revisión';
            case 'en_revision':
                return 'En revisión';
            case 'publicado':
                return 'Publicado';
            case 'rechazado':
                return 'Rechazado';
            case 'oculto':
                return 'Oculto';
            case 'retirado':
                return 'Retirado';
            case 'pendiente':
                return 'Pendiente';
            case 'resuelto':
                return 'Resuelto';
            case 'descartado':
                return 'Descartado';
            case 'borrador':
                return 'Borrador';
            default:
                return estado;
        }
    }

    private limpiarMensajes(): void {
        this.mensajeExito.set(null);
        this.mensajeError.set(null);
    }

    private mostrarError(err: HttpErrorResponse, respaldo: string): void {
        this.mensajeError.set(err.error?.message ?? respaldo);
    }
}

