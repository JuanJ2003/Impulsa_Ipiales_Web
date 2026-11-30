const pool = require('../../database/pool');

let promesaTablaTokens = null;

async function asegurarTablaTokensRecuperacion() {
    if (!promesaTablaTokens) {
        promesaTablaTokens = pool
            .execute(
                `CREATE TABLE IF NOT EXISTS tokens_recuperacion (
                    id_token BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                    id_usuario BIGINT UNSIGNED NOT NULL,
                    token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
                    expira_en DATETIME NOT NULL,
                    usado TINYINT(1) NOT NULL DEFAULT 0,
                    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (id_token),
                    UNIQUE KEY uq_tokens_recuperacion_hash (token_hash),
                    INDEX idx_tokens_recuperacion_usuario (id_usuario, usado, expira_en),
                    CONSTRAINT fk_tokens_recuperacion_usuario
                        FOREIGN KEY (id_usuario) REFERENCES usuarios (id_usuario)
                        ON DELETE CASCADE
                ) ENGINE=InnoDB`
            )
            .catch((error) => {
                promesaTablaTokens = null;
                if (
                    error &&
                    (error.code === 'ER_TABLEACCESS_DENIED_ERROR' ||
                        error.code === 'ER_DBACCESS_DENIED_ERROR')
                ) {
                    return;
                }
                throw error;
            });
    }

    await promesaTablaTokens;
}

const COLUMNAS_PUBLICAS = `
    id_usuario AS id,
    nombre,
    correo,
    rol,
    estado,
    mfa_habilitado AS mfaHabilitado,
    mfa_configurado_en AS mfaConfiguradoEn,
    fecha_registro
`;

async function buscarPorCorreo(correo) {
    const [rows] = await pool.execute(
        `SELECT ${COLUMNAS_PUBLICAS} FROM usuarios WHERE correo = ? LIMIT 1`,
        [correo]
    );

    return rows[0] || null;
}

async function buscarParaLogin(correo) {
    const [rows] = await pool.execute(
        `SELECT
            id_usuario,
            nombre,
            correo,
            password_hash,
            rol,
            estado,
            mfa_habilitado,
            mfa_secreto_cifrado,
            mfa_configurado_en,
            intentos_login_fallidos,
            bloqueado_hasta
        FROM usuarios
        WHERE correo = ?
        LIMIT 1`,
        [correo]
    );

    return rows[0] || null;
}

async function registrarIntentoFallido(idUsuario) {
    await pool.execute(
        `UPDATE usuarios
         SET
            intentos_login_fallidos = intentos_login_fallidos + 1,
            bloqueado_hasta = CASE
                WHEN intentos_login_fallidos + 1 >= 5 THEN DATE_ADD(NOW(), INTERVAL 15 MINUTE)
                ELSE bloqueado_hasta
            END
         WHERE id_usuario = ?`,
        [idUsuario]
    );
}

async function reiniciarIntentosFallidos(idUsuario) {
    await pool.execute(
        `UPDATE usuarios
         SET
            intentos_login_fallidos = 0,
            bloqueado_hasta = NULL
         WHERE id_usuario = ?`,
        [idUsuario]
    );
}

async function buscarPerfilPorId(idUsuario) {
    const [rows] = await pool.execute(
        `SELECT ${COLUMNAS_PUBLICAS} FROM usuarios WHERE id_usuario = ? LIMIT 1`,
        [idUsuario]
    );

    return rows[0] || null;
}

async function obtenerMfaInfo(idUsuario) {
    const [rows] = await pool.execute(
        `SELECT
            id_usuario,
            correo,
            password_hash,
            rol,
            estado,
            mfa_habilitado,
            mfa_secreto_cifrado,
            mfa_configurado_en,
            intentos_login_fallidos,
            bloqueado_hasta
         FROM usuarios
         WHERE id_usuario = ?
         LIMIT 1`,
        [idUsuario]
    );

    return rows[0] || null;
}

async function guardarSecretoMfa(idUsuario, secretoCifrado) {
    await pool.execute(
        `UPDATE usuarios
         SET mfa_secreto_cifrado = ?,
             mfa_habilitado = 0
         WHERE id_usuario = ?`,
        [secretoCifrado, idUsuario]
    );
}

async function activarMfa(idUsuario, secretoCifrado) {
    await pool.execute(
        `UPDATE usuarios
         SET mfa_habilitado = 1,
             mfa_secreto_cifrado = ?,
             mfa_configurado_en = NOW()
         WHERE id_usuario = ?`,
        [secretoCifrado, idUsuario]
    );
}

async function desactivarMfa(idUsuario) {
    await pool.execute(
        `UPDATE usuarios
         SET mfa_habilitado = 0,
             mfa_secreto_cifrado = NULL,
             mfa_configurado_en = NULL
         WHERE id_usuario = ?`,
        [idUsuario]
    );
}

async function actualizarSecretoMfa(idUsuario, secretoCifrado) {
    await pool.execute(
        `UPDATE usuarios
         SET mfa_secreto_cifrado = ?
         WHERE id_usuario = ?`,
        [secretoCifrado, idUsuario]
    );
}

async function crearUsuario({ nombre, correo, passwordHash }) {
    // rol y estado los asigna MySQL por defecto ('emprendedor' y 'activo').
    const [resultado] = await pool.execute(
        'INSERT INTO usuarios (nombre, correo, password_hash) VALUES (?, ?, ?)',
        [nombre, correo, passwordHash]
    );

    return await buscarPerfilPorId(resultado.insertId);
}

async function invalidarTokensUsuario(idUsuario) {
    await asegurarTablaTokensRecuperacion();
    await pool.execute(
        `UPDATE tokens_recuperacion
         SET usado = 1
         WHERE id_usuario = ? AND usado = 0`,
        [idUsuario]
    );
}

async function crearTokenRecuperacion({ idUsuario, tokenHash, minutosVigencia = 20 }) {
    await asegurarTablaTokensRecuperacion();
    await invalidarTokensUsuario(idUsuario);

    const [resultado] = await pool.execute(
        `INSERT INTO tokens_recuperacion (id_usuario, token_hash, expira_en, usado)
         VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE), 0)`,
        [idUsuario, tokenHash, Number(minutosVigencia) || 20]
    );

    return resultado.insertId;
}

async function buscarTokenRecuperacionPorHash(tokenHash) {
    await asegurarTablaTokensRecuperacion();
    const [rows] = await pool.execute(
        `SELECT
            t.id_token,
            t.id_usuario,
            t.token_hash,
            t.expira_en,
            t.usado,
            (t.expira_en <= NOW()) AS expirado,
            u.estado AS estado_usuario,
            u.correo
         FROM tokens_recuperacion t
         INNER JOIN usuarios u ON u.id_usuario = t.id_usuario
         WHERE t.token_hash = ?
         LIMIT 1`,
        [tokenHash]
    );

    return rows[0] || null;
}

async function marcarTokenRecuperacionUsado(idToken) {
    await asegurarTablaTokensRecuperacion();
    await pool.execute(
        `UPDATE tokens_recuperacion
         SET usado = 1
         WHERE id_token = ?`,
        [idToken]
    );
}

async function actualizarPasswordUsuario(idUsuario, passwordHash) {
    await pool.execute(
        `UPDATE usuarios
         SET
            password_hash = ?,
            intentos_login_fallidos = 0,
            bloqueado_hasta = NULL
         WHERE id_usuario = ?`,
        [passwordHash, idUsuario]
    );
}

module.exports = {
    asegurarTablaTokensRecuperacion,
    buscarPorCorreo,
    buscarParaLogin,
    registrarIntentoFallido,
    reiniciarIntentosFallidos,
    buscarPerfilPorId,
    obtenerMfaInfo,
    guardarSecretoMfa,
    activarMfa,
    desactivarMfa,
    actualizarSecretoMfa,
    crearUsuario,
    invalidarTokensUsuario,
    crearTokenRecuperacion,
    buscarTokenRecuperacionPorHash,
    marcarTokenRecuperacionUsado,
    actualizarPasswordUsuario,
};
