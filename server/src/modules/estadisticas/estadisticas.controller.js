'use strict';

const estadisticasService = require('./estadisticas.service');

/**
 * POST /api/v1/estadisticas/visualizaciones
 * Registra una visualización pública deduplicada por sesión y ventana de 30 min (HU-17).
 * - 201 Created -> visualización insertada por primera vez en la ventana
 * - 200 OK -> visualización deduplicada (ya contabilizada en la ventana actual)
 * - 400 Bad Request -> objetivo faltante, doble o con formato inválido
 * - 404 Not Found -> emprendimiento/publicación inexistente o no publicado
 * - 429 Too Many Requests -> límite de tasa excedido
 */
async function registrarVisualizacion(req, res, next) {
    try {
        const { id_emprendimiento, id_producto } = req.body || {};
        const ip = req.ip || req.socket?.remoteAddress || 'unknown';
        const userAgent = req.headers['user-agent'] || '';

        const { registrada } = await estadisticasService.registrarVisualizacion({
            id_emprendimiento,
            id_producto,
            ip,
            userAgent,
        });

        const statusCode = registrada ? 201 : 200;
        const message = registrada
            ? 'Visualización registrada.'
            : 'Visualización ya contabilizada en la ventana actual.';

        return res.status(statusCode).json({
            message,
            registrada,
        });
    } catch (error) {
        if (error.status === 400 || error.status === 404) {
            return res.status(error.status).json({ message: error.message });
        }
        return next(error);
    }
}

/**
 * GET /api/v1/estadisticas/mi-negocio
 * Retorna las métricas consolidadas del emprendimiento del usuario autenticado (HU-18).
 * Aislado estrictamente por req.user.id (RNF-02 / CP-17).
 * - 200 OK -> resumen y métricas por publicación
 * - 401 Unauthorized -> token faltante o inválido
 * - 404 Not Found -> el usuario aún no tiene un emprendimiento registrado
 */
async function obtenerEstadisticasMiNegocio(req, res, next) {
    try {
        const data = await estadisticasService.obtenerEstadisticasMiNegocio(req.user.id);

        return res.status(200).json({ data });
    } catch (error) {
        if (error.status === 400 || error.status === 404) {
            return res.status(error.status).json({ message: error.message });
        }
        return next(error);
    }
}

module.exports = {
    registrarVisualizacion,
    obtenerEstadisticasMiNegocio,
};
