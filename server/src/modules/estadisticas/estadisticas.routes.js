'use strict';

const express = require('express');
const { rateLimit } = require('express-rate-limit');

const authenticate = require('../../middlewares/authenticate');
const controller = require('./estadisticas.controller');

const router = express.Router();

// Limitador de tasa para mitigar spam de telemetría de visualizaciones (HU-17)
const limitadorVisualizaciones = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    limit: 60, // máximo 60 peticiones por IP cada 15 minutos
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: 'Has excedido el límite de registro de visualizaciones. Inténtalo de nuevo más tarde.',
    },
});

// POST /api/v1/estadisticas/visualizaciones (Público con rate limit - HU-17)
router.post('/visualizaciones', limitadorVisualizaciones, controller.registrarVisualizacion);

// GET /api/v1/estadisticas/mi-negocio (Privado para propietario autenticado - HU-18)
router.get('/mi-negocio', authenticate, controller.obtenerEstadisticasMiNegocio);

module.exports = router;
