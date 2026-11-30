'use strict';

const express = require('express');
const { rateLimit } = require('express-rate-limit');

const controller = require('./reportes.controller');

const router = express.Router();

// Limitador de tasa estricto para mitigar spam en reportes públicos (HU-15)
const limitadorReportes = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    limit: 5, // máximo 5 reportes por IP
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: 'Has alcanzado el límite de reportes permitidos. Por favor, inténtalo de nuevo en 15 minutos.',
    },
});

// POST /api/v1/reportes (Público con rate limiting estricto - HU-15)
router.post('/', limitadorReportes, controller.crear);

module.exports = router;

