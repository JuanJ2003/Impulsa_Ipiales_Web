const { verifyToken } = require('../modules/auth/jwt.util');

const MENSAJE_NO_AUTORIZADO = 'No autorizado. Inicie sesión para continuar.';

function authenticate(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            message: MENSAJE_NO_AUTORIZADO,
        });
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
        return res.status(401).json({
            message: MENSAJE_NO_AUTORIZADO,
        });
    }

    let payload;
    try {
        payload = verifyToken(token);
    } catch {
        return res.status(401).json({
            message: MENSAJE_NO_AUTORIZADO,
        });
    }

    // RNF-03 / HU-02: solo operaciones de gestión para usuarios con MFA verificado
    if (payload.mfaVerificado !== true) {
        return res.status(401).json({
            message: MENSAJE_NO_AUTORIZADO,
        });
    }

    req.user = {
        id: payload.sub,
        rol: payload.rol,
    };

    return next();
}

module.exports = authenticate;

