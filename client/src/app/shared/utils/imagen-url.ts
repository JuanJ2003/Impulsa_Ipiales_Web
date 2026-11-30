import { environment } from '../../../environments/environment';

/**
 * Origen del backend (sin el prefijo /api/v1). Ej.: http://localhost:3001
 */
function obtenerOrigenBackend(): string {
    try {
        if (typeof window === 'undefined') {
            return '';
        }
        return new URL(environment.apiUrl, window.location.origin).origin;
    } catch {
        return '';
    }
}

/**
 * Resuelve la URL completa de una imagen almacenada en `imagen_url`.
 * - `/uploads/...`      → se antepone el host del backend.
 * - `http(s)://...`     → se respeta tal cual (datos semilla o enlaces externos).
 * - `blob:` / `data:`   → vistas previas locales antes de subir el archivo.
 * - cualquier otro caso → `null` para mostrar el contenedor de respaldo.
 */
export function resolverImagenUrl(imagenUrl: string | null | undefined): string | null {
    if (typeof imagenUrl !== 'string') return null;

    const url = imagenUrl.trim();
    if (!url) return null;

    if (url.startsWith('blob:') || url.startsWith('data:image/')) {
        return url;
    }

    if (url.startsWith('/uploads/')) {
        return `${obtenerOrigenBackend()}${url}`;
    }

    if (/^https?:\/\//i.test(url)) {
        return url;
    }

    return null;
}
