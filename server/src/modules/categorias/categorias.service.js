const categoriasRepository = require('./categorias.repository');

async function obtenerCategoriasEmprendimientos() {
    return categoriasRepository.listarEmprendimientos();
}

async function obtenerCategoriasPublicaciones() {
    return categoriasRepository.listarPublicaciones();
}

module.exports = {
    obtenerCategoriasEmprendimientos,
    obtenerCategoriasPublicaciones,
};