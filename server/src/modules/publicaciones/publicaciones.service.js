'use strict';

const publicacionesRepository = require('./publicaciones.repository');
const emprendimientosRepository = require('../emprendimientos/emprendimientos.repository');
const categoriasRepository = require('../categorias/categorias.repository');
const {
    guardarImagenPublicacion,
    eliminarArchivoPorUrl,
    eliminarArchivosSubidos,
    MAX_GALERIA_PUBLICACION,
} = require('../../middlewares/upload-imagen');

const TIPOS_VALIDOS = ['producto', 'servicio'];

function normalizarGaleriaLectura(publicacion, filasImagenes = []) {
    if (Array.isArray(filasImagenes) && filasImagenes.length > 0) {
        return filasImagenes;
    }
    if (publicacion && publicacion.imagen_url) {
        return [
            {
                id_imagen: 0,
                url_imagen: publicacion.imagen_url,
                orden: 1,
            },
        ];
    }
    return [];
}

function parsearImagenesConservadas(valorRaw) {
    if (valorRaw === undefined) return null;

    let lista = valorRaw;
    if (typeof valorRaw === 'string') {
        const texto = valorRaw.trim();
        if (!texto) return [];
        try {
            lista = JSON.parse(texto);
        } catch {
            return [];
        }
    }

    if (!Array.isArray(lista)) return [];
    return lista
        .map((item) => {
            if (typeof item === 'string') return item.trim();
            if (typeof item === 'number') return String(item);
            if (item && typeof item === 'object') {
                if (typeof item.url_imagen === 'string') return item.url_imagen.trim();
                if (item.id_imagen !== undefined) return String(item.id_imagen);
            }
            return '';
        })
        .filter(Boolean);
}

/**
 * Crea una nueva publicación (producto o servicio) para el emprendimiento del usuario autenticado (HU-05).
 * - Rechaza con 403 Forbidden si el usuario no tiene emprendimiento registrado.
 * - Valida campos y formatos (tipo, nombre, precio no negativo, categoría activa).
 * - Fuerza siempre el estado a 'pendiente_revision' para moderación (RF-07).
 *
 * @param {number|string} idUsuario
 * @param {object} datos
 * @returns {Promise<object>}
 */
async function crearPublicacion(idUsuario, datos = {}, archivosImagenes = []) {
    // 1. Verificar titularidad de emprendimiento registrado (RNF-02)
    const emprendimiento = await emprendimientosRepository.obtenerPorUsuario(idUsuario);
    if (!emprendimiento) {
        const error = new Error('Debe registrar su emprendimiento antes de publicar.');
        error.status = 403;
        throw error;
    }

    const listaArchivos = Array.isArray(archivosImagenes) ? archivosImagenes : [];
    if (listaArchivos.length > MAX_GALERIA_PUBLICACION) {
        const error = new Error(
            `Solo se permiten máximo ${MAX_GALERIA_PUBLICACION} imágenes por publicación.`
        );
        error.status = 400;
        throw error;
    }

    const {
        tipo,
        nombre: nombreRaw,
        descripcion: descripcionRaw,
        precio: precioRaw,
        id_categoria_publicacion: idCategoriaRaw,
    } = datos;

    // 2. Validación de tipo ('producto' o 'servicio')
    const tipoNormalizado = typeof tipo === 'string' ? tipo.trim().toLowerCase() : '';
    if (!tipoNormalizado || !TIPOS_VALIDOS.includes(tipoNormalizado)) {
        const error = new Error("El tipo de publicación es obligatorio y debe ser 'producto' o 'servicio'.");
        error.status = 400;
        throw error;
    }

    // 3. Validación de nombre
    const nombre = typeof nombreRaw === 'string' ? nombreRaw.trim() : '';
    if (!nombre || nombre.length < 3 || nombre.length > 150) {
        const error = new Error('El nombre de la publicación es obligatorio y debe tener entre 3 y 150 caracteres.');
        error.status = 400;
        throw error;
    }

    // 4. Validación de precio (opcional, pero si se envía debe ser numérico y >= 0)
    let precio = null;
    if (precioRaw !== null && precioRaw !== undefined && precioRaw !== '') {
        const precioNum = Number(precioRaw);
        if (Number.isNaN(precioNum) || !Number.isFinite(precioNum) || precioNum < 0) {
            const error = new Error('El precio no puede ser negativo y debe ser un valor numérico válido.');
            error.status = 400;
            throw error;
        }
        precio = precioNum;
    }

    // 5. Validación de categoría de publicación (opcional)
    let idCategoria = null;
    if (idCategoriaRaw !== null && idCategoriaRaw !== undefined && idCategoriaRaw !== '') {
        const idCatNum = Number(idCategoriaRaw);
        if (!Number.isInteger(idCatNum) || idCatNum <= 0) {
            const error = new Error('Debe seleccionar una categoría de publicación válida.');
            error.status = 400;
            throw error;
        }

        const categoriaActiva = await categoriasRepository.obtenerPublicacionPorId(idCatNum);
        if (!categoriaActiva) {
            const error = new Error('La categoría seleccionada no existe o no se encuentra activa.');
            error.status = 400;
            throw error;
        }
        idCategoria = idCatNum;
    }

    // 6. Normalización de descripción. La imagen solo proviene de la carga de archivo
    //    validada por el middleware (se ignora cualquier imagen_url enviada en el cuerpo).
    const descripcion = typeof descripcionRaw === 'string' && descripcionRaw.trim().length > 0
        ? descripcionRaw.trim()
        : null;

    // 7. Persistir publicación en base de datos con estado forzado 'pendiente_revision'
    const idProducto = await publicacionesRepository.crear(emprendimiento.id_emprendimiento, {
        id_categoria_publicacion: idCategoria,
        tipo: tipoNormalizado,
        nombre,
        descripcion,
        precio,
        imagen_url: null,
    });

    const urlsGuardadas = [];
    try {
        for (let i = 0; i < listaArchivos.length; i += 1) {
            const url = guardarImagenPublicacion(listaArchivos[i], {
                idEmprendimiento: emprendimiento.id_emprendimiento,
                nombreNegocio: emprendimiento.nombre,
                idProducto,
                nombreProducto: nombre,
                orden: i + 1,
            });
            if (url) urlsGuardadas.push(url);
        }

        const portadaUrl = urlsGuardadas[0] ?? null;
        if (portadaUrl) {
            await publicacionesRepository.actualizarImagenPortada(idProducto, portadaUrl);
        }

        const imagenes = await publicacionesRepository.reemplazarImagenesProducto(
            idProducto,
            urlsGuardadas
        );

        return {
            id_producto: idProducto,
            id_emprendimiento: emprendimiento.id_emprendimiento,
            tipo: tipoNormalizado,
            nombre,
            descripcion,
            precio,
            id_categoria_publicacion: idCategoria,
            imagen_url: portadaUrl,
            imagenes,
            estado: 'pendiente_revision',
        };
    } catch (error) {
        for (const url of urlsGuardadas) {
            eliminarArchivoPorUrl(url);
        }
        eliminarArchivosSubidos(listaArchivos);
        throw error;
    }
}

/**
 * Lista las publicaciones pertenecientes al emprendimiento del usuario autenticado.
 *
 * @param {number|string} idUsuario
 * @returns {Promise<Array<object>>}
 */
async function listarMisPublicaciones(idUsuario) {
    const emprendimiento = await emprendimientosRepository.obtenerPorUsuario(idUsuario);
    if (!emprendimiento) {
        return [];
    }

    const publicaciones = await publicacionesRepository.listarPorEmprendimiento(
        emprendimiento.id_emprendimiento
    );
    const mapaImagenes = await publicacionesRepository.listarImagenesPorProductos(
        publicaciones.map((p) => p.id_producto)
    );

    return publicaciones.map((pub) => ({
        ...pub,
        imagenes: normalizarGaleriaLectura(pub, mapaImagenes.get(pub.id_producto) || []),
    }));
}

/**
 * Actualiza una publicación del emprendedor autenticado (HU-06).
 * - Verifica que la publicación existe (404) y pertenece al usuario (403).
 * - Valida tipo, nombre, precio, categoría y tope de 4 imágenes en total.
 * - Fuerza estado = 'pendiente_revision' para re-moderación (RF-07).
 *
 * @param {number|string} idUsuario
 * @param {number|string} idPublicacion
 * @param {object} payload
 * @param {Array<object>} [archivosImagenes=[]]
 * @returns {Promise<object>}
 */
async function actualizarPublicacion(idUsuario, idPublicacion, payload = {}, archivosImagenes = []) {
    // 1. Verificar que la publicación existe
    const publicacion = await publicacionesRepository.obtenerPorId(idPublicacion);
    if (!publicacion) {
        const error = new Error('La publicación no existe.');
        error.status = 404;
        throw error;
    }

    // 2. Verificar que pertenece al usuario (RNF-02)
    const pertenece = await publicacionesRepository.obtenerPorIdYUsuario(idPublicacion, idUsuario);
    if (!pertenece) {
        const error = new Error('No tiene permisos para editar esta publicación.');
        error.status = 403;
        throw error;
    }

    const emprendimiento = await emprendimientosRepository.obtenerPorUsuario(idUsuario);
    const listaArchivos = Array.isArray(archivosImagenes) ? archivosImagenes : [];

    const {
        tipo,
        nombre: nombreRaw,
        descripcion: descripcionRaw,
        precio: precioRaw,
        id_categoria_publicacion: idCategoriaRaw,
    } = payload;

    // 3. Validación de tipo
    const tipoNormalizado = typeof tipo === 'string' ? tipo.trim().toLowerCase() : '';
    if (!tipoNormalizado || !TIPOS_VALIDOS.includes(tipoNormalizado)) {
        const error = new Error("El tipo de publicación es obligatorio y debe ser 'producto' o 'servicio'.");
        error.status = 400;
        throw error;
    }

    // 4. Validación de nombre
    const nombre = typeof nombreRaw === 'string' ? nombreRaw.trim() : '';
    if (!nombre || nombre.length < 3 || nombre.length > 150) {
        const error = new Error('El nombre de la publicación es obligatorio y debe tener entre 3 y 150 caracteres.');
        error.status = 400;
        throw error;
    }

    // 5. Validación de precio
    let precio = null;
    if (precioRaw !== null && precioRaw !== undefined && precioRaw !== '') {
        const precioNum = Number(precioRaw);
        if (Number.isNaN(precioNum) || !Number.isFinite(precioNum) || precioNum < 0) {
            const error = new Error('El precio no puede ser negativo y debe ser un valor numérico válido.');
            error.status = 400;
            throw error;
        }
        precio = precioNum;
    }

    // 6. Validación de categoría
    let idCategoria = null;
    if (idCategoriaRaw !== null && idCategoriaRaw !== undefined && idCategoriaRaw !== '') {
        const idCatNum = Number(idCategoriaRaw);
        if (!Number.isInteger(idCatNum) || idCatNum <= 0) {
            const error = new Error('Debe seleccionar una categoría de publicación válida.');
            error.status = 400;
            throw error;
        }
        const categoriaActiva = await categoriasRepository.obtenerPublicacionPorId(idCatNum);
        if (!categoriaActiva) {
            const error = new Error('La categoría seleccionada no existe o no se encuentra activa.');
            error.status = 400;
            throw error;
        }
        idCategoria = idCatNum;
    }

    // 7. Normalización de descripción y resolución de galería (máximo 4 imágenes)
    const descripcion = typeof descripcionRaw === 'string' && descripcionRaw.trim().length > 0
        ? descripcionRaw.trim()
        : null;

    const filasActuales = await publicacionesRepository.listarImagenesPorProducto(idPublicacion);
    const galeriaActual = normalizarGaleriaLectura(publicacion, filasActuales);
    const urlsActuales = galeriaActual.map((img) => img.url_imagen);

    const conservadasSolicitadas = parsearImagenesConservadas(payload.imagenes_conservadas);
    let urlsConservadas = [];

    if (conservadasSolicitadas !== null) {
        const vistas = new Set();
        for (const ref of conservadasSolicitadas) {
            const match = galeriaActual.find(
                (img) =>
                    img.url_imagen === ref ||
                    (img.id_imagen > 0 && String(img.id_imagen) === ref)
            );
            if (match && !vistas.has(match.url_imagen)) {
                vistas.add(match.url_imagen);
                urlsConservadas.push(match.url_imagen);
            }
        }
    } else if (listaArchivos.length === 0) {
        urlsConservadas = [...urlsActuales];
    }

    if (urlsConservadas.length + listaArchivos.length > MAX_GALERIA_PUBLICACION) {
        const error = new Error(
            `La publicación puede tener como máximo ${MAX_GALERIA_PUBLICACION} imágenes en total.`
        );
        error.status = 400;
        throw error;
    }

    const urlsNuevas = [];
    try {
        for (let i = 0; i < listaArchivos.length; i += 1) {
            const url = guardarImagenPublicacion(listaArchivos[i], {
                idEmprendimiento: publicacion.id_emprendimiento,
                nombreNegocio: emprendimiento ? emprendimiento.nombre : 'negocio',
                idProducto: idPublicacion,
                nombreProducto: nombre,
                orden: urlsConservadas.length + i + 1,
            });
            if (url) urlsNuevas.push(url);
        }

        const urlsFinales = [...urlsConservadas, ...urlsNuevas];
        const portadaUrl = urlsFinales[0] ?? null;

        // 8. Persistir actualización (fuerza estado = 'pendiente_revision')
        await publicacionesRepository.actualizarPorUsuarioYId(idUsuario, idPublicacion, {
            tipo: tipoNormalizado,
            nombre,
            descripcion,
            precio,
            id_categoria_publicacion: idCategoria,
            imagen_url: portadaUrl,
            actualizarImagen: true,
        });

        const imagenes = await publicacionesRepository.reemplazarImagenesProducto(
            idPublicacion,
            urlsFinales
        );

        // 9. Eliminar del disco únicamente las imágenes anteriores que ya no están referenciadas
        const conjuntoFinal = new Set(urlsFinales);
        for (const urlAnterior of urlsActuales) {
            if (!conjuntoFinal.has(urlAnterior)) {
                eliminarArchivoPorUrl(urlAnterior);
            }
        }

        return {
            id_producto: Number(idPublicacion),
            tipo: tipoNormalizado,
            nombre,
            descripcion,
            precio,
            id_categoria_publicacion: idCategoria,
            imagen_url: portadaUrl,
            imagenes,
            estado: 'pendiente_revision',
        };
    } catch (error) {
        for (const url of urlsNuevas) {
            eliminarArchivoPorUrl(url);
        }
        eliminarArchivosSubidos(listaArchivos);
        throw error;
    }
}

/**
 * Retira una publicación del emprendedor autenticado (HU-07).
 * - Verifica que la publicación existe (404) y pertenece al usuario (403).
 * - Soft delete: cambia estado a 'retirado' sin eliminación física.
 *
 * @param {number|string} idUsuario
 * @param {number|string} idPublicacion
 * @returns {Promise<{ message: string }>}
 */
async function retirarPublicacion(idUsuario, idPublicacion) {
    // 1. Verificar que la publicación existe
    const publicacion = await publicacionesRepository.obtenerPorId(idPublicacion);
    if (!publicacion) {
        const error = new Error('La publicación no existe.');
        error.status = 404;
        throw error;
    }

    // 2. Verificar que pertenece al usuario (RNF-02)
    const pertenece = await publicacionesRepository.obtenerPorIdYUsuario(idPublicacion, idUsuario);
    if (!pertenece) {
        const error = new Error('No tiene permisos para retirar esta publicación.');
        error.status = 403;
        throw error;
    }

    // 3. Idempotente: si ya está retirada, responder sin re-actualizar
    if (publicacion.estado === 'retirado') {
        return { message: 'La publicación ya se encuentra retirada.' };
    }

    await publicacionesRepository.retirarPorUsuarioYId(idUsuario, idPublicacion);
    return { message: 'Publicación retirada correctamente.' };
}

/**
 * Lista públicamente productos y servicios publicados pertenecientes a
 * emprendimientos publicados, aplicando filtros opcionales del catálogo.
 *
 * @param {object} [query={}]
 * @returns {Promise<Array<object>>}
 */
async function listarPublicacionesPublicas(query = {}) {
    const { q, categoria, tipo, precioMin, precioMax, orden } = query;
    return publicacionesRepository.listarPublicadas({
        q: typeof q === 'string' ? q : undefined,
        categoria,
        tipo: typeof tipo === 'string' ? tipo.trim().toLowerCase() : undefined,
        precioMin,
        precioMax,
        orden: typeof orden === 'string' ? orden.trim() : undefined,
    });
}

/**
 * Retorna el detalle público de un producto o servicio publicado junto con
 * la información comercial de su emprendimiento y hasta 4 publicaciones relacionadas.
 *
 * @param {number|string} idPublicacion
 * @returns {Promise<object>}
 */
async function obtenerPublicacionPublicaPorId(idPublicacion) {
    const idNum = Number(idPublicacion);
    if (!Number.isInteger(idNum) || idNum <= 0) {
        const error = new Error('El identificador de la publicación no es válido.');
        error.status = 400;
        throw error;
    }

    const publicacion = await publicacionesRepository.obtenerPublicadaPorId(idNum);
    if (!publicacion) {
        const error = new Error('La publicación solicitada no existe o no se encuentra publicada.');
        error.status = 404;
        throw error;
    }

    const [relacionados, filasImagenes] = await Promise.all([
        publicacionesRepository.listarRelacionadasPublicadas(
            publicacion.id_emprendimiento,
            idNum,
            4
        ),
        publicacionesRepository.listarImagenesPorProducto(idNum),
    ]);

    return {
        ...publicacion,
        precio: publicacion.precio !== null ? Number(publicacion.precio) : null,
        imagenes: normalizarGaleriaLectura(publicacion, filasImagenes),
        relacionados,
    };
}

module.exports = {
    crearPublicacion,
    actualizarPublicacion,
    retirarPublicacion,
    listarMisPublicaciones,
    listarPublicacionesPublicas,
    obtenerPublicacionPublicaPorId,
};

