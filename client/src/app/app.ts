import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  LucideLayoutDashboard,
  LucideLayoutGrid,
  LucideLogIn,
  LucideLogOut,
  LucideMapPin,
  LucideSearch,
  LucideShieldCheck,
  LucideSprout,
  LucideUserPlus,
} from '@lucide/angular';
import { filter, map, startWith } from 'rxjs';

import { AuthService } from './core/auth/auth.service';
import { ConsultaWhatsappDrawerComponent } from './features/catalog/components/consulta-whatsapp-drawer/consulta-whatsapp-drawer';

@Component({
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    ReactiveFormsModule,
    ConsultaWhatsappDrawerComponent,
    LucideLayoutDashboard,
    LucideLayoutGrid,
    LucideLogIn,
    LucideLogOut,
    LucideMapPin,
    LucideSearch,
    LucideShieldCheck,
    LucideSprout,
    LucideUserPlus,
  ],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly router = inject(Router);
  readonly authService = inject(AuthService);

  readonly busquedaGlobal = new FormControl('', { nonNullable: true });
  readonly formBusqueda = new FormGroup({ q: this.busquedaGlobal });
  readonly anioActual = new Date().getFullYear();

  private readonly urlActual = toSignal(
    this.router.events.pipe(
      filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd),
      map((evento) => evento.urlAfterRedirects),
      startWith(this.router.url)
    ),
    { initialValue: this.router.url }
  );

  // Las vistas de autenticación y el dashboard del panel usan sus propios layouts dedicados
  readonly mostrarNavbar = computed(() => {
    const rutaBase = this.urlActual().split('?')[0].split('#')[0];
    return (
      rutaBase !== '/login' &&
      rutaBase !== '/registro' &&
      rutaBase !== '/recuperar-password' &&
      rutaBase !== '/restablecer-password' &&
      rutaBase !== '/panel'
    );
  });

  buscarEnCatalogo(): void {
    const q = this.busquedaGlobal.value.trim();
    this.router.navigate(['/catalogo'], {
      queryParams: q ? { q } : {},
    });
  }

  cerrarSesion(): void {
    this.authService.logout().subscribe();
  }
}
