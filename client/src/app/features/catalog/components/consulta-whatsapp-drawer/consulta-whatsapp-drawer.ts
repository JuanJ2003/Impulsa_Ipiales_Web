import { Component, HostListener, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowUpRight,
  LucideMessageCircle,
  LucideMinus,
  LucidePlus,
  LucideShoppingBag,
  LucideStore,
  LucideTrash,
  LucideX,
} from '@lucide/angular';

import { ConsultaWhatsappService } from '../../services/consulta-whatsapp.service';
import { ImagenNegocioComponent } from '../../../../shared/ui/imagen-negocio/imagen-negocio';

@Component({
  selector: 'app-consulta-whatsapp-drawer',
  standalone: true,
  imports: [
    RouterLink,
    ImagenNegocioComponent,
    LucideArrowUpRight,
    LucideMessageCircle,
    LucideMinus,
    LucidePlus,
    LucideShoppingBag,
    LucideStore,
    LucideTrash,
    LucideX,
  ],
  templateUrl: './consulta-whatsapp-drawer.html',
  styleUrl: './consulta-whatsapp-drawer.css',
})
export class ConsultaWhatsappDrawerComponent {
  readonly consultaService = inject(ConsultaWhatsappService);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.consultaService.drawerAbierto()) {
      this.consultaService.cerrarDrawer();
    }
  }
}
