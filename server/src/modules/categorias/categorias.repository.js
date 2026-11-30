const pool = require('../../database/pool');

async function listarEmprendimientos() {
    const [rows] = await pool.execute(`
        SELECT
        id_categoria_emprendimiento AS id,
        nombre,
        descripcion
        FROM categorias_emprendimientos
        WHERE activa = 1
        ORDER BY nombre ASC
    `);

    return rows;
}

async function listarPublicaciones() {
    const [rows] = await pool.execute(`
        SELECT
        id_categoria_publicacion AS id,
        nombre,
        descripcion
        FROM categorias_publicaciones
        WHERE activa = 1
        ORDER BY nombre ASC
    `);

    return rows;
}

async function obtenerEmprendimientoPorId(id) {
    const [rows] = await pool.execute(`
        SELECT
        id_categoria_emprendimiento AS id,
        nombre,
        descripcion,
        activa
        FROM categorias_emprendimientos
        WHERE id_categoria_emprendimiento = ? AND activa = 1
    `, [id]);

    return rows[0];
}

async function obtenerPublicacionPorId(id) {
    const [rows] = await pool.execute(`
        SELECT
        id_categoria_publicacion AS id,
        nombre,
        descripcion,
        activa
        FROM categorias_publicaciones
        WHERE id_categoria_publicacion = ? AND activa = 1
    `, [id]);

    return rows[0];
}

module.exports = {
    listarEmprendimientos,
    listarPublicaciones,
    obtenerEmprendimientoPorId,
    obtenerPublicacionPorId,
};

