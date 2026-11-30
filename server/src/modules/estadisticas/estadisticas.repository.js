'use strict';

const pool = require('../../database/pool');

/**
 * Verifica si un emprendimiento existe y está en estado 'publicado' (HU-17).
 *
 * @param {number} idEmprendimiento
 * @returns {Promise<boolean>}
 */
async function existeEmprendimientoPublicado(idEmprendimiento) {
    const [rows] = await pool.execute(
        `SELECT id_emprendimiento
         FROM emprendimientos
         WHERE id_emprendimiento = ?
           AND estado = 'publicado'
         LIMIT 1`,
        [idEmprendimiento]
    );

    return rows.length > 0;
}

/**
 * Verifica si una publicación existe, está 'publicado' y su emprendimiento
 * asociado también se encuentra 'publicado' (HU-17).
 *
 * @param {number} idProducto
 * @returns {Promise<boolean>}
 */
async function existeProductoPublicado(idProducto) {
    const [rows] = await pool.execute(
        `SELECT ps.id_producto
         FROM productos_servicios ps
         INNER JOIN emprendimientos e
           ON e.id_emprendimiento = ps.id_emprendimiento
         WHERE ps.id_producto = ?
           AND ps.estado = 'publicado'
           AND e.estado = 'publicado'
         LIMIT 1`,
        [idProducto]
    );

    return rows.length > 0;
}

/**
 * Inserta una visualización deduplicada por sesión y ventana de 30 minutos (HU-17).
 * Aprovecha las claves únicas uq_vista_emprendimiento_sesion_ventana y
 * uq_vista_producto_sesion_ventana mediante INSERT IGNORE.
 *
 * @param {{
 *   id_emprendimiento: number|null,
 *   id_producto: number|null,
 *   session_hash: string,
 *   ventana_inicio: string
 * }} datos
 * @returns {Promise<boolean>} true si se insertó un nuevo registro, false si fue deduplicada
 */
async function registrarVisualizacion(datos) {
    const {
        id_emprendimiento = null,
        id_producto = null,
        session_hash,
        ventana_inicio,
    } = datos;

    const [result] = await pool.execute(
        `INSERT IGNORE INTO visualizaciones
            (id_emprendimiento, id_producto, session_hash, ventana_inicio)
         VALUES (?, ?, ?, ?)`,
        [id_emprendimiento, id_producto, session_hash, ventana_inicio]
    );

    return result.affectedRows > 0;
}

/**
 * Obtiene el emprendimiento perteneciente a un usuario autenticado (HU-18).
 *
 * @param {number} idUsuario
 * @returns {Promise<{ id_emprendimiento: number, nombre: string, estado: string }|null>}
 */
async function obtenerEmprendimientoPorUsuario(idUsuario) {
    const [rows] = await pool.execute(
        `SELECT id_emprendimiento, nombre, estado
         FROM emprendimientos
         WHERE id_usuario = ?
         LIMIT 1`,
        [idUsuario]
    );

    return rows[0] || null;
}

/**
 * Obtiene los totales y acumulados temporales de visualizaciones del perfil (HU-18).
 *
 * @param {number} idEmprendimiento
 * @returns {Promise<{
 *   totalVisitasPerfil: number,
 *   visitasUltimos7Dias: number,
 *   visitasUltimos30Dias: number
 * }>}
 */
async function obtenerResumenPerfil(idEmprendimiento) {
    const [rows] = await pool.execute(
        `SELECT
            COUNT(*) AS total_visitas_perfil,
            COALESCE(SUM(CASE WHEN fecha_visualizacion >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 ELSE 0 END), 0) AS visitas_ultimos_7_dias,
            COALESCE(SUM(CASE WHEN fecha_visualizacion >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 ELSE 0 END), 0) AS visitas_ultimos_30_dias
         FROM visualizaciones
         WHERE id_emprendimiento = ?`,
        [idEmprendimiento]
    );

    const fila = rows[0] || {};
    return {
        totalVisitasPerfil: Number(fila.total_visitas_perfil || 0),
        visitasUltimos7Dias: Number(fila.visitas_ultimos_7_dias || 0),
        visitasUltimos30Dias: Number(fila.visitas_ultimos_30_dias || 0),
    };
}

/**
 * Obtiene el resumen agregado de publicaciones activas y vistas de productos (HU-18).
 *
 * @param {number} idEmprendimiento
 * @returns {Promise<{
 *   totalVistaProductos: number,
 *   publicacionesActivas: number
 * }>}
 */
async function obtenerResumenPublicaciones(idEmprendimiento) {
    const [[activasRow]] = await pool.execute(
        `SELECT COUNT(*) AS publicaciones_activas
         FROM productos_servicios
         WHERE id_emprendimiento = ?
           AND estado = 'publicado'`,
        [idEmprendimiento]
    );

    const [[vistasRow]] = await pool.execute(
        `SELECT COUNT(v.id_visualizacion) AS total_vista_productos
         FROM visualizaciones v
         INNER JOIN productos_servicios ps
           ON ps.id_producto = v.id_producto
         WHERE ps.id_emprendimiento = ?`,
        [idEmprendimiento]
    );

    return {
        totalVistaProductos: Number(vistasRow?.total_vista_productos || 0),
        publicacionesActivas: Number(activasRow?.publicaciones_activas || 0),
    };
}

/**
 * Lista las métricas de visualización por cada publicación del emprendimiento (HU-18).
 *
 * @param {number} idEmprendimiento
 * @returns {Promise<Array<{
 *   id_producto: number,
 *   nombre: string,
 *   tipo: string,
 *   estado: string,
 *   total_vistas: number,
 *   vistas_ultimos_30_dias: number
 * }>>}
 */
async function obtenerMetricasPorPublicacion(idEmprendimiento) {
    const [rows] = await pool.execute(
        `SELECT
            ps.id_producto,
            ps.nombre,
            ps.tipo,
            ps.estado,
            COUNT(v.id_visualizacion) AS total_vistas,
            COALESCE(SUM(CASE WHEN v.fecha_visualizacion >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 ELSE 0 END), 0) AS vistas_ultimos_30_dias
         FROM productos_servicios ps
         LEFT JOIN visualizaciones v
           ON v.id_producto = ps.id_producto
         WHERE ps.id_emprendimiento = ?
         GROUP BY ps.id_producto, ps.nombre, ps.tipo, ps.estado
         ORDER BY total_vistas DESC, ps.id_producto ASC`,
        [idEmprendimiento]
    );

    return rows.map((row) => ({
        id_producto: Number(row.id_producto),
        nombre: row.nombre,
        tipo: row.tipo,
        estado: row.estado,
        total_vistas: Number(row.total_vistas || 0),
        vistas_ultimos_30_dias: Number(row.vistas_ultimos_30_dias || 0),
    }));
}

module.exports = {
    existeEmprendimientoPublicado,
    existeProductoPublicado,
    registrarVisualizacion,
    obtenerEmprendimientoPorUsuario,
    obtenerResumenPerfil,
    obtenerResumenPublicaciones,
    obtenerMetricasPorPublicacion,
};
