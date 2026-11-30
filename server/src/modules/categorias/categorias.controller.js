const categoriasService = require('./categorias.service');

async function listarEmprendimientos(req, res, next) {
    try {
        const categorias =
        await categoriasService.obtenerCategoriasEmprendimientos();

        res.status(200).json({
        data: categorias,
        });
    } catch (error) {
        next(error);
    }
}

async function listarPublicaciones(req, res, next) {
    try {
        const categorias =
        await categoriasService.obtenerCategoriasPublicaciones();

        res.status(200).json({
        data: categorias,
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    listarEmprendimientos,
    listarPublicaciones,
};