'use strict';

const pool = require('../../database/pool');

/**
 * Inserta un nuevo reporte en la base de datos (HU-15).
 * El estado inicial es siempre 'pendiente'.
 *
 * @param {{
 *   id_reportante?: number|null,
 *   id_emprendimiento?: number|null,
 *   id_producto?: number|null,
 *   motivo: string,
 *   descripcion?: string|null
 * }} datos
 * @returns {Promise<number>} ID del reporte insertado
 */
async function crear(datos) {
    const {
        id_reportante = null,
        id_emprendimiento = null,
        id_producto = null,
        motivo,
        descripcion = null,
    } = datos;

    const [result] = await pool.execute(
        `INSERT INTO reportes
            (id_reportante, id_emprendimiento, id_producto, motivo, descripcion, estado)
         VALUES (?, ?, ?, ?, ?, 'pendiente')`,
        [
            id_reportante,
            id_emprendimiento,
            id_producto,
            motivo,
            descripcion,
        ]
    );

    return result.insertId;
}

/**
 * Verifica si un emprendimiento existe por su ID.
 *
 * @param {number} idEmprendimiento
 * @returns {Promise<boolean>}
 */
async function existeEmprendimiento(idEmprendimiento) {
    const [rows] = await pool.execute(
        `SELECT id_emprendimiento FROM emprendimientos WHERE id_emprendimiento = ?`,
        [idEmprendimiento]
    );
    return rows.length > 0;
}

/**
 * Verifica si un producto o servicio existe por su ID.
 *
 * @param {number} idProducto
 * @returns {Promise<boolean>}
 */
async function existeProducto(idProducto) {
    const [rows] = await pool.execute(
        `SELECT id_producto FROM productos_servicios WHERE id_producto = ?`,
        [idProducto]
    );
    return rows.length > 0;
}

module.exports = {
    crear,
    existeEmprendimiento,
    existeProducto,
};

