const express = require('express');
const authenticate = require('../../middlewares/authenticate');
const authorizeRole = require('../../middlewares/authorize-role');
const moderacionController = require('./moderacion.controller');

const router = express.Router();

// RNF-02 / HU-16 / CP-14: Todas las rutas de moderación exigen sesión activa y rol administrador
router.use(authenticate, authorizeRole('administrador'));

router.get('/resumen', moderacionController.obtenerResumen);
router.get('/emprendimientos', moderacionController.listarEmprendimientos);
router.get('/publicaciones', moderacionController.listarPublicaciones);
router.get('/reportes', moderacionController.listarReportes);
router.get('/historial', moderacionController.listarHistorial);
router.post('/acciones', moderacionController.registrarAccion);
router.patch('/reportes/:id/estado', moderacionController.cambiarEstadoReporte);

module.exports = router;

