'use strict';

const pool = require('../../database/pool');

/**
 * Retorna la lista de emprendimientos en estado 'publicado' (HU-08 / HU-12).
 * Permite filtrar opcionalmente por término de búsqueda (q) y categoría comercial.
 * Utiliza consultas parametrizadas para neutralizar cualquier inyección SQL.
 *
 * @param {{ q?: string, categoria?: number|string }} [filtros={}]
 * @returns {Promise<Array>}
 */
async function obtenerEmprendimientosPublicados(filtros = {}) {
    const { q, categoria } = filtros;
    const condiciones = ["e.estado = 'publicado'"];
    const params = [];

    if (q && typeof q === 'string' && q.trim().length > 0) {
        condiciones.push("e.nombre LIKE CONCAT('%', ?, '%')");
        params.push(q.trim());
    }

    if (categoria !== undefined && categoria !== null && categoria !== '') {
        const idCat = Number(categoria);
        if (Number.isInteger(idCat) && idCat > 0) {
            condiciones.push("e.id_categoria_emprendimiento = ?");
            params.push(idCat);
        }
    }

    const whereClause = condiciones.join(' AND ');
    const query = `
        SELECT
            e.id_emprendimiento AS id,
            e.nombre,
            e.descripcion,
            e.imagen_url,
            ce.nombre AS categoria
        FROM emprendimientos e
        LEFT JOIN categorias_emprendimientos ce
            ON ce.id_categoria_emprendimiento = e.id_categoria_emprendimiento
        WHERE ${whereClause}
        ORDER BY e.nombre ASC
    `;

    const [rows] = await pool.execute(query, params);
    return rows;
}

/**
 * Retorna el emprendimiento de un usuario cruzando su categoría.
 * Si no existe, retorna undefined.
 *
 * @param {number|string} idUsuario
 * @returns {Promise<object|undefined>}
 */
async function obtenerPorUsuario(idUsuario) {
    const [rows] = await pool.execute(
        `SELECT
            e.id_emprendimiento,
            e.id_usuario,
            e.nombre,
            e.descripcion,
            e.telefono,
            e.correo_contacto,
            e.whatsapp,
            e.instagram_url,
            e.facebook_url,
            e.sitio_web_url,
            e.imagen_url,
            e.estado,
            e.fecha_creacion,
            e.actualizado_en,
            e.id_categoria_emprendimiento,
            c.nombre AS nombre_categoria
        FROM emprendimientos e
        LEFT JOIN categorias_emprendimientos c
            ON e.id_categoria_emprendimiento = c.id_categoria_emprendimiento
        WHERE e.id_usuario = ?`,
        [idUsuario]
    );

    return rows[0];
}

/**
 * Inserta un nuevo emprendimiento para el usuario indicado.
 * Solo persiste los campos permitidos en el MVP (HU-03).
 * El estado se fuerza siempre a 'pendiente_revision'.
 *
 * @param {number|string} idUsuario
 * @param {{
 *   nombre: string,
 *   descripcion?: string,
 *   id_categoria_emprendimiento?: number,
 *   telefono_contacto?: string,
 *   correo_contacto?: string,
 *   enlaces_redes?: object|string
 * }} datos
 * @returns {Promise<number>} id del emprendimiento insertado
 */
async function crear(idUsuario, datos) {
    const {
        nombre,
        descripcion = null,
        id_categoria_emprendimiento = null,
        telefono_contacto = null,
        correo_contacto = null,
        enlaces_redes = null,
    } = datos;

    // Normalizar enlaces_redes a objeto para extraer las URLs de cada red
    let redes = {};
    if (enlaces_redes) {
        if (typeof enlaces_redes === 'string') {
            try {
                redes = JSON.parse(enlaces_redes);
            } catch {
                // Si no es JSON válido se ignora sin lanzar error al cliente
                redes = {};
            }
        } else if (typeof enlaces_redes === 'object') {
            redes = enlaces_redes;
        }
    }

    const whatsapp       = redes.whatsapp       ?? datos.whatsapp       ?? null;
    const instagram_url  = redes.instagram_url  ?? datos.instagram_url  ?? null;
    const facebook_url   = redes.facebook_url   ?? datos.facebook_url   ?? null;
    const sitio_web_url  = redes.sitio_web_url  ?? datos.sitio_web_url  ?? null;

    const [result] = await pool.execute(
        `INSERT INTO emprendimientos
            (id_usuario, nombre, descripcion, id_categoria_emprendimiento,
             telefono, correo_contacto, whatsapp, instagram_url, facebook_url,
             sitio_web_url, imagen_url, estado)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pendiente_revision')`,
        [
            idUsuario,
            nombre,
            descripcion,
            id_categoria_emprendimiento,
            telefono_contacto,
            correo_contacto,
            whatsapp,
            instagram_url,
            facebook_url,
            sitio_web_url,
            datos.imagen_url ?? null,
        ]
    );

    return result.insertId;
}

/**
 * Actualiza el emprendimiento perteneciente al usuario autenticado (HU-04).
 * Regla de negocio: fuerza el estado a 'pendiente_revision' para moderación.
 *
 * @param {number|string} idUsuario
 * @param {{
 *   nombre: string,
 *   descripcion?: string,
 *   id_categoria_emprendimiento?: number,
 *   telefono_contacto?: string,
 *   correo_contacto?: string,
 *   enlaces_redes?: object|string
 * }} datos
 * @returns {Promise<number>} cantidad de filas modificadas
 */
async function actualizarPorUsuario(idUsuario, datos) {
    const {
        nombre,
        descripcion = null,
        id_categoria_emprendimiento = null,
        telefono_contacto = null,
        correo_contacto = null,
        enlaces_redes = null,
    } = datos;

    let redes = {};
    if (enlaces_redes) {
        if (typeof enlaces_redes === 'string') {
            try {
                redes = JSON.parse(enlaces_redes);
            } catch {
                redes = {};
            }
        } else if (typeof enlaces_redes === 'object') {
            redes = enlaces_redes;
        }
    }

    const whatsapp       = redes.whatsapp       ?? datos.whatsapp       ?? null;
    const instagram_url  = redes.instagram_url  ?? datos.instagram_url  ?? null;
    const facebook_url   = redes.facebook_url   ?? datos.facebook_url   ?? null;
    const sitio_web_url  = redes.sitio_web_url  ?? datos.sitio_web_url  ?? null;

    const [result] = await pool.execute(
        `UPDATE emprendimientos
         SET
             nombre = ?,
             descripcion = ?,
             id_categoria_emprendimiento = ?,
             telefono = ?,
             correo_contacto = ?,
             whatsapp = ?,
             instagram_url = ?,
             facebook_url = ?,
             sitio_web_url = ?,
             imagen_url = COALESCE(?, imagen_url),
             estado = 'pendiente_revision'
         WHERE id_usuario = ?`,
        [
            nombre,
            descripcion,
            id_categoria_emprendimiento,
            telefono_contacto,
            correo_contacto,
            whatsapp,
            instagram_url,
            facebook_url,
            sitio_web_url,
            datos.imagen_url ?? null,
            idUsuario,
        ]
    );

    return result.affectedRows;
}

async function actualizarImagenPorId(idEmprendimiento, imagenUrl) {
    await pool.execute(
        `UPDATE emprendimientos
         SET imagen_url = ?
         WHERE id_emprendimiento = ?`,
        [imagenUrl, idEmprendimiento]
    );
}

/**
 * Retorna los datos comerciales de un emprendimiento publicado por su ID (HU-09).
 * Si no existe o su estado no es 'publicado', retorna undefined.
 *
 * @param {number|string} idEmprendimiento
 * @returns {Promise<object|undefined>}
 */
async function obtenerEmprendimientoPublicadoPorId(idEmprendimiento) {
    const [rows] = await pool.execute(
        `SELECT
            e.id_emprendimiento AS id,
            e.id_emprendimiento,
            e.nombre,
            e.descripcion,
            e.telefono,
            e.correo_contacto,
            e.direccion,
            e.whatsapp,
            e.instagram_url,
            e.facebook_url,
            e.sitio_web_url,
            e.imagen_url,
            e.estado,
            e.fecha_publicacion,
            ce.nombre AS categoria
        FROM emprendimientos e
        LEFT JOIN categorias_emprendimientos ce
            ON ce.id_categoria_emprendimiento = e.id_categoria_emprendimiento
        WHERE e.id_emprendimiento = ? AND e.estado = 'publicado'`,
        [idEmprendimiento]
    );

    return rows[0];
}

/**
 * Retorna las publicaciones (productos/servicios) en estado 'publicado'
 * pertenecientes a un emprendimiento (HU-09).
 *
 * @param {number|string} idEmprendimiento
 * @returns {Promise<Array<object>>}
 */
async function obtenerPublicacionesPorEmprendimiento(idEmprendimiento) {
    const [rows] = await pool.execute(
        `SELECT
            p.id_producto AS id,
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
            cp.nombre AS nombre_categoria
        FROM productos_servicios p
        LEFT JOIN categorias_publicaciones cp
            ON p.id_categoria_publicacion = cp.id_categoria_publicacion
        WHERE p.id_emprendimiento = ? AND p.estado = 'publicado'
        ORDER BY p.fecha_creacion DESC`,
        [idEmprendimiento]
    );

    return rows;
}

module.exports = {
    obtenerEmprendimientosPublicados,
    obtenerPorUsuario,
    crear,
    actualizarPorUsuario,
    actualizarImagenPorId,
    obtenerEmprendimientoPublicadoPorId,
    obtenerPublicacionesPorEmprendimiento,
};