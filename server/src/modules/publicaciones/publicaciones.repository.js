'use strict';

const pool = require('../../database/pool');

let promesaTablaImagenes = null;

async function asegurarTablaProductoImagenes() {
    if (!promesaTablaImagenes) {
        promesaTablaImagenes = pool
            .execute(
                `CREATE TABLE IF NOT EXISTS producto_imagenes (
                    id_imagen BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                    id_producto BIGINT UNSIGNED NOT NULL,
                    url_imagen VARCHAR(500) NOT NULL,
                    orden TINYINT UNSIGNED NOT NULL DEFAULT 1,
                    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (id_imagen),
                    INDEX idx_producto_imagenes_producto_orden (id_producto, orden),
                    CONSTRAINT fk_producto_imagenes_producto
                        FOREIGN KEY (id_producto) REFERENCES productos_servicios (id_producto)
                        ON DELETE CASCADE
                ) ENGINE=InnoDB`
            )
            .catch((error) => {
                promesaTablaImagenes = null;
                if (
                    error &&
                    (error.code === 'ER_TABLEACCESS_DENIED_ERROR' ||
                        error.code === 'ER_DBACCESS_DENIED_ERROR')
                ) {
                    return;
                }
                throw error;
            });
    }

    await promesaTablaImagenes;
}

// Asegura la tabla de galería de forma segura al cargar el módulo.
asegurarTablaProductoImagenes().catch(() => {});

/**
 * Inserta una nueva publicación (producto o servicio) para el emprendimiento indicado.
 * El estado se fuerza siempre a 'pendiente_revision' para moderación (HU-05).
 *
 * @param {number|string} idEmprendimiento
 * @param {{
 *   id_categoria_publicacion?: number|null,
 *   tipo: 'producto'|'servicio',
 *   nombre: string,
 *   descripcion?: string|null,
 *   precio?: number|null,
 *   imagen_url?: string|null
 * }} datos
 * @returns {Promise<number>} id del producto/servicio insertado
 */
async function crear(idEmprendimiento, datos) {
    const {
        id_categoria_publicacion = null,
        tipo,
        nombre,
        descripcion = null,
        precio = null,
        imagen_url = null,
    } = datos;

    const [result] = await pool.execute(
        `INSERT INTO productos_servicios
            (id_emprendimiento, id_categoria_publicacion, tipo, nombre,
             descripcion, precio, imagen_url, estado)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pendiente_revision')`,
        [
            idEmprendimiento,
            id_categoria_publicacion,
            tipo,
            nombre,
            descripcion,
            precio,
            imagen_url,
        ]
    );

    return result.insertId;
}

/**
 * Obtiene una publicación por su ID cruzando con la categoría.
 *
 * @param {number|string} idProducto
 * @returns {Promise<object|undefined>}
 */
async function obtenerPorId(idProducto) {
    const [rows] = await pool.execute(
        `SELECT
            p.id_producto,
            p.id_emprendimiento,
            p.id_categoria_publicacion,
            p.tipo,
            p.nombre,
            p.descripcion,
            p.precio,
            p.imagen_url,
            p.estado,
            p.fecha_publicacion,
            p.fecha_creacion,
            p.actualizado_en,
            cp.nombre AS nombre_categoria
        FROM productos_servicios p
        LEFT JOIN categorias_publicaciones cp
            ON p.id_categoria_publicacion = cp.id_categoria_publicacion
        WHERE p.id_producto = ?`,
        [idProducto]
    );

    return rows[0];
}

/**
 * Lista las publicaciones pertenecientes a un emprendimiento.
 *
 * @param {number|string} idEmprendimiento
 * @returns {Promise<Array<object>>}
 */
async function listarPorEmprendimiento(idEmprendimiento) {
    const [rows] = await pool.execute(
        `SELECT
            p.id_producto,
            p.id_emprendimiento,
            p.id_categoria_publicacion,
            p.tipo,
            p.nombre,
            p.descripcion,
            p.precio,
            p.imagen_url,
            p.estado,
            p.fecha_publicacion,
            p.fecha_creacion,
            p.actualizado_en,
            cp.nombre AS nombre_categoria
        FROM productos_servicios p
        LEFT JOIN categorias_publicaciones cp
            ON p.id_categoria_publicacion = cp.id_categoria_publicacion
        WHERE p.id_emprendimiento = ?
        ORDER BY p.fecha_creacion DESC`,
        [idEmprendimiento]
    );

    return rows;
}

/**
 * Obtiene una publicación verificando también la propiedad del usuario (para validar existencia y titularidad).
 *
 * @param {number|string} idProducto
 * @param {number|string} idUsuario
 * @returns {Promise<object|undefined>}
 */
async function obtenerPorIdYUsuario(idProducto, idUsuario) {
    const [rows] = await pool.execute(
        `SELECT p.id_producto, p.id_emprendimiento, p.estado
        FROM productos_servicios p
        JOIN emprendimientos e ON p.id_emprendimiento = e.id_emprendimiento
        WHERE p.id_producto = ? AND e.id_usuario = ?`,
        [idProducto, idUsuario]
    );

    return rows[0];
}

/**
 * Actualiza una publicación garantizando que pertenece al usuario autenticado (RNF-02).
 * Fuerza estado = 'pendiente_revision' para re-moderación del contenido modificado.
 *
 * @param {number|string} idUsuario
 * @param {number|string} idProducto
 * @param {{
 *   tipo: 'producto'|'servicio',
 *   nombre: string,
 *   descripcion?: string|null,
 *   precio?: number|null,
 *   id_categoria_publicacion?: number|null
 * }} datos
 * @returns {Promise<number>} affectedRows
 */
async function actualizarPorUsuarioYId(idUsuario, idProducto, datos) {
    const {
        tipo,
        nombre,
        descripcion = null,
        precio = null,
        id_categoria_publicacion = null,
        imagen_url = null,
        actualizarImagen = false,
    } = datos;

    const expresionImagen = actualizarImagen
        ? 'p.imagen_url = ?,'
        : 'p.imagen_url = COALESCE(?, p.imagen_url),';

    const [result] = await pool.execute(
        `UPDATE productos_servicios p
         JOIN emprendimientos e ON p.id_emprendimiento = e.id_emprendimiento
         SET
             p.tipo                     = ?,
             p.nombre                   = ?,
             p.descripcion              = ?,
             p.precio                   = ?,
             p.id_categoria_publicacion = ?,
             ${expresionImagen}
             p.estado                   = 'pendiente_revision'
         WHERE p.id_producto = ? AND e.id_usuario = ?`,
        [tipo, nombre, descripcion, precio, id_categoria_publicacion, imagen_url, idProducto, idUsuario]
    );

    return result.affectedRows;
}

async function actualizarImagenPortada(idProducto, imagenUrl) {
    await pool.execute(
        `UPDATE productos_servicios
         SET imagen_url = ?
         WHERE id_producto = ?`,
        [imagenUrl, idProducto]
    );
}

async function listarImagenesPorProducto(idProducto) {
    await asegurarTablaProductoImagenes();
    const [rows] = await pool.execute(
        `SELECT id_imagen, id_producto, url_imagen, orden
         FROM producto_imagenes
         WHERE id_producto = ?
         ORDER BY orden ASC, id_imagen ASC`,
        [idProducto]
    );
    return rows.map((r) => ({
        id_imagen: r.id_imagen,
        url_imagen: r.url_imagen,
        orden: Number(r.orden),
    }));
}

async function listarImagenesPorProductos(idsProductos) {
    const mapa = new Map();
    if (!Array.isArray(idsProductos) || idsProductos.length === 0) {
        return mapa;
    }

    await asegurarTablaProductoImagenes();
    const placeholders = idsProductos.map(() => '?').join(', ');
    const [rows] = await pool.execute(
        `SELECT id_imagen, id_producto, url_imagen, orden
         FROM producto_imagenes
         WHERE id_producto IN (${placeholders})
         ORDER BY id_producto ASC, orden ASC, id_imagen ASC`,
        idsProductos
    );

    for (const r of rows) {
        if (!mapa.has(r.id_producto)) {
            mapa.set(r.id_producto, []);
        }
        mapa.get(r.id_producto).push({
            id_imagen: r.id_imagen,
            url_imagen: r.url_imagen,
            orden: Number(r.orden),
        });
    }

    return mapa;
}

async function reemplazarImagenesProducto(idProducto, urlsOrdenadas) {
    await asegurarTablaProductoImagenes();
    await pool.execute(
        `DELETE FROM producto_imagenes WHERE id_producto = ?`,
        [idProducto]
    );

    if (Array.isArray(urlsOrdenadas) && urlsOrdenadas.length > 0) {
        for (let i = 0; i < urlsOrdenadas.length; i += 1) {
            await pool.execute(
                `INSERT INTO producto_imagenes (id_producto, url_imagen, orden)
                 VALUES (?, ?, ?)`,
                [idProducto, urlsOrdenadas[i], i + 1]
            );
        }
    }

    return listarImagenesPorProducto(idProducto);
}

/**
 * Retira una publicación (soft delete) cambiando su estado a 'retirado'.
 * Garantiza la propiedad mediante JOIN con emprendimientos por id_usuario (RNF-02).
 *
 * @param {number|string} idUsuario
 * @param {number|string} idProducto
 * @returns {Promise<number>} affectedRows
 */
async function retirarPorUsuarioYId(idUsuario, idProducto) {
    const [result] = await pool.execute(
        `UPDATE productos_servicios p
         JOIN emprendimientos e ON p.id_emprendimiento = e.id_emprendimiento
         SET p.estado = 'retirado'
         WHERE p.id_producto = ? AND e.id_usuario = ?`,
        [idProducto, idUsuario]
    );

    return result.affectedRows;
}

const ORDENES_CATALOGO = {
    recientes: 'COALESCE(p.fecha_publicacion, p.fecha_creacion) DESC, p.id_producto DESC',
    precio_asc: '(p.precio IS NULL) ASC, p.precio ASC, p.id_producto DESC',
    precio_desc: '(p.precio IS NULL) ASC, p.precio DESC, p.id_producto DESC',
    nombre_asc: 'p.nombre ASC, p.id_producto DESC',
};

/**
 * Lista todas las publicaciones en estado 'publicado' cuyo emprendimiento
 * padre también esté 'publicado', aplicando filtros opcionales de catálogo.
 *
 * @param {{
 *   q?: string,
 *   categoria?: number|string,
 *   tipo?: 'producto'|'servicio'|string,
 *   precioMin?: number|string,
 *   precioMax?: number|string,
 *   orden?: string
 * }} [filtros={}]
 * @returns {Promise<Array<object>>}
 */
async function listarPublicadas(filtros = {}) {
    const { q, categoria, tipo, precioMin, precioMax, orden } = filtros;
    const condiciones = ["p.estado = 'publicado'", "e.estado = 'publicado'"];
    const params = [];

    if (typeof q === 'string' && q.trim().length > 0) {
        const termino = q.trim();
        condiciones.push(
            "(p.nombre LIKE CONCAT('%', ?, '%') OR COALESCE(p.descripcion, '') LIKE CONCAT('%', ?, '%') OR e.nombre LIKE CONCAT('%', ?, '%'))"
        );
        params.push(termino, termino, termino);
    }

    if (categoria !== undefined && categoria !== null && categoria !== '') {
        const idCat = Number(categoria);
        if (Number.isInteger(idCat) && idCat > 0) {
            condiciones.push(
                '(p.id_categoria_publicacion = ? OR (p.id_categoria_publicacion IS NULL AND e.id_categoria_emprendimiento = ?))'
            );
            params.push(idCat, idCat);
        }
    }

    if (tipo === 'producto' || tipo === 'servicio') {
        condiciones.push('p.tipo = ?');
        params.push(tipo);
    }

    if (precioMin !== undefined && precioMin !== null && precioMin !== '') {
        const min = Number(precioMin);
        if (Number.isFinite(min) && min >= 0) {
            condiciones.push('p.precio IS NOT NULL AND p.precio >= ?');
            params.push(min);
        }
    }

    if (precioMax !== undefined && precioMax !== null && precioMax !== '') {
        const max = Number(precioMax);
        if (Number.isFinite(max) && max >= 0) {
            condiciones.push('p.precio IS NOT NULL AND p.precio <= ?');
            params.push(max);
        }
    }

    const orderBy = ORDENES_CATALOGO[orden] || ORDENES_CATALOGO.recientes;

    const [rows] = await pool.execute(
        `SELECT
            p.id_producto,
            p.nombre,
            p.descripcion,
            p.tipo,
            p.precio,
            p.imagen_url,
            p.id_emprendimiento,
            e.nombre AS nombre_emprendimiento,
            COALESCE(p.id_categoria_publicacion, e.id_categoria_emprendimiento) AS id_categoria,
            COALESCE(cp.nombre, ce.nombre) AS nombre_categoria,
            p.fecha_publicacion,
            p.fecha_creacion
        FROM productos_servicios p
        JOIN emprendimientos e
            ON p.id_emprendimiento = e.id_emprendimiento
        LEFT JOIN categorias_publicaciones cp
            ON p.id_categoria_publicacion = cp.id_categoria_publicacion
        LEFT JOIN categorias_emprendimientos ce
            ON e.id_categoria_emprendimiento = ce.id_categoria_emprendimiento
        WHERE ${condiciones.join(' AND ')}
        ORDER BY ${orderBy}`,
        params
    );

    return rows;
}

/**
 * Obtiene el detalle público de una publicación en estado 'publicado' cuyo
 * emprendimiento padre también esté 'publicado', incluyendo los datos de
 * contacto del emprendimiento.
 *
 * @param {number|string} idProducto
 * @returns {Promise<object|undefined>}
 */
async function obtenerPublicadaPorId(idProducto) {
    const [rows] = await pool.execute(
        `SELECT
            p.id_producto,
            p.id_emprendimiento,
            p.id_categoria_publicacion,
            p.tipo,
            p.nombre,
            p.descripcion,
            p.precio,
            p.imagen_url,
            p.estado,
            p.fecha_publicacion,
            p.fecha_creacion,
            COALESCE(p.id_categoria_publicacion, e.id_categoria_emprendimiento) AS id_categoria,
            COALESCE(cp.nombre, ce.nombre) AS nombre_categoria,
            e.nombre AS nombre_emprendimiento,
            e.descripcion AS descripcion_emprendimiento,
            e.imagen_url AS imagen_emprendimiento,
            e.telefono AS telefono_emprendimiento,
            e.whatsapp AS whatsapp_emprendimiento,
            e.correo_contacto AS correo_emprendimiento,
            e.direccion AS direccion_emprendimiento,
            e.instagram_url AS instagram_emprendimiento,
            e.facebook_url AS facebook_emprendimiento,
            e.sitio_web_url AS sitio_web_emprendimiento
        FROM productos_servicios p
        JOIN emprendimientos e
            ON p.id_emprendimiento = e.id_emprendimiento
        LEFT JOIN categorias_publicaciones cp
            ON p.id_categoria_publicacion = cp.id_categoria_publicacion
        LEFT JOIN categorias_emprendimientos ce
            ON e.id_categoria_emprendimiento = ce.id_categoria_emprendimiento
        WHERE p.id_producto = ?
          AND p.estado = 'publicado'
          AND e.estado = 'publicado'
        LIMIT 1`,
        [idProducto]
    );

    return rows[0];
}

/**
 * Lista hasta `limite` publicaciones adicionales en estado 'publicado'
 * del mismo emprendimiento, excluyendo la publicación actual.
 *
 * @param {number|string} idEmprendimiento
 * @param {number|string} idProductoExcluir
 * @param {number} [limite=4]
 * @returns {Promise<Array<object>>}
 */
async function listarRelacionadasPublicadas(idEmprendimiento, idProductoExcluir, limite = 4) {
    const lim = Math.max(1, Math.min(12, Number(limite) || 4));
    const [rows] = await pool.execute(
        `SELECT
            p.id_producto,
            p.nombre,
            p.descripcion,
            p.tipo,
            p.precio,
            p.imagen_url,
            p.id_emprendimiento,
            e.nombre AS nombre_emprendimiento,
            COALESCE(p.id_categoria_publicacion, e.id_categoria_emprendimiento) AS id_categoria,
            COALESCE(cp.nombre, ce.nombre) AS nombre_categoria,
            p.fecha_publicacion,
            p.fecha_creacion
        FROM productos_servicios p
        JOIN emprendimientos e
            ON p.id_emprendimiento = e.id_emprendimiento
        LEFT JOIN categorias_publicaciones cp
            ON p.id_categoria_publicacion = cp.id_categoria_publicacion
        LEFT JOIN categorias_emprendimientos ce
            ON e.id_categoria_emprendimiento = ce.id_categoria_emprendimiento
        WHERE p.id_emprendimiento = ?
          AND p.id_producto <> ?
          AND p.estado = 'publicado'
          AND e.estado = 'publicado'
        ORDER BY COALESCE(p.fecha_publicacion, p.fecha_creacion) DESC, p.id_producto DESC
        LIMIT ${lim}`,
        [idEmprendimiento, idProductoExcluir]
    );

    return rows;
}

module.exports = {
    asegurarTablaProductoImagenes,
    crear,
    obtenerPorId,
    obtenerPorIdYUsuario,
    listarPorEmprendimiento,
    obtenerPorEmprendimiento: listarPorEmprendimiento,
    actualizarPorUsuarioYId,
    actualizarImagenPortada,
    listarImagenesPorProducto,
    listarImagenesPorProductos,
    reemplazarImagenesProducto,
    retirarPorUsuarioYId,
    listarPublicadas,
    obtenerPublicadaPorId,
    listarRelacionadasPublicadas,
};

