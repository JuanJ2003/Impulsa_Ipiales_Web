import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';

export const adminGuard: CanActivateFn = (route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.estaAutenticado()) {
        return router.createUrlTree(['/login'], {
            queryParams: { returnUrl: state.url },
        });
    }

    if (authService.usuario()?.rol === 'administrador') {
        return true;
    }

    return router.createUrlTree(['/panel']);
};

