'use strict';

const express = require('express');

const authenticate = require('../../middlewares/authenticate');
const uploadImagen = require('../../middlewares/upload-imagen');
const controller   = require('./publicaciones.controller');

const router = express.Router();

// ==========================================
// Rutas Públicas
// ==========================================
// GET /api/v1/publicaciones
// Listado global de productos y servicios publicados (con búsqueda, categoría, tipo, precio y orden)
router.get('/', controller.listarPublicas);

// GET /api/v1/publicaciones/mis-publicaciones (privada; declarada antes de /:id para evitar colisión)
router.get('/mis-publicaciones', authenticate, controller.listarMisPublicaciones);

// GET /api/v1/publicaciones/:id
// Detalle público de un producto o servicio publicado con datos de contacto de su emprendimiento
router.get('/:id', controller.obtenerPublicaPorId);

// Todos los demás endpoints de gestión privada requieren sesión autenticada con MFA verificado
router.use(authenticate);

// POST /api/v1/publicaciones
// Registra un nuevo producto o servicio para el emprendimiento del usuario (HU-05), hasta 4 imágenes
router.post('/', uploadImagen.galeria(), controller.crear);

// PUT /api/v1/publicaciones/:id
// Actualiza un producto o servicio propio; fuerza re-moderación (HU-06), hasta 4 imágenes
router.put('/:id', uploadImagen.galeria(), controller.actualizar);

// PATCH /api/v1/publicaciones/:id/retirar
// Retira (soft delete) una publicación propia sin eliminación física (HU-07)
router.patch('/:id/retirar', controller.retirar);

module.exports = router;

