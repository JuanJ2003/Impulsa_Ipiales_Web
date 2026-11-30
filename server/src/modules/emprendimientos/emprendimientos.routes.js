'use strict';

const express = require('express');

const authenticate = require('../../middlewares/authenticate');
const uploadImagen = require('../../middlewares/upload-imagen');
const controller   = require('./emprendimientos.controller');

const router = express.Router();

// ==========================================
// Rutas Públicas (HU-08)
// ==========================================
// GET /api/v1/emprendimientos
// Catálogo público: lista emprendimientos en estado 'publicado'
router.get('/', controller.listarPublicados);

// ==========================================
// Rutas Privadas (Requieren sesión autenticada con MFA)
// Declaradas antes de las rutas parametrizadas /:id para evitar colisiones con 'mi-perfil'
// ==========================================
// GET /api/v1/emprendimientos/mi-perfil
// Devuelve el emprendimiento del usuario en sesión (404 si no existe)
router.get('/mi-perfil', authenticate, controller.obtenerMiPerfil);

// POST /api/v1/emprendimientos
// Registra un nuevo emprendimiento para el usuario en sesión (HU-03)
router.post('/', authenticate, uploadImagen.single('imagen'), controller.crear);

// PUT /api/v1/emprendimientos/mi-perfil
// Actualiza el emprendimiento del usuario en sesión (HU-04)
router.put('/mi-perfil', authenticate, uploadImagen.single('imagen'), controller.actualizar);

// ==========================================
// Rutas Públicas Parametrizadas (HU-09)
// ==========================================
// GET /api/v1/emprendimientos/:id
// Detalle comercial público de un emprendimiento publicado
router.get('/:id', controller.obtenerDetallePublico);

// GET /api/v1/emprendimientos/:id/publicaciones
// Lista de publicaciones (productos y servicios) en estado 'publicado'
router.get('/:id/publicaciones', controller.listarPublicaciones);

module.exports = router;