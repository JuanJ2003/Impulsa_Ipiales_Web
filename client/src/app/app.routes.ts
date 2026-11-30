import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';

import { HomePageComponent } from './features/home/pages/home-page/home-page';
import { CatalogoPageComponent } from './features/catalog/pages/catalogo-page/catalogo-page';
import { EmprendimientoDetallePageComponent } from './features/catalog/pages/emprendimiento-detalle-page/emprendimiento-detalle-page';
import { ProductoDetallePageComponent } from './features/catalog/pages/producto-detalle-page/producto-detalle-page';
import { RegistroPageComponent } from './features/auth/pages/registro-page/registro-page';
import { LoginPageComponent } from './features/auth/pages/login-page/login-page';
import { RecuperarPasswordPageComponent } from './features/auth/pages/recuperar-password-page/recuperar-password-page';
import { RestablecerPasswordPageComponent } from './features/auth/pages/restablecer-password-page/restablecer-password-page';
import { PanelPageComponent } from './features/dashboard/pages/panel-page/panel-page';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
    {
        path: '',
        component: HomePageComponent,
        pathMatch: 'full',
    },
    {
        path: 'catalogo',
        component: CatalogoPageComponent,
    },
    {
        path: 'catalogo/producto/:id',
        component: ProductoDetallePageComponent,
    },
    {
        path: 'catalogo/:id',
        component: EmprendimientoDetallePageComponent,
    },
    {
        path: 'registro',
        component: RegistroPageComponent,
    },
    {
        path: 'login',
        component: LoginPageComponent,
    },
    {
        path: 'recuperar-password',
        component: RecuperarPasswordPageComponent,
    },
    {
        path: 'restablecer-password',
        component: RestablecerPasswordPageComponent,
    },
    {
        path: 'panel',
        component: PanelPageComponent,
        canActivate: [authGuard],
    },
    {
        path: 'moderacion',
        component: PanelPageComponent,
        canActivate: [
            authGuard,
            adminGuard,
            () => inject(Router).createUrlTree(['/panel'], { queryParams: { seccion: 'moderacion' } }),
        ],
    },
    {
        path: '**',
        redirectTo: 'catalogo',
    },
];
