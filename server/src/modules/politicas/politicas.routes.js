const express = require('express');

const controller = require('./politicas.controller');
const authenticate = require('../../middlewares/authenticate');

const router = express.Router();

router.get('/vigente', controller.obtenerVigente);
router.get('/estado-aceptacion', authenticate, controller.obtenerEstadoAceptacion);
router.post('/aceptar', authenticate, controller.aceptar);

module.exports = router;

