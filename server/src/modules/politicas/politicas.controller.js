const politicasService = require('./politicas.service');

async function obtenerVigente(req, res, next) {
    try {
        const politica = await politicasService.obtenerVigente();

        res.status(200).json({
            data: politica,
        });
    } catch (error) {
        next(error);
    }
}

async function obtenerEstadoAceptacion(req, res, next) {
    try {
        const estado = await politicasService.obtenerEstadoAceptacion(req.user.id);

        res.status(200).json({
            data: estado,
        });
    } catch (error) {
        next(error);
    }
}

async function aceptar(req, res, next) {
    try {
        const resultado = await politicasService.aceptarPoliticaVigente(
            req.user.id,
            req.body
        );

        res.status(200).json({
            message: 'Política de publicación aceptada exitosamente.',
            data: resultado,
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    obtenerVigente,
    obtenerEstadoAceptacion,
    aceptar,
};

