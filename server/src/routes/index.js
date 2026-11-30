const express = require('express');

const router = express.Router();

const authRoutes            = require('../modules/auth/auth.routes');
const categoriasRoutes      = require('../modules/categorias/categorias.routes');
const politicasRoutes       = require('../modules/politicas/politicas.routes');
const moderacionRoutes      = require('../modules/moderacion/moderacion.routes');
const emprendimientosRoutes = require('../modules/emprendimientos/emprendimientos.routes');
const publicacionesRoutes    = require('../modules/publicaciones/publicaciones.routes');
const reportesRoutes         = require('../modules/reportes/reportes.routes');
const estadisticasRoutes     = require('../modules/estadisticas/estadisticas.routes');

router.use('/auth', authRoutes);
router.use('/categorias', categoriasRoutes);
router.use('/politicas', politicasRoutes);
router.use('/moderacion', moderacionRoutes);
router.use('/emprendimientos', emprendimientosRoutes);
router.use('/publicaciones', publicacionesRoutes);
router.use('/reportes', reportesRoutes);
router.use('/estadisticas', estadisticasRoutes);


module.exports = router;