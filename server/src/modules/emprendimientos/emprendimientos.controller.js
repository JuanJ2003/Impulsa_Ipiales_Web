'use strict';

const emprendimientosService = require('./emprendimientos.service');
const { eliminarArchivoFisico } = require('../../middlewares/upload-imagen');

/**
 * GET /api/v1/emprendimientos/mi-perfil
 * Retorna el emprendimiento del usuario autenticado.
 * - 200 OK  → datos del emprendimiento
 * - 404 Not Found → el usuario no tiene emprendimiento (el frontend muestra el formulario)
 */
async function obtenerMiPerfil(req, res, next) {
    try {
        const emprendimiento = await emprendimientosService.obtenerPorUsuario(req.user.id);
        res.status(200).json({ data: emprendimiento });
    } catch (error) {
        if (error.status === 404) {
            return res.status(404).json({ message: error.message });
        }
        next(error);
    }
}

/**
 * POST /api/v1/emprendimientos
 * Crea el perfil de emprendimiento para el usuario autenticado (HU-03).
 * - 201 Created  → emprendimiento creado con estado 'pendiente_revision'
 * - 400 Bad Request → validación de campos obligatorios
 * - 409 Conflict → ya existe un emprendimiento para este usuario
 */
async function crear(req, res, next) {
    try {
        const resultado = await emprendimientosService.registrar(req.user.id, req.body, req.file || null);
        res.status(201).json({
            message: 'Emprendimiento registrado correctamente. Quedará en revisión antes de publicarse.',
            data: resultado,
        });
    } catch (error) {
        if (req.file && req.file.path) {
            eliminarArchivoFisico(req.file.path);
        }
        if (error.status === 400) {
            return res.status(400).json({ message: error.message });
        }
        if (error.status === 409) {
            return res.status(409).json({ message: error.message });
        }
        next(error);
    }
}

/**
 * PUT /api/v1/emprendimientos/mi-perfil
 * Actualiza el perfil de emprendimiento del usuario autenticado (HU-04).
 * Extrae req.user.id de la sesión verificada (RNF-02).
 * - 200 OK  → emprendimiento actualizado y pasado a 'pendiente_revision'
 * - 400 Bad Request → validación de datos
 * - 404 Not Found → el usuario no tiene emprendimiento
 */
async function actualizar(req, res, next) {
    try {
        const resultado = await emprendimientosService.actualizarEmprendimiento(
            req.user.id,
            req.body,
            req.file || null
        );
        res.status(200).json({
            message: 'Emprendimiento actualizado correctamente. Quedará en revisión antes de publicarse.',
            data: resultado,
        });
    } catch (error) {
        if (req.file && req.file.path) {
            eliminarArchivoFisico(req.file.path);
        }
        if (error.status === 400 || error.status === 404) {
            return res.status(error.status).json({ message: error.message });
        }
        next(error);
    }
}

/**
 * GET /api/v1/emprendimientos
 * Retorna la lista de emprendimientos en estado 'publicado' para el catálogo público (HU-08 / HU-12).
 * Acepta filtros opcionales por query params (?q=busqueda&categoria=id).
 * - 200 OK → lista de emprendimientos filtrados
 */
async function listarPublicados(req, res, next) {
    try {
        const { q, categoria } = req.query;
        const emprendimientos = await emprendimientosService.obtenerEmprendimientosPublicados({
            q,
            categoria,
        });
        res.status(200).json({
            data: emprendimientos,
        });
    } catch (error) {
        next(error);
    }
}

/**
 * GET /api/v1/emprendimientos/:id
 * Retorna el perfil público detallado de un emprendimiento publicado (HU-09).
 * - 200 OK → datos comerciales del negocio
 * - 404 Not Found → emprendimiento inexistente o no publicado
 */
async function obtenerDetallePublico(req, res, next) {
    try {
        const emprendimiento = await emprendimientosService.obtenerEmprendimientoPublicadoPorId(req.params.id);
        res.status(200).json({
            data: emprendimiento,
        });
    } catch (error) {
        if (error.status === 404) {
            return res.status(404).json({ message: error.message });
        }
        next(error);
    }
}

/**
 * GET /api/v1/emprendimientos/:id/publicaciones
 * Retorna la lista de publicaciones (productos/servicios) en estado 'publicado' del negocio (HU-09).
 * - 200 OK → lista de publicaciones aprobadas
 * - 404 Not Found → emprendimiento inexistente o no publicado
 */
async function listarPublicaciones(req, res, next) {
    try {
        const publicaciones = await emprendimientosService.obtenerPublicacionesPorEmprendimiento(req.params.id);
        res.status(200).json({
            data: publicaciones,
        });
    } catch (error) {
        if (error.status === 404) {
            return res.status(404).json({ message: error.message });
        }
        next(error);
    }
}

module.exports = {
    obtenerMiPerfil,
    crear,
    actualizar,
    listarPublicados,
    obtenerDetallePublico,
    listarPublicaciones,
};