const politicasRepository = require('./politicas.repository');

function crearError(statusCode, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

async function obtenerVigente() {
    const politica = await politicasRepository.obtenerPoliticaVigente();

    if (!politica) {
        throw crearError(
            404,
            'No existe una política de publicación vigente configurada actualmente.'
        );
    }

    return politica;
}

async function obtenerEstadoAceptacion(idUsuario) {
    if (!idUsuario) {
        throw crearError(401, 'No autorizado. Inicie sesión para continuar.');
    }

    const politica = await politicasRepository.obtenerPoliticaVigente();

    if (!politica) {
        return {
            aceptada: false,
            id_politica: null,
            version: null,
            aceptada_en: null,
        };
    }

    const aceptacion = await politicasRepository.obtenerAceptacionUsuario(
        idUsuario,
        politica.id_politica
    );

    return {
        aceptada: Boolean(aceptacion),
        id_politica: politica.id_politica,
        version: politica.version,
        aceptada_en: aceptacion ? aceptacion.aceptada_en : null,
    };
}

async function aceptarPoliticaVigente(idUsuario, payload = {}) {
    if (!idUsuario) {
        throw crearError(401, 'No autorizado. Inicie sesión para continuar.');
    }

    const politica = await politicasRepository.obtenerPoliticaVigente();

    if (!politica) {
        throw crearError(
            404,
            'No existe una política de publicación vigente para aceptar.'
        );
    }

    const datos = payload && typeof payload === 'object' ? payload : {};
    const idRecibido = datos.id_politica ?? datos.idPolitica;

    if (
        idRecibido !== undefined &&
        idRecibido !== null &&
        Number(idRecibido) !== Number(politica.id_politica)
    ) {
        throw crearError(
            400,
            'El identificador de política enviado no corresponde a la versión vigente actual.'
        );
    }

    try {
        const aceptacion = await politicasRepository.registrarAceptacion(
            idUsuario,
            politica.id_politica
        );

        return {
            aceptada: true,
            id_politica: politica.id_politica,
            version: politica.version,
            aceptada_en: aceptacion ? aceptacion.aceptada_en : new Date().toISOString(),
        };
    } catch (error) {
        if (error && error.code === 'ER_DUP_ENTRY') {
            const aceptacion = await politicasRepository.obtenerAceptacionUsuario(
                idUsuario,
                politica.id_politica
            );

            return {
                aceptada: true,
                id_politica: politica.id_politica,
                version: politica.version,
                aceptada_en: aceptacion ? aceptacion.aceptada_en : new Date().toISOString(),
            };
        }

        throw error;
    }
}

module.exports = {
    obtenerVigente,
    obtenerEstadoAceptacion,
    aceptarPoliticaVigente,
};

