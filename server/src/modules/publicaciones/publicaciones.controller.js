'use strict';

const publicacionesService = require('./publicaciones.service');
const {
    obtenerArchivosSubidos,
    eliminarArchivosSubidos,
} = require('../../middlewares/upload-imagen');

/**
 * POST /api/v1/publicaciones
 * Registra un nuevo producto o servicio para el emprendimiento del usuario autenticado (HU-05).
 * - 201 Created  → publicación creada con estado 'pendiente_revision'
 * - 400 Bad Request → validación de campos obligatorios o formatos inválidos
 * - 403 Forbidden → el usuario no tiene emprendimiento registrado
 */
async function crear(req, res, next) {
    const archivos = obtenerArchivosSubidos(req);
    try {
        const resultado = await publicacionesService.crearPublicacion(req.user.id, req.body, archivos);
        res.status(201).json({
            message: 'La publicación ha sido enviada a revisión.',
            data: resultado,
        });
    } catch (error) {
        eliminarArchivosSubidos(archivos);
        if (error.status === 400 || error.status === 403) {
            return res.status(error.status).json({ message: error.message });
        }
        next(error);
    }
}

/**
 * GET /api/v1/publicaciones/mis-publicaciones
 * Lista los productos y servicios del emprendimiento del usuario autenticado.
 * - 200 OK → lista de publicaciones
 */
async function listarMisPublicaciones(req, res, next) {
    try {
        const resultado = await publicacionesService.listarMisPublicaciones(req.user.id);
        res.status(200).json({ data: resultado });
    } catch (error) {
        next(error);
    }
}

/**
 * PUT /api/v1/publicaciones/:id
 * Edita un producto o servicio propio del emprendedor autenticado (HU-06).
 * - 200 OK        → publicación actualizada y puesta en 'pendiente_revision'
 * - 400 Bad Request → campos inválidos
 * - 403 Forbidden  → la publicación no pertenece al usuario
 * - 404 Not Found  → publicación inexistente
 */
async function actualizar(req, res, next) {
    const archivos = obtenerArchivosSubidos(req);
    try {
        const idPublicacion = parseInt(req.params.id, 10);
        if (Number.isNaN(idPublicacion) || idPublicacion <= 0) {
            eliminarArchivosSubidos(archivos);
            return res.status(400).json({ message: 'El identificador de la publicación no es válido.' });
        }

        const resultado = await publicacionesService.actualizarPublicacion(
            req.user.id,
            idPublicacion,
            req.body,
            archivos
        );
        res.status(200).json({
            message: 'Publicación actualizada y enviada a revisión.',
            data: resultado,
        });
    } catch (error) {
        eliminarArchivosSubidos(archivos);
        if (error.status === 400 || error.status === 403 || error.status === 404) {
            return res.status(error.status).json({ message: error.message });
        }
        next(error);
    }
}

/**
 * PATCH /api/v1/publicaciones/:id/retirar
 * Retira (soft delete) una publicación del emprendedor autenticado (HU-07).
 * - 200 OK        → publicación retirada (estado = 'retirado', sin DELETE físico)
 * - 400 Bad Request → id inválido
 * - 403 Forbidden  → la publicación no pertenece al usuario
 * - 404 Not Found  → publicación inexistente
 */
async function retirar(req, res, next) {
    try {
        const idPublicacion = parseInt(req.params.id, 10);
        if (Number.isNaN(idPublicacion) || idPublicacion <= 0) {
            return res.status(400).json({ message: 'El identificador de la publicación no es válido.' });
        }

        const resultado = await publicacionesService.retirarPublicacion(req.user.id, idPublicacion);
        res.status(200).json(resultado);
    } catch (error) {
        if (error.status === 400 || error.status === 403 || error.status === 404) {
            return res.status(error.status).json({ message: error.message });
        }
        next(error);
    }
}

/**
 * GET /api/v1/publicaciones
 * Listado público global de productos y servicios publicados con filtros opcionales.
 */
async function listarPublicas(req, res, next) {
    try {
        const resultado = await publicacionesService.listarPublicacionesPublicas(req.query);
        res.status(200).json({ data: resultado });
    } catch (error) {
        next(error);
    }
}

/**
 * GET /api/v1/publicaciones/:id
 * Detalle público de un producto o servicio publicado junto con los datos
 * de contacto de su emprendimiento y publicaciones relacionadas.
 */
async function obtenerPublicaPorId(req, res, next) {
    try {
        const resultado = await publicacionesService.obtenerPublicacionPublicaPorId(req.params.id);
        res.status(200).json({ data: resultado });
    } catch (error) {
        if (error.status === 400 || error.status === 404) {
            return res.status(error.status).json({ message: error.message });
        }
        next(error);
    }
}

module.exports = {
    crear,
    listarMisPublicaciones,
    listarPublicas,
    obtenerPublicaPorId,
    actualizar,
    retirar,
};

