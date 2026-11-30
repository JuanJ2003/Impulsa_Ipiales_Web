const moderacionRepository = require('./moderacion.repository');

const ESTADOS_EMPRENDIMIENTO = new Set([
    'borrador',
    'pendiente_revision',
    'publicado',
    'rechazado',
    'oculto',
]);

const ESTADOS_PUBLICACION = new Set([
    'borrador',
    'pendiente_revision',
    'publicado',
    'rechazado',
    'oculto',
    'retirado',
]);

const ESTADOS_REPORTE = new Set([
    'pendiente',
    'en_revision',
    'resuelto',
    'descartado',
]);

const ESTADOS_CAMBIO_REPORTE = new Set([
    'en_revision',
    'resuelto',
    'descartado',
]);

const TIPOS_OBJETIVO = new Set(['emprendimiento', 'producto']);

const ACCIONES_MODERACION = new Set([
    'aprobar',
    'rechazar',
    'ocultar',
    'restablecer',
    'retirar',
]);

function crearError(statusCode, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function parseEnteroPositivo(valor) {
    const numero = Number(valor);
    if (!Number.isInteger(numero) || numero <= 0) {
        return null;
    }
    return numero;
}

function calcularNuevoEstado(accion) {
    switch (accion) {
        case 'aprobar':
        case 'restablecer':
            return 'publicado';
        case 'rechazar':
            return 'rechazado';
        case 'ocultar':
            return 'oculto';
        case 'retirar':
            return 'retirado';
        default:
            return null;
    }
}

async function obtenerResumen() {
    return moderacionRepository.obtenerResumen();
}

async function listarEmprendimientos(estadoQuery) {
    const estado = typeof estadoQuery === 'string' ? estadoQuery.trim() : '';

    if (estado && !ESTADOS_EMPRENDIMIENTO.has(estado)) {
        throw crearError(400, 'El filtro de estado de emprendimiento no es válido.');
    }

    return moderacionRepository.listarEmprendimientos(estado || null);
}

async function listarPublicaciones(estadoQuery) {
    const estado = typeof estadoQuery === 'string' ? estadoQuery.trim() : '';

    if (estado && !ESTADOS_PUBLICACION.has(estado)) {
        throw crearError(400, 'El filtro de estado de publicación no es válido.');
    }

    return moderacionRepository.listarPublicaciones(estado || null);
}

async function listarReportes(estadoQuery) {
    const estado = typeof estadoQuery === 'string' ? estadoQuery.trim() : '';

    if (estado && !ESTADOS_REPORTE.has(estado)) {
        throw crearError(400, 'El filtro de estado de reporte no es válido.');
    }

    return moderacionRepository.listarReportes(estado || null);
}

async function listarHistorial() {
    return moderacionRepository.listarHistorial();
}

async function registrarAccionModeracion(idAdministrador, payload = {}) {
    const adminId = parseEnteroPositivo(idAdministrador);
    if (!adminId) {
        throw crearError(401, 'No autorizado. Inicie sesión para continuar.');
    }

    const datos = payload && typeof payload === 'object' ? payload : {};

    const tipoObjetivo =
        typeof datos.tipoObjetivo === 'string' ? datos.tipoObjetivo.trim() : '';
    const idObjetivo = parseEnteroPositivo(datos.idObjetivo);
    const accion = typeof datos.accion === 'string' ? datos.accion.trim() : '';

    if (!TIPOS_OBJETIVO.has(tipoObjetivo) || !idObjetivo) {
        throw crearError(
            400,
            'Debe especificar un objetivo válido (emprendimiento o producto) con su identificador.'
        );
    }

    if (!ACCIONES_MODERACION.has(accion)) {
        throw crearError(
            400,
            'La acción de moderación solicitada no es válida.'
        );
    }

    if (accion === 'retirar' && tipoObjetivo !== 'producto') {
        throw crearError(
            400,
            "La acción 'retirar' solo aplica a productos o servicios."
        );
    }

    let idReporte = null;
    if (datos.idReporte !== undefined && datos.idReporte !== null && datos.idReporte !== '') {
        idReporte = parseEnteroPositivo(datos.idReporte);
        if (!idReporte) {
            throw crearError(400, 'El identificador del reporte asociado no es válido.');
        }
    }

    const detalleTexto =
        typeof datos.detalle === 'string' ? datos.detalle.trim() : '';

    if (detalleTexto.length > 1500) {
        throw crearError(
            400,
            'El detalle de la acción de moderación no puede exceder los 1500 caracteres.'
        );
    }

    const nuevoEstado = calcularNuevoEstado(accion);

    return moderacionRepository.ejecutarAccionModeracion({
        idAdministrador: adminId,
        tipoObjetivo,
        idObjetivo,
        accion,
        nuevoEstado,
        detalle: detalleTexto || null,
        idReporte,
    });
}

async function cambiarEstadoReporte(idAdministrador, idReporteParam, payload = {}) {
    const adminId = parseEnteroPositivo(idAdministrador);
    if (!adminId) {
        throw crearError(401, 'No autorizado. Inicie sesión para continuar.');
    }

    const idReporte = parseEnteroPositivo(idReporteParam);
    if (!idReporte) {
        throw crearError(400, 'El identificador del reporte no es válido.');
    }

    const datos = payload && typeof payload === 'object' ? payload : {};
    const estado = typeof datos.estado === 'string' ? datos.estado.trim() : '';

    if (!ESTADOS_CAMBIO_REPORTE.has(estado)) {
        throw crearError(
            400,
            "El nuevo estado del reporte debe ser 'en_revision', 'resuelto' o 'descartado'."
        );
    }

    const notasRaw = datos.notas_resolucion ?? datos.notasResolucion ?? '';
    const notasResolucion =
        typeof notasRaw === 'string' ? notasRaw.trim() : '';

    if (notasResolucion.length > 2000) {
        throw crearError(
            400,
            'Las notas de resolución no pueden exceder los 2000 caracteres.'
        );
    }

    const reporteExistente = await moderacionRepository.obtenerReportePorId(idReporte);
    if (!reporteExistente) {
        throw crearError(404, 'El reporte especificado no existe.');
    }

    return moderacionRepository.actualizarEstadoReporte({
        idReporte,
        idAdministrador: adminId,
        estado,
        notasResolucion: notasResolucion || null,
    });
}

module.exports = {
    obtenerResumen,
    listarEmprendimientos,
    listarPublicaciones,
    listarReportes,
    listarHistorial,
    registrarAccionModeracion,
    cambiarEstadoReporte,
};

