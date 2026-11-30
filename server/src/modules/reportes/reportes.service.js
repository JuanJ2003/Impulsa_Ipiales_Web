'use strict';

const reportesRepository = require('./reportes.repository');

const MOTIVOS_VALIDOS = new Set([
    'informacion_enganosa',
    'suplantacion',
    'spam',
    'contenido_ofensivo',
    'posible_actividad_ilicita',
    'derechos_de_terceros',
    'otro',
]);

/**
 * Valida los datos y registra un nuevo reporte público (HU-15).
 * Cumple estrictamente con la restricción de base de datos 'chk_reportes_un_objetivo':
 * debe especificarse id_emprendimiento O id_producto, nunca ambos ni ninguno.
 *
 * @param {{
 *   id_reportante?: number|null,
 *   id_emprendimiento?: number|string|null,
 *   id_producto?: number|string|null,
 *   motivo: string,
 *   descripcion?: string|null
 * }} datos
 * @returns {Promise<{ id: number }>}
 */
async function registrarReporte(datos = {}) {
    const {
        id_reportante = null,
        id_emprendimiento,
        id_producto,
        motivo,
        descripcion,
    } = datos;

    // 1. Validación de objetivo exclusivo (chk_reportes_un_objetivo)
    const tieneEmprendimiento = id_emprendimiento !== undefined && id_emprendimiento !== null && id_emprendimiento !== '';
    const tieneProducto = id_producto !== undefined && id_producto !== null && id_producto !== '';

    if (!tieneEmprendimiento && !tieneProducto) {
        const error = new Error('Debe especificar un objetivo para el reporte (id_emprendimiento o id_producto).');
        error.status = 400;
        throw error;
    }

    if (tieneEmprendimiento && tieneProducto) {
        const error = new Error('Un reporte solo puede dirigirse a un objetivo a la vez (emprendimiento o producto/servicio, no ambos).');
        error.status = 400;
        throw error;
    }

    let idEmprendimientoNum = null;
    let idProductoNum = null;

    if (tieneEmprendimiento) {
        idEmprendimientoNum = Number(id_emprendimiento);
        if (!Number.isInteger(idEmprendimientoNum) || idEmprendimientoNum <= 0) {
            const error = new Error('El identificador del emprendimiento debe ser un número entero válido.');
            error.status = 400;
            throw error;
        }

        const existe = await reportesRepository.existeEmprendimiento(idEmprendimientoNum);
        if (!existe) {
            const error = new Error('El emprendimiento que intenta reportar no existe.');
            error.status = 404;
            throw error;
        }
    }

    if (tieneProducto) {
        idProductoNum = Number(id_producto);
        if (!Number.isInteger(idProductoNum) || idProductoNum <= 0) {
            const error = new Error('El identificador de la publicación debe ser un número entero válido.');
            error.status = 400;
            throw error;
        }

        const existe = await reportesRepository.existeProducto(idProductoNum);
        if (!existe) {
            const error = new Error('La publicación que intenta reportar no existe.');
            error.status = 404;
            throw error;
        }
    }

    // 2. Validación de motivo (según ENUM de base de datos)
    const motivoNormalizado = motivo ? String(motivo).trim() : '';
    if (!motivoNormalizado || !MOTIVOS_VALIDOS.has(motivoNormalizado)) {
        const error = new Error('Debe seleccionar un motivo válido para el reporte.');
        error.status = 400;
        throw error;
    }

    // 3. Validación de descripción opcional (máximo 1500 caracteres)
    let descripcionLimpia = null;
    if (descripcion !== undefined && descripcion !== null && typeof descripcion === 'string') {
        descripcionLimpia = descripcion.trim() || null;
        if (descripcionLimpia && descripcionLimpia.length > 1500) {
            const error = new Error('La descripción del reporte no puede superar los 1500 caracteres.');
            error.status = 400;
            throw error;
        }
    }

    const idInsertado = await reportesRepository.crear({
        id_reportante: id_reportante ? Number(id_reportante) : null,
        id_emprendimiento: idEmprendimientoNum,
        id_producto: idProductoNum,
        motivo: motivoNormalizado,
        descripcion: descripcionLimpia,
    });

    return { id: idInsertado };
}

module.exports = {
    registrarReporte,
    MOTIVOS_VALIDOS,
};

