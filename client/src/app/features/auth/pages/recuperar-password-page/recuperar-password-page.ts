import { Component, computed, inject, signal } from '@angular/core';
import {
    AbstractControl,
    FormBuilder,
    ReactiveFormsModule,
    ValidationErrors,
    Validators,
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import {
    LucideArrowLeft,
    LucideArrowRight,
    LucideCircleCheck,
    LucideCircleExclamationPoint,
    LucideExternalLink,
    LucideEye,
    LucideEyeOff,
    LucideLock,
    LucideMail,
    LucideShieldCheck,
    LucideSprout,
} from '@lucide/angular';

import { AuthService } from '../../../../core/auth/auth.service';

function passwordSeguraValidator(control: AbstractControl): ValidationErrors | null {
    const val = typeof control.value === 'string' ? control.value : '';
    if (!val) return null;
    const valida = val.length >= 8 && val.length <= 72 && /[A-Z]/.test(val) && /[a-z]/.test(val) && /\d/.test(val);
    return valida ? null : { passwordDebil: true };
}

function coincidenPasswordsValidator(group: AbstractControl): ValidationErrors | null {
    const p1 = group.get('nuevaPassword')?.value ?? '';
    const p2 = group.get('confirmarPassword')?.value ?? '';
    if (!p2) return null;
    return p1 === p2 ? null : { noCoinciden: true };
}

@Component({
    selector: 'app-recuperar-password-page',
    standalone: true,
    imports: [
        ReactiveFormsModule,
        RouterLink,
        LucideArrowLeft,
        LucideArrowRight,
        LucideCircleCheck,
        LucideCircleExclamationPoint,
        LucideExternalLink,
        LucideEye,
        LucideEyeOff,
        LucideLock,
        LucideMail,
        LucideShieldCheck,
        LucideSprout,
    ],
    templateUrl: './recuperar-password-page.html',
    styleUrl: './recuperar-password-page.css',
})
export class RecuperarPasswordPageComponent {
    private readonly fb = inject(FormBuilder);
    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);

    readonly modo = signal<'correo' | '2fa'>('correo');
    readonly cargando = signal(false);
    readonly errorServidor = signal<string | null>(null);
    readonly mensajeExito = signal<string | null>(null);
    readonly devResetUrl = signal<string | null>(null);
    readonly devToken = computed(() => {
        const url = this.devResetUrl();
        if (!url) return null;
        try {
            return new URL(url).searchParams.get('token');
        } catch {
            const match = /[?&]token=([^&]+)/.exec(url);
            return match ? decodeURIComponent(match[1]) : null;
        }
    });

    readonly mostrarPass = signal(false);
    readonly mostrarConfirmar = signal(false);

    readonly formCorreo = this.fb.nonNullable.group({
        correo: ['', [Validators.required, Validators.email]],
    });

    readonly form2fa = this.fb.nonNullable.group(
        {
            correo: ['', [Validators.required, Validators.email]],
            codigo2fa: ['', [Validators.required, Validators.minLength(6)]],
            nuevaPassword: ['', [Validators.required, passwordSeguraValidator]],
            confirmarPassword: ['', [Validators.required]],
        },
        { validators: [coincidenPasswordsValidator] }
    );

    cambiarModo(nuevoModo: 'correo' | '2fa'): void {
        this.modo.set(nuevoModo);
        this.errorServidor.set(null);
        this.mensajeExito.set(null);
    }

    invalidoCorreo(): boolean {
        const c = this.formCorreo.controls.correo;
        return c.invalid && (c.touched || c.dirty);
    }

    invalido2fa(campo: 'correo' | 'codigo2fa' | 'nuevaPassword' | 'confirmarPassword'): boolean {
        const c = this.form2fa.controls[campo];
        return c.invalid && (c.touched || c.dirty);
    }

    enviarEnlace(): void {
        this.errorServidor.set(null);
        this.mensajeExito.set(null);
        this.devResetUrl.set(null);

        if (this.formCorreo.invalid) {
            this.formCorreo.markAllAsTouched();
            return;
        }

        const correo = this.formCorreo.controls.correo.value.trim();
        this.cargando.set(true);

        this.authService.solicitarRecuperacionPassword(correo).subscribe({
            next: (res) => {
                this.cargando.set(false);
                this.mensajeExito.set(res.message);
                if (res.devResetUrl) {
                    this.devResetUrl.set(res.devResetUrl);
                }
            },
            error: (err: HttpErrorResponse) => {
                this.cargando.set(false);
                this.errorServidor.set(
                    err.error?.message ??
                        'No fue posible procesar la solicitud en este momento. Intenta de nuevo.'
                );
            },
        });
    }

    restablecerCon2fa(): void {
        this.errorServidor.set(null);
        this.mensajeExito.set(null);

        if (this.form2fa.invalid) {
            this.form2fa.markAllAsTouched();
            return;
        }

        const { correo, codigo2fa, nuevaPassword } = this.form2fa.getRawValue();
        this.cargando.set(true);

        this.authService
            .restablecerPassword({
                correo: correo.trim(),
                codigo2fa: codigo2fa.trim(),
                nuevaPassword,
            })
            .subscribe({
                next: (res) => {
                    this.cargando.set(false);
                    this.mensajeExito.set(res.message);
                    this.form2fa.reset();
                    setTimeout(() => {
                        this.router.navigate(['/login']);
                    }, 1800);
                },
                error: (err: HttpErrorResponse) => {
                    this.cargando.set(false);
                    this.errorServidor.set(
                        err.error?.message ??
                            'No fue posible validar el código 2FA ni restablecer la contraseña.'
                    );
                },
            });
    }
}
