import { Injectable, computed, signal } from '@angular/core';

export interface ItemConsultaEntrada {
  id_producto: number;
  nombre: string;
  precio: number | string | null;
  tipo: 'producto' | 'servicio';
  imagen_url: string | null;
  id_emprendimiento: number;
  nombre_emprendimiento: string;
  telefono_emprendimiento: string | null;
}

export interface ItemConsultaWhatsapp {
  id_producto: number;
  nombre: string;
  precio: number | null;
  tipo: 'producto' | 'servicio';
  imagen_url: string | null;
  id_emprendimiento: number;
  nombre_emprendimiento: string;
  telefono_emprendimiento: string | null;
  cantidad: number;
}

export interface GrupoConsultaNegocio {
  id_emprendimiento: number;
  nombre_emprendimiento: string;
  telefono_emprendimiento: string | null;
  items: ItemConsultaWhatsapp[];
  totalUnidades: number;
  urlWhatsApp: string;
}

const STORAGE_KEY = 'impulsa_ipiales_consulta_whatsapp_v1';

@Injectable({
  providedIn: 'root',
})
export class ConsultaWhatsappService {
  readonly items = signal<ItemConsultaWhatsapp[]>(this.cargarDesdeStorage());
  readonly drawerAbierto = signal<boolean>(false);

  readonly totalItems = computed(() =>
    this.items().reduce((acum, item) => acum + item.cantidad, 0)
  );

  readonly itemsAgrupadosPorNegocio = computed<GrupoConsultaNegocio[]>(() => {
    const mapa = new Map<number, GrupoConsultaNegocio>();

    for (const item of this.items()) {
      let grupo = mapa.get(item.id_emprendimiento);
      if (!grupo) {
        grupo = {
          id_emprendimiento: item.id_emprendimiento,
          nombre_emprendimiento: item.nombre_emprendimiento,
          telefono_emprendimiento: item.telefono_emprendimiento,
          items: [],
          totalUnidades: 0,
          urlWhatsApp: '',
        };
        mapa.set(item.id_emprendimiento, grupo);
      }

      if (!grupo.telefono_emprendimiento && item.telefono_emprendimiento) {
        grupo.telefono_emprendimiento = item.telefono_emprendimiento;
      }

      grupo.items.push(item);
      grupo.totalUnidades += item.cantidad;
    }

    return Array.from(mapa.values()).map((grupo) => ({
      ...grupo,
      urlWhatsApp: this.generarUrlWhatsApp(
        grupo.nombre_emprendimiento,
        grupo.telefono_emprendimiento,
        grupo.items
      ),
    }));
  });

  agregarItem(entrada: ItemConsultaEntrada): void {
    const precioNormalizado = this.normalizarPrecio(entrada.precio);

    this.items.update((actuales) => {
      const idx = actuales.findIndex((i) => i.id_producto === entrada.id_producto);
      if (idx >= 0) {
        return actuales.map((item, pos) =>
          pos === idx
            ? {
                ...item,
                cantidad: item.cantidad + 1,
                precio: precioNormalizado,
                imagen_url: entrada.imagen_url ?? item.imagen_url,
                telefono_emprendimiento:
                  entrada.telefono_emprendimiento || item.telefono_emprendimiento,
              }
            : item
        );
      }

      return [
        ...actuales,
        {
          id_producto: entrada.id_producto,
          nombre: entrada.nombre,
          precio: precioNormalizado,
          tipo: entrada.tipo === 'servicio' ? 'servicio' : 'producto',
          imagen_url: entrada.imagen_url ?? null,
          id_emprendimiento: entrada.id_emprendimiento,
          nombre_emprendimiento: entrada.nombre_emprendimiento,
          telefono_emprendimiento: entrada.telefono_emprendimiento ?? null,
          cantidad: 1,
        },
      ];
    });

    this.persistirEnStorage();
  }

  ajustarCantidad(idProducto: number, delta: number): void {
    this.items.update((actuales) =>
      actuales
        .map((item) =>
          item.id_producto === idProducto
            ? { ...item, cantidad: item.cantidad + delta }
            : item
        )
        .filter((item) => item.cantidad > 0)
    );

    this.persistirEnStorage();
  }

  eliminarItem(idProducto: number): void {
    this.items.update((actuales) =>
      actuales.filter((item) => item.id_producto !== idProducto)
    );
    this.persistirEnStorage();
  }

  vaciarNegocio(idEmprendimiento: number): void {
    this.items.update((actuales) =>
      actuales.filter((item) => item.id_emprendimiento !== idEmprendimiento)
    );
    this.persistirEnStorage();
  }

  vaciarLista(): void {
    this.items.set([]);
    this.persistirEnStorage();
  }

  abrirDrawer(): void {
    this.drawerAbierto.set(true);
  }

  cerrarDrawer(): void {
    this.drawerAbierto.set(false);
  }

  toggleDrawer(): void {
    this.drawerAbierto.update((abierto) => !abierto);
  }

  formatearPrecio(precio: number | string | null | undefined): string {
    const num = this.normalizarPrecio(precio);
    if (num === null) {
      return 'Precio a convenir';
    }
    const numeroFormateado = new Intl.NumberFormat('es-CO', {
      maximumFractionDigits: 0,
    }).format(num);
    return `$ ${numeroFormateado} COP`;
  }

  normalizarTelefonoWhatsApp(numero: string | null | undefined): string {
    if (!numero) return '';
    const digitos = numero.replace(/\D/g, '');
    if (!digitos) return '';
    return digitos.length === 10 && digitos.startsWith('3') ? `57${digitos}` : digitos;
  }

  generarUrlWhatsApp(
    nombreNegocio: string,
    telefono: string | null | undefined,
    items: Pick<ItemConsultaWhatsapp, 'cantidad' | 'nombre' | 'precio'>[]
  ): string {
    const numero = this.normalizarTelefonoWhatsApp(telefono);
    if (!numero || items.length === 0) return '';

    const lineas = items.map((item) => {
      const precioTexto =
        item.precio !== null
          ? `$ ${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(item.precio)}`
          : 'Precio a convenir';
      return `• ${item.cantidad}x ${item.nombre} (${precioTexto})`;
    });

    const mensaje =
      `Hola ${nombreNegocio}, vi estos productos/servicios en Impulsa Ipiales y me gustaría consultar disponibilidad y precios:\n` +
      lineas.join('\n');

    return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
  }

  generarUrlWhatsAppProducto(
    nombreNegocio: string,
    telefono: string | null | undefined,
    nombreProducto: string,
    precio: number | string | null | undefined
  ): string {
    return this.generarUrlWhatsApp(nombreNegocio, telefono, [
      {
        cantidad: 1,
        nombre: nombreProducto,
        precio: this.normalizarPrecio(precio),
      },
    ]);
  }

  private normalizarPrecio(precio: number | string | null | undefined): number | null {
    if (precio === null || precio === undefined || precio === '') {
      return null;
    }
    const num = Number(precio);
    return Number.isFinite(num) && num >= 0 ? num : null;
  }

  private cargarDesdeStorage(): ItemConsultaWhatsapp[] {
    if (typeof window === 'undefined' || !window.localStorage) {
      return [];
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (i): i is ItemConsultaWhatsapp =>
            Boolean(i) &&
            typeof i.id_producto === 'number' &&
            typeof i.id_emprendimiento === 'number' &&
            typeof i.nombre === 'string' &&
            typeof i.cantidad === 'number' &&
            i.cantidad > 0
        )
        .map((i) => ({
          ...i,
          precio: this.normalizarPrecio(i.precio),
          tipo: i.tipo === 'servicio' ? 'servicio' : 'producto',
          imagen_url: i.imagen_url ?? null,
          telefono_emprendimiento: i.telefono_emprendimiento ?? null,
        }));
    } catch {
      return [];
    }
  }

  private persistirEnStorage(): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items()));
    } catch {
      // Ignorar errores de cuota de almacenamiento
    }
  }
}
