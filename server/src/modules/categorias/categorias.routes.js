const express = require('express');

const controller = require('./categorias.controller');

const router = express.Router();

router.get('/emprendimientos', controller.listarEmprendimientos);
router.get('/publicaciones', controller.listarPublicaciones);

module.exports = router;