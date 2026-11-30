const authService = require('./auth.service');

async function registrar(req, res, next) {
    try {
        const usuario = await authService.registrarEmprendedor(req.body);

        res.status(201).json({
            message: 'Cuenta creada exitosamente.',
            data: usuario,
        });
    } catch (error) {
        next(error);
    }
}

async function login(req, res, next) {
    try {
        const resultado = await authService.iniciarSesion(req.body);

        res.status(200).json({
            message: 'Inicio de sesión exitoso.',
            data: resultado,
        });
    } catch (error) {
        next(error);
    }
}

async function obtenerPerfil(req, res, next) {
    try {
        const usuario = await authService.obtenerPerfilActual(req.user.id);

        res.status(200).json({
            data: usuario,
        });
    } catch (error) {
        next(error);
    }
}

async function logout(req, res, next) {
    try {
        res.status(200).json({
            message: 'Sesión cerrada correctamente.',
        });
    } catch (error) {
        next(error);
    }
}

/**
 * HU-13: Iniciar configuración de MFA (genera secreto temporal, otpauth URI y código de recuperación).
 */
async function configurarMfa(req, res, next) {
    try {
        const resultado = await authService.iniciarConfiguracionMfa(req.user.id);

        res.status(200).json({
            message: 'Configuración de verificación en dos pasos iniciada.',
            data: resultado,
        });
    } catch (error) {
        next(error);
    }
}

/**
 * HU-13: Confirmar activación de MFA con código de 6 dígitos.
 */
async function activarMfa(req, res, next) {
    try {
        const resultado = await authService.confirmarActivacionMfa(
            req.user.id,
            req.body?.codigo
        );

        res.status(200).json({
            message: resultado.message,
            data: { mfaHabilitado: resultado.mfaHabilitado },
        });
    } catch (error) {
        next(error);
    }
}

/**
 * HU-13: Verificar segundo factor durante el login (código TOTP o recuperación).
 */
async function verificarMfa(req, res, next) {
    try {
        const resultado = await authService.verificarSegundoFactor(req.body);

        res.status(200).json({
            message: 'Verificación en dos pasos completada con éxito.',
            data: resultado,
        });
    } catch (error) {
        next(error);
    }
}

/**
 * HU-13: Desactivar MFA solicitando contraseña y código.
 */
async function desactivarMfa(req, res, next) {
    try {
        const resultado = await authService.desactivarMfa(req.user.id, req.body);

        res.status(200).json({
            message: resultado.message,
            data: { mfaHabilitado: resultado.mfaHabilitado },
        });
    } catch (error) {
        next(error);
    }
}

async function recuperarPassword(req, res, next) {
    try {
        const resultado = await authService.solicitarRecuperacionPassword(req.body);
        res.status(200).json(resultado);
    } catch (error) {
        next(error);
    }
}

async function restablecerPassword(req, res, next) {
    try {
        const resultado = await authService.restablecerPassword(req.body);
        res.status(200).json(resultado);
    } catch (error) {
        next(error);
    }
}

module.exports = {
    registrar,
    login,
    obtenerPerfil,
    logout,
    configurarMfa,
    activarMfa,
    verificarMfa,
    desactivarMfa,
    recuperarPassword,
    restablecerPassword,
};
