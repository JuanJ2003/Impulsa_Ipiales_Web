import { Component, HostListener, effect, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl, FormGroup, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { LucideCircleCheck, LucideFlag } from '@lucide/angular';

import { ReportesApiService } from '../../data-access/reportes-api.service';
import { OPCIONES_MOTIVOS_REPORTE, CrearReporteDto } from '../../models/reporte.model';

@Component({
  selector: 'app-reporte-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideCircleCheck, LucideFlag],
  templateUrl: './reporte-modal.html',
  styleUrl: './reporte-modal.css',
})
export class ReporteModalComponent {
  private readonly reportesApi = inject(ReportesApiService);

  readonly isOpen = input<boolean>(false);
  readonly idEmprendimiento = input<number | undefined>(undefined);
  readonly idProducto = input<number | undefined>(undefined);
  readonly nombreObjetivo = input<string>('');
  readonly tipoObjetivo = input<'negocio' | 'producto' | 'servicio'>('negocio');

  readonly cerrar = output<void>();
  readonly reporteEnviado = output<void>();

  readonly opcionesMotivos = OPCIONES_MOTIVOS_REPORTE;

  readonly motivoControl = new FormControl<string>('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  readonly descripcionControl = new FormControl<string>('', {
    nonNullable: true,
    validators: [Validators.maxLength(1500)],
  });
  readonly reporteForm = new FormGroup({
    motivo: this.motivoControl,
    descripcion: this.descripcionControl,
  });

  readonly cargando = signal<boolean>(false);
  readonly enviado = signal<boolean>(false);
  readonly mensajeExito = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  constructor() {
    effect(() => {
      if (!this.isOpen()) {
        this.limpiarFormulario();
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen() && !this.cargando()) {
      this.onCerrar();
    }
  }

  enviarReporte(): void {
    if (this.cargando()) {
      return;
    }

    if (this.reporteForm.invalid) {
      this.reporteForm.markAllAsTouched();
      return;
    }

    const idEmpRaw = this.idEmprendimiento();
    const idProdRaw = this.idProducto();
    const idEmp =
      idEmpRaw !== undefined && idEmpRaw !== null && Number.isInteger(Number(idEmpRaw)) && Number(idEmpRaw) > 0
        ? Number(idEmpRaw)
        : undefined;
    const idProd =
      idProdRaw !== undefined && idProdRaw !== null && Number.isInteger(Number(idProdRaw)) && Number(idProdRaw) > 0
        ? Number(idProdRaw)
        : undefined;

    if (!idEmp && !idProd) {
      this.error.set('No se especificó el objetivo válido a reportar.');
      return;
    }

    const descripcionLimpia = this.descripcionControl.value.trim();
    const payload: CrearReporteDto = {
      motivo: this.motivoControl.value,
      ...(descripcionLimpia ? { descripcion: descripcionLimpia } : {}),
      ...(idEmp ? { id_emprendimiento: idEmp } : { id_producto: idProd }),
    };

    this.cargando.set(true);
    this.error.set(null);

    this.reportesApi
      .crearReporte(payload)
      .pipe(
        finalize(() => {
          this.cargando.set(false);
        })
      )
      .subscribe({
        next: (res) => {
          this.enviado.set(true);
          this.mensajeExito.set(
            res?.message ||
              'Reporte registrado correctamente. Será evaluado por el equipo de moderación.'
          );
          this.reporteEnviado.emit();
        },
        error: (err) => {
          console.error('Error al enviar reporte:', err);
          if (err.status === 0) {
            this.error.set(
              'No fue posible conectar con el servidor. Verifica que la API esté en ejecución e intenta de nuevo.'
            );
          } else if (err.status === 429) {
            this.error.set(
              'Has alcanzado el límite de reportes permitidos por ahora. Por favor, inténtalo de nuevo más tarde.'
            );
          } else if (err.error?.message) {
            this.error.set(err.error.message);
          } else {
            this.error.set('Ocurrió un error al registrar el reporte. Por favor, intenta nuevamente.');
          }
        },
      });
  }

  onCerrar(): void {
    this.limpiarFormulario();
    this.cerrar.emit();
  }

  private limpiarFormulario(): void {
    this.motivoControl.reset('');
    this.descripcionControl.reset('');
    this.error.set(null);
    this.mensajeExito.set(null);
    this.enviado.set(false);
  }
}

