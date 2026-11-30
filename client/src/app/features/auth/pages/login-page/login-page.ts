import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import {
    LucideArrowLeft,
    LucideArrowRight,
    LucideCircleCheck,
    LucideCircleExclamationPoint,
    LucideEye,
    LucideEyeOff,
    LucideLock,
    LucideMail,
    LucideShieldCheck,
    LucideSprout,
} from '@lucide/angular';

import { AuthService } from '../../../../core/auth/auth.service';

@Component({
    selector: 'app-login-page',
    standalone: true,
    imports: [
        ReactiveFormsModule,
        RouterLink,
        LucideArrowLeft,
        LucideArrowRight,
        LucideCircleCheck,
        LucideCircleExclamationPoint,
        LucideEye,
        LucideEyeOff,
        LucideLock,
        LucideMail,
        LucideShieldCheck,
        LucideSprout,
    ],
    templateUrl: './login-page.html',
    styleUrl: './login-page.css',
})
export class LoginPageComponent {
    private readonly fb = inject(FormBuilder);
    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);

    readonly cargando = signal(false);
    readonly errorServidor = signal<string | null>(null);
    readonly infoMfa = signal<string | null>(null);
    readonly mostrarPassword = signal(false);

    // Estado para el flujo de segundo factor (HU-13 / CP-10)
    readonly pasoMfa = signal(false);
    readonly mfaToken = signal<string | null>(null);
    readonly nombreUsuarioMfa = signal<string | null>(null);

    readonly form = this.fb.nonNullable.group({
        correo: ['', [Validators.required, Validators.email]],
        password: ['', [Validators.required]],
    });

    readonly formMfa = this.fb.nonNullable.group({
        codigo: ['', [Validators.required]],
    });

    toggleMostrarPassword(): void {
        this.mostrarPassword.update((visible) => !visible);
    }

    invalido(campo: 'correo' | 'password'): boolean {
        const control = this.form.controls[campo];
        return control.invalid && (control.touched || control.dirty);
    }

    invalidoMfa(campo: 'codigo'): boolean {
        const control = this.formMfa.controls[campo];
        return control.invalid && (control.touched || control.dirty);
    }

    enviar(): void {
        this.errorServidor.set(null);
        this.infoMfa.set(null);

        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }

        const { correo, password } = this.form.getRawValue();
        this.cargando.set(true);

        this.authService.login({ correo: correo.trim(), password }).subscribe({
            next: (respuesta) => {
                this.cargando.set(false);

                // HU-13 / CP-10: Si requiere MFA, activar el paso 2 sin guardar sesión completa
                if (respuesta.data.requiereMfa) {
                    const tokenMfa =
                        respuesta.data.mfaToken ||
                        respuesta.data.tokenTemporal ||
                        respuesta.data.token ||
                        null;

                    this.mfaToken.set(tokenMfa);
                    this.nombreUsuarioMfa.set(
                        respuesta.data.usuario?.nombre || respuesta.data.usuario?.correo || ''
                    );
                    this.pasoMfa.set(true);
                    this.mostrarPassword.set(false);
                    this.form.reset();
                    this.form.markAsPristine();
                    this.form.markAsUntouched();
                    this.formMfa.reset();
                    this.infoMfa.set(
                        'Tu cuenta tiene activada la verificación en dos pasos. Ingresa el código de 6 dígitos generado por tu app autenticadora o tu código de recuperación.'
                    );
                    return;
                }

                const destino =
                    respuesta.data.usuario?.rol === 'administrador'
                        ? '/moderacion'
                        : '/panel';
                this.router.navigate([destino]);
            },
            error: (error: HttpErrorResponse) => {
                this.cargando.set(false);

                // Regla de seguridad/UX obligatoria: vaciar campos ante fallo
                this.mostrarPassword.set(false);
                this.form.reset();
                this.form.markAsPristine();
                this.form.markAsUntouched();

                const mensaje =
                    error.error?.message ??
                    'No fue posible iniciar sesión. Verifique sus credenciales o intente nuevamente.';
                this.errorServidor.set(mensaje);
            },
        });
    }

    verificarMfa(): void {
        this.errorServidor.set(null);

        if (this.formMfa.invalid) {
            this.formMfa.markAllAsTouched();
            return;
        }

        const token = this.mfaToken();
        if (!token) {
            this.errorServidor.set(
                'La sesión de verificación ha expirado. Por favor, ingresa tus credenciales nuevamente.'
            );
            this.volverALogin();
            return;
        }

        const { codigo } = this.formMfa.getRawValue();
        this.cargando.set(true);

        this.authService.verificarSegundoFactor(token, codigo.trim()).subscribe({
            next: (respuesta) => {
                this.cargando.set(false);
                const destino =
                    respuesta.data.usuario?.rol === 'administrador'
                        ? '/moderacion'
                        : '/panel';
                this.router.navigate([destino]);
            },
            error: (error: HttpErrorResponse) => {
                this.cargando.set(false);

                // CP-11: Limpiar el campo del código y mostrar el mensaje en español
                this.formMfa.reset();
                this.formMfa.markAsPristine();
                this.formMfa.markAsUntouched();

                const mensaje =
                    error.error?.message ??
                    'Código de verificación incorrecto, vencido o ya utilizado. Inténtelo de nuevo.';
                this.errorServidor.set(mensaje);
            },
        });
    }

    volverALogin(): void {
        this.pasoMfa.set(false);
        this.mfaToken.set(null);
        this.nombreUsuarioMfa.set(null);
        this.formMfa.reset();
        this.errorServidor.set(null);
        this.infoMfa.set(null);
    }
}
