'use strict';

const reportesService = require('./reportes.service');

/**
 * POST /api/v1/reportes
 * Registra un reporte anónimo o de usuario autenticado sobre un negocio o publicación (HU-15).
 * - 201 Created → reporte creado correctamente en estado 'pendiente'
 * - 400 Bad Request → validación de campos, motivos o restricción de objetivo exclusivo
 * - 404 Not Found → si el negocio o producto a reportar no existe
 * - 429 Too Many Requests → tasa de peticiones excedida
 */
async function crear(req, res, next) {
    try {
        const {
            id_emprendimiento,
            id_producto,
            motivo,
            descripcion,
        } = req.body;

        const resultado = await reportesService.registrarReporte({
            id_reportante: req.user?.id || null,
            id_emprendimiento,
            id_producto,
            motivo,
            descripcion,
        });

        res.status(201).json({
            message: 'Reporte registrado correctamente. Será evaluado por el equipo de moderación.',
            data: resultado,
        });
    } catch (error) {
        if (error.status === 400 || error.status === 404) {
            return res.status(error.status).json({ message: error.message });
        }
        next(error);
    }
}

module.exports = {
    crear,
};

