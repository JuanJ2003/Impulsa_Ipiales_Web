const pool = require('../../database/pool');

async function obtenerPoliticaVigente() {
    const [rows] = await pool.execute(`
        SELECT
            id_politica,
            id_politica AS id,
            version,
            contenido,
            estado,
            creada_en,
            vigente_desde
        FROM politicas_publicacion
        WHERE estado = 'vigente'
        ORDER BY vigente_desde DESC, id_politica DESC
        LIMIT 1
    `);

    return rows[0] || null;
}

async function obtenerAceptacionUsuario(idUsuario, idPolitica) {
    const [rows] = await pool.execute(
        `SELECT
            id_aceptacion,
            id_usuario,
            id_politica,
            aceptada_en
         FROM aceptaciones_politicas
         WHERE id_usuario = ? AND id_politica = ?
         LIMIT 1`,
        [idUsuario, idPolitica]
    );

    return rows[0] || null;
}

async function registrarAceptacion(idUsuario, idPolitica) {
    await pool.execute(
        `INSERT IGNORE INTO aceptaciones_politicas (id_usuario, id_politica)
         VALUES (?, ?)`,
        [idUsuario, idPolitica]
    );

    return await obtenerAceptacionUsuario(idUsuario, idPolitica);
}

module.exports = {
    obtenerPoliticaVigente,
    obtenerAceptacionUsuario,
    registrarAceptacion,
};

