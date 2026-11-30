import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import {
    AbstractControl,
    FormBuilder,
    ReactiveFormsModule,
    ValidationErrors,
    Validators,
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
    LucideArrowLeft,
    LucideArrowRight,
    LucideCircleCheck,
    LucideCircleExclamationPoint,
    LucideEye,
    LucideEyeOff,
    LucideLock,
    LucideShieldCheck,
    LucideSprout,
} from '@lucide/angular';

import { AuthService } from '../../../../core/auth/auth.service';

function passwordSeguraValidator(control: AbstractControl): ValidationErrors | null {
    const val = typeof control.value === 'string' ? control.value : '';
    if (!val) return null;
    const valida =
        val.length >= 8 &&
        val.length <= 72 &&
        /[A-Z]/.test(val) &&
        /[a-z]/.test(val) &&
        /\d/.test(val);
    return valida ? null : { passwordDebil: true };
}

function coincidenValidator(group: AbstractControl): ValidationErrors | null {
    const p1 = group.get('nuevaPassword')?.value ?? '';
    const p2 = group.get('confirmarPassword')?.value ?? '';
    if (!p2) return null;
    return p1 === p2 ? null : { noCoinciden: true };
}

@Component({
    selector: 'app-restablecer-password-page',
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
        LucideShieldCheck,
        LucideSprout,
    ],
    templateUrl: './restablecer-password-page.html',
    styleUrl: './restablecer-password-page.css',
})
export class RestablecerPasswordPageComponent implements OnInit {
    private readonly fb = inject(FormBuilder);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
    private readonly authService = inject(AuthService);

    readonly token = signal<string | null>(null);
    readonly cargando = signal(false);
    readonly errorServidor = signal<string | null>(null);
    readonly mensajeExito = signal<string | null>(null);
    readonly mostrarPass = signal(false);
    readonly mostrarConfirmar = signal(false);

    readonly form = this.fb.nonNullable.group(
        {
            nuevaPassword: ['', [Validators.required, passwordSeguraValidator]],
            confirmarPassword: ['', [Validators.required]],
        },
        { validators: [coincidenValidator] }
    );

    private readonly passActual = toSignal(this.form.controls.nuevaPassword.valueChanges, {
        initialValue: '',
    });

    readonly reglas = computed(() => {
        const val = this.passActual();
        return {
            longitud: val.length >= 8,
            mayuscula: /[A-Z]/.test(val),
            minuscula: /[a-z]/.test(val),
            numero: /\d/.test(val),
        };
    });

    readonly fortaleza = computed(() => {
        const r = this.reglas();
        const puntos =
            Number(r.longitud) +
            Number(r.mayuscula) +
            Number(r.minuscula) +
            Number(r.numero);
        if (puntos <= 1) return { nivel: 'debil', etiqueta: 'Débil', porcentaje: 25 };
        if (puntos === 2) return { nivel: 'media', etiqueta: 'Regular', porcentaje: 50 };
        if (puntos === 3) return { nivel: 'buena', etiqueta: 'Buena', porcentaje: 75 };
        return { nivel: 'fuerte', etiqueta: 'Segura', porcentaje: 100 };
    });

    ngOnInit(): void {
        this.route.queryParamMap
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((params) => {
                const tok = params.get('token')?.trim() || null;
                this.token.set(tok);
            });
    }

    invalido(campo: 'nuevaPassword' | 'confirmarPassword'): boolean {
        const c = this.form.controls[campo];
        return c.invalid && (c.touched || c.dirty);
    }

    enviar(): void {
        this.errorServidor.set(null);
        this.mensajeExito.set(null);

        const tok = this.token();
        if (!tok) {
            this.errorServidor.set(
                'El enlace no contiene un token de recuperación válido. Solicita uno nuevo.'
            );
            return;
        }

        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }

        const { nuevaPassword } = this.form.getRawValue();
        this.cargando.set(true);

        this.authService
            .restablecerPassword({
                token: tok,
                nuevaPassword,
            })
            .subscribe({
                next: (res) => {
                    this.cargando.set(false);
                    this.mensajeExito.set(res.message);
                    this.form.reset();
                    setTimeout(() => {
                        this.router.navigate(['/login']);
                    }, 1800);
                },
                error: (err: HttpErrorResponse) => {
                    this.cargando.set(false);
                    this.errorServidor.set(
                        err.error?.message ??
                            'No fue posible restablecer tu contraseña. Solicita un nuevo enlace.'
                    );
                },
            });
    }
}
