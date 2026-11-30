import { Component, DestroyRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
    AbstractControl,
    FormBuilder,
    ReactiveFormsModule,
    ValidationErrors,
    Validators,
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
    LucideArrowRight,
    LucideChartColumn,
    LucideCircle,
    LucideCircleCheck,
    LucideClipboardCheck,
    LucideClipboardList,
    LucideCopy,
    LucideExternalLink,
    LucideEye,
    LucideFileText,
    LucideInfo,
    LucideLayoutDashboard,
    LucideLightbulb,
    LucideLogOut,
    LucideMenu,
    LucidePackage,
    LucidePencil,
    LucidePlus,
    LucideRefreshCw,
    LucideShieldCheck,
    LucideSprout,
    LucideStore,
    LucideTrash,
    LucideTriangleExclamationPoint,
    LucideX,
} from '@lucide/angular';

import { AuthService } from '../../../../core/auth/auth.service';
import { MfaConfiguracionData } from '../../../auth/models/auth.model';
import {
    PoliticaPublicacion,
    PoliticasService,
} from '../../data-access/politicas.service';
import { EmprendimientosService } from '../../../emprendimientos/data-access/emprendimientos.service';
import { CategoriasApiService } from '../../../catalog/data-access/categorias-api.service';
import { PublicacionesService } from '../../../publicaciones/data-access/publicaciones.service';
import {
    Emprendimiento,
    RegistrarEmprendimientoDto,
} from '../../../emprendimientos/models/emprendimiento.model';
import { Publicacion } from '../../../publicaciones/models/publicacion.model';
import { Categoria } from '../../../catalog/models/categoria.model';
import { EstadisticasService } from '../../../estadisticas/data-access/estadisticas.service';
import { EstadisticasMiNegocio } from '../../../estadisticas/models/estadisticas.model';
import { ImagenNegocioComponent } from '../../../../shared/ui/imagen-negocio/imagen-negocio';
import { MAX_IMAGENES_PUBLICACION, validarImagen } from '../../../../shared/utils/form-data';
import { BandejaModeracionPageComponent } from '../../../moderacion/pages/bandeja-moderacion-page/bandeja-moderacion-page';
import { ModeracionResumen, ModeracionService } from '../../../moderacion/moderacion.service';

interface SlotImagenPublicacion {
    id: string;
    url: string;
    existente: boolean;
    archivo?: File;
}

function precioValidoValidator(control: AbstractControl): ValidationErrors | null {
    if (control.value === null || control.value === undefined || control.value === '') {
        return null;
    }
    const strVal = control.value.toString().replace(/\./g, '').replace(/,/g, '').trim();
    const num = Number(strVal);
    if (Number.isNaN(num) || num < 0) {
        return { precioInvalido: true };
    }
    return null;
}

function noSoloEspaciosValidator(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    return typeof control.value === 'string' && control.value.trim().length === 0
        ? { soloEspacios: true }
        : null;
}

function telefonoFormatoValidator(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const val = typeof control.value === 'string' ? control.value.trim() : '';
    if (!val) return null;
    const digitos = val.replace(/\D/g, '');
    const regexFormato = /^\+?[\d\s\-()]{7,20}$/;
    if (!regexFormato.test(val) || digitos.length < 7 || digitos.length > 15) {
        return { telefonoInvalido: true };
    }
    return null;
}

function urlHttpValidator(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const val = typeof control.value === 'string' ? control.value.trim() : '';
    if (!val) return null;
    return /^https?:\/\/.+/i.test(val) ? null : { urlInvalida: true };
}

function alMenosUnContactoValidator(group: AbstractControl): ValidationErrors | null {
    const tel = group.get('telefono_contacto')?.value?.trim();
    const ws = group.get('whatsapp')?.value?.trim();
    const correo = group.get('correo_contacto')?.value?.trim();

    if (!tel && !ws && !correo) {
        return { contactoRequerido: true };
    }
    return null;
}

export type PestanaPanel =
    | 'resumen'
    | 'emprendimiento'
    | 'catalogo'
    | 'estadisticas'
    | 'moderacion'
    | 'seguridad';

@Component({
    selector: 'app-panel-page',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        RouterLink,
        ImagenNegocioComponent,
        BandejaModeracionPageComponent,
        LucideArrowRight,
        LucideChartColumn,
        LucideCircle,
        LucideCircleCheck,
        LucideClipboardCheck,
        LucideClipboardList,
        LucideCopy,
        LucideExternalLink,
        LucideEye,
        LucideFileText,
        LucideInfo,
        LucideLayoutDashboard,
        LucideLightbulb,
        LucideLogOut,
        LucideMenu,
        LucidePackage,
        LucidePencil,
        LucidePlus,
        LucideRefreshCw,
        LucideShieldCheck,
        LucideSprout,
        LucideStore,
        LucideTrash,
        LucideTriangleExclamationPoint,
        LucideX,
    ],
    templateUrl: './panel-page.html',
    styleUrl: './panel-page.css',
})
export class PanelPageComponent implements OnInit {
    private readonly fb = inject(FormBuilder);
    private readonly route = inject(ActivatedRoute);
    private readonly destroyRef = inject(DestroyRef);
    private readonly politicasService = inject(PoliticasService);
    private readonly emprendimientosService = inject(EmprendimientosService);
    private readonly categoriasApiService = inject(CategoriasApiService);
    private readonly publicacionesService = inject(PublicacionesService);
    private readonly estadisticasService = inject(EstadisticasService);
    private readonly moderacionService = inject(ModeracionService);
    readonly authService = inject(AuthService);

    @ViewChild(BandejaModeracionPageComponent)
    private bandejaModeracion?: BandejaModeracionPageComponent;

    readonly cerrandoSesion = signal(false);
    readonly usuario = this.authService.usuario;
    readonly resumenModeracion = signal<ModeracionResumen | null>(null);

    // Navegación del Dashboard (Sidebar y pestañas)
    readonly pestanaActiva = signal<PestanaPanel>('resumen');
    readonly sidebarAbierto = signal(false);

    readonly inicialesUsuario = computed(() => {
        const nombre = this.usuario()?.nombre?.trim() ?? '';
        if (!nombre) return 'II';
        const partes = nombre.split(/\s+/).filter(Boolean);
        if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
        return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
    });

    readonly progresoPerfil = computed(() => {
        const cuenta = !!this.usuario();
        const emp = this.emprendimiento();
        const tieneEmprendimiento = !!emp;
        const detallesCompletos = Boolean(emp?.descripcion?.trim() && emp?.imagen_url);
        const tienePublicacion = this.publicaciones().length > 0;

        let porcentaje = 0;
        if (cuenta) porcentaje += 25;
        if (tieneEmprendimiento) porcentaje += 25;
        if (detallesCompletos) porcentaje += 25;
        if (tienePublicacion) porcentaje += 25;

        return {
            porcentaje,
            hitos: {
                cuenta,
                emprendimiento: tieneEmprendimiento,
                detallesCompletos,
                publicacion: tienePublicacion,
            },
        };
    });

    // Estados para aceptación de políticas de publicación (HU-14)
    // El administrador no está sujeto a políticas de publicación
    readonly cargandoPolitica = signal(this.authService.usuario()?.rol !== 'administrador');
    readonly politicaAceptada = signal(this.authService.usuario()?.rol === 'administrador');
    readonly politicaVigente = signal<PoliticaPublicacion | null>(null);
    readonly aceptandoPolitica = signal(false);
    readonly errorPolitica = signal<string | null>(null);

    // Estados para la gestión de MFA (HU-13)
    readonly configurandoMfa = signal(false);
    readonly desactivandoMfa = signal(false);
    readonly cargandoMfa = signal(false);
    readonly datosConfigMfa = signal<MfaConfiguracionData | null>(null);
    readonly mensajeExitoMfa = signal<string | null>(null);
    readonly errorMfa = signal<string | null>(null);
    readonly codigoCopiado = signal(false);

    // Estados para HU-03 (Registrar) y HU-04 (Editar) emprendimiento
    readonly cargandoEmprendimiento = signal(false);
    readonly emprendimiento = signal<Emprendimiento | null>(null);
    readonly mostrarFormEmprendimiento = signal(false);
    readonly modoEdicion = signal(false);
    readonly guardandoEmprendimiento = signal(false);
    readonly errorEmprendimiento = signal<string | null>(null);
    readonly mensajeExitoEmprendimiento = signal<string | null>(null);
    readonly categorias = signal<Categoria[]>([]);

    // Estados para HU-05 y HU-06: Publicaciones (Catálogo)
    readonly publicaciones = signal<Publicacion[]>([]);
    readonly cargandoPublicaciones = signal(false);
    readonly mostrarFormPublicacion = signal(false);
    readonly modoEdicionPublicacion = signal(false);
    readonly idPublicacionSeleccionada = signal<number | null>(null);
    readonly guardandoPublicacion = signal(false);
    readonly errorPublicacion = signal<string | null>(null);
    readonly mensajeExitoPublicacion = signal<string | null>(null);
    readonly categoriasPublicaciones = signal<Categoria[]>([]);

    // Imagen del emprendimiento (selección, vista previa y valor actual en edición)
    readonly imagenEmprendimientoArchivo = signal<File | null>(null);
    private readonly imagenEmprendimientoBlob = signal<string | null>(null);
    readonly imagenEmprendimientoActual = signal<string | null>(null);
    readonly errorImagenEmprendimiento = signal<string | null>(null);
    readonly previewImagenEmprendimiento = computed(
        () => this.imagenEmprendimientoBlob() ?? this.imagenEmprendimientoActual()
    );

    // Galería de la publicación (hasta 4 imágenes: existentes + nuevas)
    readonly maxImagenesPublicacion = MAX_IMAGENES_PUBLICACION;
    readonly galeriaPublicacion = signal<SlotImagenPublicacion[]>([]);
    readonly errorImagenPublicacion = signal<string | null>(null);
    private contadorSlotGaleria = 0;

    // Estados para HU-18: Tablero de estadísticas del emprendedor
    readonly cargandoEstadisticas = signal(false);
    readonly estadisticas = signal<EstadisticasMiNegocio | null>(null);
    readonly errorEstadisticas = signal<string | null>(null);

    readonly formActivar = this.fb.nonNullable.group({
        codigo: ['', [Validators.required]],
    });

    readonly formDesactivar = this.fb.nonNullable.group({
        password: ['', [Validators.required]],
        codigo: ['', [Validators.required]],
    });

    // Formulario de publicación de producto/servicio (HU-05 / HU-06)
    readonly formPublicacion = this.fb.group({
        tipo: ['producto' as 'producto' | 'servicio', [Validators.required]],
        nombre: [
            '',
            [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
                noSoloEspaciosValidator,
            ],
        ],
        descripcion: [''],
        precio: ['' as string | null, [precioValidoValidator]],
        id_categoria_publicacion: [null as number | null],
    });

    // Formulario de emprendimiento (HU-03 / HU-04 / HU-11)
    readonly formEmprendimiento = this.fb.group({
        nombre: [
            '',
            [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
                noSoloEspaciosValidator,
            ],
        ],
        descripcion: [
            '',
            [
                Validators.required,
                Validators.minLength(3),
                noSoloEspaciosValidator,
            ],
        ],
        id_categoria_emprendimiento: [
            null as number | null,
            [Validators.required],
        ],
        telefono_contacto: [
            '',
            [telefonoFormatoValidator],
        ],
        correo_contacto: [
            '',
            [Validators.email],
        ],
        whatsapp: [
            '',
            [telefonoFormatoValidator],
        ],
        instagram_url: [
            '',
            [urlHttpValidator],
        ],
        facebook_url: [
            '',
            [urlHttpValidator],
        ],
        sitio_web_url: [
            '',
            [urlHttpValidator],
        ],
    }, { validators: [alMenosUnContactoValidator] });

    constructor() {
        this.destroyRef.onDestroy(() => {
            this.revocarUrl(this.imagenEmprendimientoBlob());
            this.revocarBlobsGaleriaPublicacion();
        });
    }

    ngOnInit(): void {
        this.route.queryParamMap
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((params) => {
                if (
                    params.get('seccion') === 'moderacion' &&
                    this.usuario()?.rol === 'administrador'
                ) {
                    this.pestanaActiva.set('moderacion');
                }
            });

        if (this.usuario()?.rol === 'administrador') {
            this.politicaAceptada.set(true);
            this.cargandoPolitica.set(false);
            this.cargarResumenModeracion();
        } else {
            this.verificarEstadoPolitica();
        }

        this.authService.obtenerPerfil().subscribe({
            next: (res) => {
                if (res?.data?.rol === 'administrador') {
                    this.politicaAceptada.set(true);
                    this.cargandoPolitica.set(false);
                    this.cargarResumenModeracion();
                    if (this.route.snapshot.queryParamMap.get('seccion') === 'moderacion') {
                        this.pestanaActiva.set('moderacion');
                    }
                } else if (!this.politicaAceptada()) {
                    this.verificarEstadoPolitica();
                } else {
                    // Política ya aceptada (emprendedor): cargar emprendimiento directamente
                    this.cargarEmprendimiento();
                }
            },
            error: (err) => {
                if (err?.status === 401 || err?.status === 403) {
                    this.authService.limpiarSesion();
                }
            },
        });
    }

    // ─── HU-03 / HU-04: Gestión de Emprendimiento ───────────────────────────────

    cargarEmprendimiento(): void {
        if (this.usuario()?.rol !== 'emprendedor') return;
        if (this.cargandoEmprendimiento()) return;

        this.cargandoEmprendimiento.set(true);
        this.errorEmprendimiento.set(null);

        this.emprendimientosService.obtenerMiPerfil().subscribe({
            next: (res) => {
                this.cargandoEmprendimiento.set(false);
                this.emprendimiento.set(res.data);
                this.mostrarFormEmprendimiento.set(false);
                this.modoEdicion.set(false);
                this.cargarPublicaciones();
                this.cargarEstadisticas();
            },
            error: (err: HttpErrorResponse) => {
                this.cargandoEmprendimiento.set(false);
                if (err.status === 404) {
                    // Sin emprendimiento registrado → mostrar formulario de registro
                    this.emprendimiento.set(null);
                    this.mostrarFormEmprendimiento.set(true);
                    this.modoEdicion.set(false);
                    this.cargarCategorias();
                } else {
                    this.errorEmprendimiento.set(
                        err.error?.message ?? 'No fue posible cargar la información de tu emprendimiento.'
                    );
                }
            },
        });
    }

    private cargarCategorias(): void {
        this.categoriasApiService.listarCategoriasEmprendimientos().subscribe({
            next: (cats) => this.categorias.set(cats),
            error: () => this.categorias.set([]),
        });
    }

    // ─── HU-18: Tablero de estadísticas del emprendedor ────────────────────────

    cargarEstadisticas(): void {
        if (this.usuario()?.rol !== 'emprendedor') return;
        if (!this.emprendimiento() || this.cargandoEstadisticas()) return;

        this.cargandoEstadisticas.set(true);
        this.errorEstadisticas.set(null);

        this.estadisticasService.obtenerEstadisticasMiNegocio().subscribe({
            next: (res) => {
                this.cargandoEstadisticas.set(false);
                this.estadisticas.set(res.data);
            },
            error: (err: HttpErrorResponse) => {
                this.cargandoEstadisticas.set(false);
                if (err.status === 404) {
                    this.estadisticas.set(null);
                    return;
                }
                this.errorEstadisticas.set(
                    err.error?.message ?? 'No fue posible cargar las estadísticas del negocio.'
                );
            },
        });
    }

    // ─── Imágenes: selección, validación y vista previa ───────────────────────

    private revocarUrl(url: string | null): void {
        if (url) {
            URL.revokeObjectURL(url);
        }
    }

    onImagenEmprendimientoChange(event: Event): void {
        const input = event.target as HTMLInputElement;
        const archivo = input.files?.[0] ?? null;

        this.revocarUrl(this.imagenEmprendimientoBlob());
        this.imagenEmprendimientoBlob.set(null);
        this.imagenEmprendimientoArchivo.set(null);
        this.errorImagenEmprendimiento.set(null);

        if (!archivo) return;

        const error = validarImagen(archivo);
        if (error) {
            input.value = '';
            this.errorImagenEmprendimiento.set(error);
            return;
        }

        this.imagenEmprendimientoArchivo.set(archivo);
        this.imagenEmprendimientoBlob.set(URL.createObjectURL(archivo));
    }

    limpiarImagenEmprendimiento(input?: HTMLInputElement): void {
        if (input) input.value = '';
        this.revocarUrl(this.imagenEmprendimientoBlob());
        this.imagenEmprendimientoBlob.set(null);
        this.imagenEmprendimientoArchivo.set(null);
        this.errorImagenEmprendimiento.set(null);
    }

    onImagenesPublicacionChange(event: Event): void {
        const input = event.target as HTMLInputElement;
        const archivos = Array.from(input.files ?? []);
        input.value = '';
        this.errorImagenPublicacion.set(null);

        if (archivos.length === 0) return;

        const actuales = this.galeriaPublicacion();
        const disponibles = this.maxImagenesPublicacion - actuales.length;

        if (disponibles <= 0) {
            this.errorImagenPublicacion.set(
                `Ya alcanzaste el máximo de ${this.maxImagenesPublicacion} imágenes por publicación.`
            );
            return;
        }

        const nuevosSlots: SlotImagenPublicacion[] = [];
        let primerError: string | null = null;

        for (const archivo of archivos) {
            if (nuevosSlots.length >= disponibles) {
                primerError = `Solo puedes subir hasta ${this.maxImagenesPublicacion} imágenes en total por publicación.`;
                break;
            }
            const err = validarImagen(archivo);
            if (err) {
                primerError = err;
                continue;
            }
            this.contadorSlotGaleria += 1;
            nuevosSlots.push({
                id: `new_${this.contadorSlotGaleria}`,
                url: URL.createObjectURL(archivo),
                existente: false,
                archivo,
            });
        }

        if (nuevosSlots.length > 0) {
            this.galeriaPublicacion.set([...actuales, ...nuevosSlots]);
        }
        if (primerError) {
            this.errorImagenPublicacion.set(primerError);
        }
    }

    quitarSlotPublicacion(slotId: string): void {
        this.errorImagenPublicacion.set(null);
        const actual = this.galeriaPublicacion();
        const objetivo = actual.find((s) => s.id === slotId);
        if (objetivo && !objetivo.existente) {
            this.revocarUrl(objetivo.url);
        }
        this.galeriaPublicacion.set(actual.filter((s) => s.id !== slotId));
    }

    limpiarGaleriaPublicacion(input?: HTMLInputElement): void {
        if (input) input.value = '';
        this.revocarBlobsGaleriaPublicacion();
        this.galeriaPublicacion.set([]);
        this.errorImagenPublicacion.set(null);
    }

    private revocarBlobsGaleriaPublicacion(): void {
        for (const slot of this.galeriaPublicacion()) {
            if (!slot.existente) {
                this.revocarUrl(slot.url);
            }
        }
    }

    iniciarEdicion(): void {        const emp = this.emprendimiento();
        if (!emp) return;

        this.cargarCategorias();
        this.formEmprendimiento.patchValue({
            nombre:                      emp.nombre,
            descripcion:                 emp.descripcion ?? '',
            id_categoria_emprendimiento: emp.id_categoria_emprendimiento,
            telefono_contacto:           emp.telefono ?? '',
            correo_contacto:             emp.correo_contacto ?? '',
            whatsapp:                    emp.whatsapp ?? '',
            instagram_url:               emp.instagram_url ?? '',
            facebook_url:                emp.facebook_url ?? '',
            sitio_web_url:               emp.sitio_web_url ?? '',
        });
        this.formEmprendimiento.markAsPristine();
        this.formEmprendimiento.markAsUntouched();
        this.errorEmprendimiento.set(null);
        this.mensajeExitoEmprendimiento.set(null);
        this.limpiarImagenEmprendimiento();
        this.imagenEmprendimientoActual.set(emp.imagen_url ?? null);
        this.modoEdicion.set(true);
    }

    cancelarEdicion(): void {
        this.modoEdicion.set(false);
        this.formEmprendimiento.reset();
        this.errorEmprendimiento.set(null);
        this.limpiarImagenEmprendimiento();
        this.imagenEmprendimientoActual.set(null);
    }

    cancelarFormEmprendimiento(): void {
        this.mostrarFormEmprendimiento.set(false);
        this.formEmprendimiento.reset();
        this.errorEmprendimiento.set(null);
        this.limpiarImagenEmprendimiento();
        this.imagenEmprendimientoActual.set(null);
    }

    guardarEmprendimiento(): void {
        if (this.formEmprendimiento.invalid) {
            this.formEmprendimiento.markAllAsTouched();
            return;
        }

        this.guardandoEmprendimiento.set(true);
        this.errorEmprendimiento.set(null);
        this.mensajeExitoEmprendimiento.set(null);

        const v = this.formEmprendimiento.getRawValue();
        const payload: RegistrarEmprendimientoDto = {
            nombre:                      v.nombre?.trim() ?? '',
            descripcion:                 v.descripcion?.trim() || undefined,
            id_categoria_emprendimiento: v.id_categoria_emprendimiento ? Number(v.id_categoria_emprendimiento) : null,
            telefono_contacto:           v.telefono_contacto?.trim() || undefined,
            correo_contacto:             v.correo_contacto?.trim() || undefined,
            enlaces_redes: {
                whatsapp:      v.whatsapp?.trim()      || undefined,
                instagram_url: v.instagram_url?.trim() || undefined,
                facebook_url:  v.facebook_url?.trim()  || undefined,
                sitio_web_url: v.sitio_web_url?.trim() || undefined,
            },
        };

        if (this.modoEdicion()) {
            this.emprendimientosService.actualizar(payload, this.imagenEmprendimientoArchivo()).subscribe({
                next: (res) => {
                    this.guardandoEmprendimiento.set(false);
                    this.mensajeExitoEmprendimiento.set(res.message);
                    this.modoEdicion.set(false);
                    this.formEmprendimiento.reset();
                    this.limpiarImagenEmprendimiento();
                    this.imagenEmprendimientoActual.set(null);
                    // Recarga la vista para mostrar los datos actualizados y el estado 'pendiente_revision'
                    this.cargarEmprendimiento();
                },
                error: (err: HttpErrorResponse) => {
                    this.guardandoEmprendimiento.set(false);
                    this.errorEmprendimiento.set(
                        err.error?.message ?? 'No fue posible actualizar el emprendimiento. Intente de nuevo.'
                    );
                },
            });
        } else {
            this.emprendimientosService.registrar(payload, this.imagenEmprendimientoArchivo()).subscribe({
                next: (res) => {
                    this.guardandoEmprendimiento.set(false);
                    this.mensajeExitoEmprendimiento.set(res.message);
                    this.mostrarFormEmprendimiento.set(false);
                    this.formEmprendimiento.reset();
                    this.limpiarImagenEmprendimiento();
                    // Recarga la vista para mostrar la tarjeta del negocio creado
                    this.cargarEmprendimiento();
                },
                error: (err: HttpErrorResponse) => {
                    this.guardandoEmprendimiento.set(false);
                    this.errorEmprendimiento.set(
                        err.error?.message ?? 'No fue posible registrar el emprendimiento. Intente de nuevo.'
                    );
                },
            });
        }
    }

    etiquetaEstado(estado: string): string {
        const etiquetas: Record<string, string> = {
            pendiente_revision: 'En revisión',
            publicado:          'Publicado',
            rechazado:          'Rechazado',
            oculto:             'Oculto',
            borrador:           'Borrador',
            retirado:           'Retirado',
        };
        return etiquetas[estado] ?? estado;
    }

    // ─── HU-05 & HU-06: Gestión de Catálogo y Publicaciones ─────────────────────

    onPrecioInput(event: Event): void {
        const input = event.target as HTMLInputElement;
        const valorLimpio = input.value.replace(/\D/g, '');
        if (!valorLimpio) {
            this.formPublicacion.controls.precio.setValue('', { emitEvent: false });
            input.value = '';
            return;
        }
        const numero = parseInt(valorLimpio, 10);
        const formateado = numero.toLocaleString('es-CO');
        this.formPublicacion.controls.precio.setValue(formateado, { emitEvent: false });
        input.value = formateado;
    }

    cargarPublicaciones(): void {
        const emp = this.emprendimiento();
        if (!emp) return;

        this.cargandoPublicaciones.set(true);
        this.publicacionesService.listarMisPublicaciones().subscribe({
            next: (res) => {
                this.cargandoPublicaciones.set(false);
                this.publicaciones.set(res.data ?? []);
            },
            error: () => {
                this.cargandoPublicaciones.set(false);
            },
        });
    }

    cargarCategoriasPublicaciones(): void {
        if (this.categoriasPublicaciones().length > 0) return;

        this.categoriasApiService.listarCategoriasPublicaciones().subscribe({
            next: (cats) => this.categoriasPublicaciones.set(cats),
            error: () => this.categoriasPublicaciones.set([]),
        });
    }

    abrirFormPublicacion(): void {
        this.errorPublicacion.set(null);
        this.mensajeExitoPublicacion.set(null);
        this.modoEdicionPublicacion.set(false);
        this.idPublicacionSeleccionada.set(null);
        this.formPublicacion.reset({
            tipo: 'producto',
            nombre: '',
            descripcion: '',
            precio: '',
            id_categoria_publicacion: null,
        });
        this.formPublicacion.markAsPristine();
        this.formPublicacion.markAsUntouched();
        this.limpiarGaleriaPublicacion();
        this.cargarCategoriasPublicaciones();
        this.mostrarFormPublicacion.set(true);
    }

    iniciarEdicionPublicacion(pub: Publicacion): void {
        this.cargarCategoriasPublicaciones();
        this.idPublicacionSeleccionada.set(pub.id_producto);
        this.modoEdicionPublicacion.set(true);
        this.mostrarFormPublicacion.set(true);
        this.errorPublicacion.set(null);
        this.mensajeExitoPublicacion.set(null);
        this.limpiarGaleriaPublicacion();

        const existentes: SlotImagenPublicacion[] = [];
        if (pub.imagenes && pub.imagenes.length > 0) {
            for (const img of pub.imagenes.slice(0, this.maxImagenesPublicacion)) {
                this.contadorSlotGaleria += 1;
                existentes.push({
                    id: `ext_${img.id_imagen}_${this.contadorSlotGaleria}`,
                    url: img.url_imagen,
                    existente: true,
                });
            }
        } else if (pub.imagen_url) {
            this.contadorSlotGaleria += 1;
            existentes.push({
                id: `ext_legacy_${this.contadorSlotGaleria}`,
                url: pub.imagen_url,
                existente: true,
            });
        }
        this.galeriaPublicacion.set(existentes);

        const precioFormateado = pub.precio !== null && pub.precio !== undefined
            ? Number(pub.precio).toLocaleString('es-CO')
            : '';

        this.formPublicacion.patchValue({
            tipo: pub.tipo,
            nombre: pub.nombre,
            descripcion: pub.descripcion ?? '',
            precio: precioFormateado,
            id_categoria_publicacion: pub.id_categoria_publicacion,
        });
        this.formPublicacion.markAsPristine();
        this.formPublicacion.markAsUntouched();
    }

    cancelarFormPublicacion(): void {
        this.mostrarFormPublicacion.set(false);
        this.modoEdicionPublicacion.set(false);
        this.idPublicacionSeleccionada.set(null);
        this.formPublicacion.reset({
            tipo: 'producto',
            nombre: '',
            descripcion: '',
            precio: '',
            id_categoria_publicacion: null,
        });
        this.errorPublicacion.set(null);
        this.limpiarGaleriaPublicacion();
    }

    guardarPublicacion(): void {
        if (this.formPublicacion.invalid) {
            this.formPublicacion.markAllAsTouched();
            return;
        }

        this.guardandoPublicacion.set(true);
        this.errorPublicacion.set(null);
        this.mensajeExitoPublicacion.set(null);

        const v = this.formPublicacion.getRawValue();
        const precioLimpioStr = v.precio
            ? v.precio.toString().replace(/\./g, '').replace(/,/g, '').trim()
            : '';
        const precio = precioLimpioStr !== '' ? Number(precioLimpioStr) : null;

        const payload = {
            tipo: (v.tipo ?? 'producto') as 'producto' | 'servicio',
            nombre: v.nombre?.trim() ?? '',
            descripcion: v.descripcion?.trim() || null,
            precio,
            id_categoria_publicacion: v.id_categoria_publicacion
                ? Number(v.id_categoria_publicacion)
                : null,
        };

        const slots = this.galeriaPublicacion();
        const archivosNuevos = slots
            .filter((s): s is SlotImagenPublicacion & { archivo: File } => !s.existente && !!s.archivo)
            .map((s) => s.archivo);

        if (this.modoEdicionPublicacion()) {
            const idPub = this.idPublicacionSeleccionada();
            if (!idPub) {
                this.guardandoPublicacion.set(false);
                return;
            }

            const urlsConservadas = slots.filter((s) => s.existente).map((s) => s.url);

            this.publicacionesService
                .actualizar(idPub, payload, archivosNuevos, urlsConservadas)
                .subscribe({
                    next: () => {
                        this.guardandoPublicacion.set(false);
                        this.mensajeExitoPublicacion.set('Publicación actualizada y enviada a revisión.');
                        this.cancelarFormPublicacion();
                        this.cargarPublicaciones();
                    },
                    error: (err: HttpErrorResponse) => {
                        this.guardandoPublicacion.set(false);
                        this.errorPublicacion.set(
                            err.error?.message ?? 'No fue posible actualizar la publicación. Intente de nuevo.'
                        );
                    },
                });
        } else {
            this.publicacionesService.crear(payload, archivosNuevos).subscribe({
                next: () => {
                    this.guardandoPublicacion.set(false);
                    this.mensajeExitoPublicacion.set('La publicación ha sido enviada a revisión.');
                    this.cancelarFormPublicacion();
                    this.cargarPublicaciones();
                },
                error: (err: HttpErrorResponse) => {
                    this.guardandoPublicacion.set(false);
                    this.errorPublicacion.set(
                        err.error?.message ?? 'No fue posible registrar la publicación. Intente de nuevo.'
                    );
                },
            });
        }
    }

    retirarPublicacion(pub: Publicacion): void {
        const confirmacion = window.confirm(
            '¿Estás seguro de que deseas retirar esta publicación? Dejará de ser visible públicamente.'
        );
        if (!confirmacion) return;

        this.errorPublicacion.set(null);
        this.mensajeExitoPublicacion.set(null);

        this.publicacionesService.retirar(pub.id_producto).subscribe({
            next: (res) => {
                this.mensajeExitoPublicacion.set(res.message || 'Publicación retirada correctamente.');
                this.cargarPublicaciones();
            },
            error: (err: HttpErrorResponse) => {
                this.errorPublicacion.set(
                    err.error?.message ?? 'No fue posible retirar la publicación. Intente de nuevo.'
                );
            },
        });
    }

    // ─── HU-14: Políticas de Publicación ───────────────────────────────────────

    verificarEstadoPolitica(): void {
        // HU-14 aplica exclusivamente a emprendedores que gestionan contenido
        if (this.usuario()?.rol === 'administrador') {
            this.politicaAceptada.set(true);
            this.cargandoPolitica.set(false);
            return;
        }

        this.cargandoPolitica.set(true);
        this.errorPolitica.set(null);

        this.politicasService.obtenerEstadoAceptacion().subscribe({
            next: (res) => {
                if (res.data.aceptada) {
                    this.politicaAceptada.set(true);
                    this.cargandoPolitica.set(false);
                    // Una vez verificado que aceptó la política, cargar el emprendimiento
                    this.cargarEmprendimiento();
                    return;
                }

                this.politicaAceptada.set(false);
                this.cargarPoliticaVigente();
            },
            error: (err: HttpErrorResponse) => {
                this.cargandoPolitica.set(false);
                this.errorPolitica.set(
                    err.error?.message ??
                    'No fue posible verificar el estado de aceptación de las políticas.'
                );
            },
        });
    }

    private cargarPoliticaVigente(): void {
        this.politicasService.obtenerVigente().subscribe({
            next: (res) => {
                this.politicaVigente.set(res.data);
                this.cargandoPolitica.set(false);
            },
            error: (err: HttpErrorResponse) => {
                this.cargandoPolitica.set(false);
                this.errorPolitica.set(
                    err.error?.message ??
                    'No fue posible obtener la política de publicación vigente.'
                );
            },
        });
    }

    aceptarPolitica(): void {
        const politica = this.politicaVigente();
        this.aceptandoPolitica.set(true);
        this.errorPolitica.set(null);

        this.politicasService.aceptarPolitica(politica?.id_politica).subscribe({
            next: () => {
                this.aceptandoPolitica.set(false);
                this.politicaAceptada.set(true);
                // HU-03: una vez aceptada la política, cargar el emprendimiento
                this.cargarEmprendimiento();
            },
            error: (err: HttpErrorResponse) => {
                this.aceptandoPolitica.set(false);
                this.errorPolitica.set(
                    err.error?.message ??
                    'No fue posible registrar la aceptación de la política. Intente de nuevo.'
                );
            },
        });
    }

    // ─── Navegación visual del Dashboard ───────────────────────────────────────

    cambiarPestana(pestana: PestanaPanel): void {
        const yaActiva = this.pestanaActiva() === pestana;
        this.pestanaActiva.set(pestana);
        this.sidebarAbierto.set(false);
        if (pestana === 'moderacion' && yaActiva) {
            this.bandejaModeracion?.recargarTodo();
        }
    }

    cargarResumenModeracion(): void {
        if (this.usuario()?.rol !== 'administrador') return;
        this.moderacionService.obtenerResumen().subscribe({
            next: (res) => this.resumenModeracion.set(res.data),
            error: () => {},
        });
    }

    actualizarResumenModeracion(resumen: ModeracionResumen): void {
        this.resumenModeracion.set(resumen);
    }

    toggleSidebar(): void {
        this.sidebarAbierto.update((abierto) => !abierto);
    }

    cerrarSidebar(): void {
        this.sidebarAbierto.set(false);
    }

    irAEditarEmprendimiento(): void {
        this.cambiarPestana('emprendimiento');
        if (this.emprendimiento() && !this.modoEdicion()) {
            this.iniciarEdicion();
        }
    }

    irANuevaPublicacion(): void {
        this.cambiarPestana('catalogo');
        if (this.emprendimiento()) {
            this.abrirFormPublicacion();
        }
    }

    // ─── Autenticación y MFA ───────────────────────────────────────────────────

    cerrarSesion(): void {
        this.cerrandoSesion.set(true);
        this.authService.logout().subscribe();
    }

    iniciarConfiguracion(): void {
        this.limpiarMensajesMfa();
        this.cargandoMfa.set(true);

        this.authService.iniciarConfiguracionMfa().subscribe({
            next: (res) => {
                this.cargandoMfa.set(false);
                this.datosConfigMfa.set(res.data);
                this.configurandoMfa.set(true);
                this.formActivar.reset();
            },
            error: (err: HttpErrorResponse) => {
                this.cargandoMfa.set(false);
                this.errorMfa.set(
                    err.error?.message ??
                    'No fue posible iniciar la configuración de verificación en dos pasos.'
                );
            },
        });
    }

    cancelarConfiguracion(): void {
        this.configurandoMfa.set(false);
        this.datosConfigMfa.set(null);
        this.formActivar.reset();
        this.limpiarMensajesMfa();
    }

    confirmarActivacion(): void {
        if (this.formActivar.invalid) {
            this.formActivar.markAllAsTouched();
            return;
        }

        this.limpiarMensajesMfa();
        this.cargandoMfa.set(true);

        const { codigo } = this.formActivar.getRawValue();

        this.authService.activarMfa(codigo.trim()).subscribe({
            next: (res) => {
                this.cargandoMfa.set(false);
                this.configurandoMfa.set(false);
                this.datosConfigMfa.set(null);
                this.mensajeExitoMfa.set(res.message);
                this.authService.obtenerPerfil().subscribe();
            },
            error: (err: HttpErrorResponse) => {
                this.cargandoMfa.set(false);
                this.formActivar.reset();
                this.formActivar.markAsPristine();
                this.formActivar.markAsUntouched();
                this.errorMfa.set(
                    err.error?.message ??
                    'Código de verificación incorrecto o expirado. Inténtelo de nuevo.'
                );
            },
        });
    }

    abrirDesactivar(): void {
        this.limpiarMensajesMfa();
        this.formDesactivar.reset();
        this.desactivandoMfa.set(true);
    }

    cancelarDesactivar(): void {
        this.desactivandoMfa.set(false);
        this.formDesactivar.reset();
        this.limpiarMensajesMfa();
    }

    confirmarDesactivacion(): void {
        if (this.formDesactivar.invalid) {
            this.formDesactivar.markAllAsTouched();
            return;
        }

        this.limpiarMensajesMfa();
        this.cargandoMfa.set(true);

        const { password, codigo } = this.formDesactivar.getRawValue();

        this.authService.desactivarMfa(password, codigo.trim()).subscribe({
            next: (res) => {
                this.cargandoMfa.set(false);
                this.desactivandoMfa.set(false);
                this.formDesactivar.reset();
                this.mensajeExitoMfa.set(res.message);
                this.authService.obtenerPerfil().subscribe();
            },
            error: (err: HttpErrorResponse) => {
                this.cargandoMfa.set(false);
                this.errorMfa.set(
                    err.error?.message ??
                    'No fue posible desactivar la verificación en dos pasos. Verifique sus datos.'
                );
            },
        });
    }

    copiarTexto(texto: string): void {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(texto).then(() => {
                this.codigoCopiado.set(true);
                setTimeout(() => this.codigoCopiado.set(false), 2500);
            });
        }
    }

    private limpiarMensajesMfa(): void {
        this.mensajeExitoMfa.set(null);
        this.errorMfa.set(null);
    }
}