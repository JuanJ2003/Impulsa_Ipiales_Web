/**
 * Convierte un objeto plano en FormData para peticiones multipart/form-data.
 * - Omite `null` y `undefined`.
 * - Los objetos (ej. `enlaces_redes`) se serializan como JSON.
 * - No se establece Content-Type: el navegador agrega el boundary automáticamente.
 */
export function construirFormData(
    datos: object,
    imagen?: File | null
): FormData {
    const formData = new FormData();

    for (const [clave, valor] of Object.entries(datos)) {
        if (valor === null || valor === undefined) continue;

        if (typeof valor === 'object') {
            formData.append(clave, JSON.stringify(valor));
        } else {
            formData.append(clave, String(valor));
        }
    }

    if (imagen) {
        formData.append('imagen', imagen, imagen.name);
    }

    return formData;
}

export const MAX_IMAGENES_PUBLICACION = 4;

/**
 * Construye FormData para publicaciones con galería de hasta 4 imágenes.
 * - Adjunta archivos nuevos en el campo repetido `imagenes`.
 * - En edición, envía `imagenes_conservadas` (JSON de URLs conservadas en orden).
 */
export function construirFormDataGaleria(
    datos: object,
    imagenesNuevas: File[] = [],
    imagenesConservadas?: string[]
): FormData {
    const formData = construirFormData(datos, null);

    if (imagenesConservadas !== undefined) {
        formData.append('imagenes_conservadas', JSON.stringify(imagenesConservadas));
    }

    for (const archivo of imagenesNuevas) {
        formData.append('imagenes', archivo, archivo.name);
    }

    return formData;
}

export const IMAGEN_MAX_BYTES = 3 * 1024 * 1024;
export const IMAGEN_TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Valida una imagen en cliente. Devuelve un mensaje de error o `null` si es válida.
 */
export function validarImagen(archivo: File): string | null {
    if (!IMAGEN_TIPOS_PERMITIDOS.includes(archivo.type)) {
        return 'Formato no permitido. Use una imagen JPG, PNG o WEBP.';
    }
    if (archivo.size > IMAGEN_MAX_BYTES) {
        return 'La imagen supera el tamaño máximo permitido de 3 MB.';
    }
    return null;
}
