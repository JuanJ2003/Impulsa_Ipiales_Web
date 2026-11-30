const express = require('express');
const { rateLimit } = require('express-rate-limit');

const controller = require('./auth.controller');
const authenticate = require('../../middlewares/authenticate');

const router = express.Router();

const limitadorRegistro = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message:
            'Demasiados intentos de registro. Inténtalo de nuevo en unos minutos.',
    },
});

const limitadorLogin = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message:
            'Demasiados intentos de inicio de sesión. Inténtalo de nuevo en 15 minutos.',
    },
});

const limitadorVerificarMfa = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message:
            'Demasiados intentos de verificación de segundo factor. Inténtalo de nuevo en 15 minutos.',
    },
});

const limitadorRecuperacion = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message:
            'Demasiadas solicitudes de recuperación. Inténtalo de nuevo en 15 minutos.',
    },
});

const limitadorRestablecer = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message:
            'Demasiados intentos de restablecimiento. Inténtalo de nuevo en 15 minutos.',
    },
});

// Rutas base de autenticación (HU-01 y HU-02)
router.post('/registro', limitadorRegistro, controller.registrar);
router.post('/login', limitadorLogin, controller.login);
router.post('/recuperar-password', limitadorRecuperacion, controller.recuperarPassword);
router.post('/restablecer-password', limitadorRestablecer, controller.restablecerPassword);
router.get('/perfil', authenticate, controller.obtenerPerfil);
router.post('/logout', authenticate, controller.logout);

// Rutas de Verificación en Dos Pasos (MFA / TOTP - HU-13)
router.post('/mfa/configurar', authenticate, controller.configurarMfa);
router.post('/mfa/activar', authenticate, controller.activarMfa);
router.post('/mfa/verificar', limitadorVerificarMfa, controller.verificarMfa);
router.post('/mfa/desactivar', authenticate, controller.desactivarMfa);

module.exports = router;
