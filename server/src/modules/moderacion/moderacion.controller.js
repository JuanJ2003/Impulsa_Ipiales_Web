const moderacionService = require('./moderacion.service');

async function obtenerResumen(req, res, next) {
    try {
        const resumen = await moderacionService.obtenerResumen();

        res.status(200).json({
            data: resumen,
        });
    } catch (error) {
        next(error);
    }
}

async function listarEmprendimientos(req, res, next) {
    try {
        const items = await moderacionService.listarEmprendimientos(req.query.estado);

        res.status(200).json({
            data: items,
        });
    } catch (error) {
        next(error);
    }
}

async function listarPublicaciones(req, res, next) {
    try {
        const items = await moderacionService.listarPublicaciones(req.query.estado);

        res.status(200).json({
            data: items,
        });
    } catch (error) {
        next(error);
    }
}

async function listarReportes(req, res, next) {
    try {
        const items = await moderacionService.listarReportes(req.query.estado);

        res.status(200).json({
            data: items,
        });
    } catch (error) {
        next(error);
    }
}

async function listarHistorial(req, res, next) {
    try {
        const items = await moderacionService.listarHistorial();

        res.status(200).json({
            data: items,
        });
    } catch (error) {
        next(error);
    }
}

async function registrarAccion(req, res, next) {
    try {
        const resultado = await moderacionService.registrarAccionModeracion(
            req.user.id,
            req.body
        );

        res.status(201).json({
            message: 'Acción de moderación ejecutada y auditada correctamente.',
            data: resultado,
        });
    } catch (error) {
        next(error);
    }
}

async function cambiarEstadoReporte(req, res, next) {
    try {
        const resultado = await moderacionService.cambiarEstadoReporte(
            req.user.id,
            req.params.id,
            req.body
        );

        res.status(200).json({
            message: 'Estado del reporte actualizado correctamente.',
            data: resultado,
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    obtenerResumen,
    listarEmprendimientos,
    listarPublicaciones,
    listarReportes,
    listarHistorial,
    registrarAccion,
    cambiarEstadoReporte,
};

