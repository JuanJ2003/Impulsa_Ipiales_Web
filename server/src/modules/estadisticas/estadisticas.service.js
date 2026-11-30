'use strict';

const crypto = require('crypto');

const estadisticasRepository = require('./estadisticas.repository');

/**
 * Crea un error HTTP controlado con código de estado.
 *
 * @param {string} message
 * @param {number} status
 * @returns {Error & { status: number }}
 */
function crearErrorHttp(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
}

/**
 * Valida que un identificador recibido sea un entero positivo estricto.
 *
 * @param {unknown} valor
 * @returns {number|null}
 */
function parsearEnteroPositivo(valor) {
    if (valor === undefined || valor === null || valor === '') {
        return null;
    }

    if (typeof valor === 'boolean') {
        return NaN;
    }

    const numero = Number(valor);
    if (!Number.isInteger(numero) || numero <= 0) {
        return NaN;
    }

    return numero;
}

/**
 * Genera el identificador seudonimizado de sesión SHA-256 (64 caracteres hex)
 * sin almacenar la IP en claro (RNF-04).
 *
 * @param {string} ip
 * @param {string} userAgent
 * @returns {string}
 */
function calcularSessionHash(ip, userAgent) {
    const salt = process.env.JWT_SECRET || 'impulsa-telemetry-salt';
    const base = `${ip || 'unknown'}|${userAgent || ''}|${salt}`;
    return crypto.createHash('sha256').update(base).digest('hex');
}

/**
 * Trunca una fecha a bloques exactos de 30 minutos (HH:00:00 o HH:30:00)
 * en formato DATETIME de MySQL ('YYYY-MM-DD HH:mm:00').
 *
 * @param {Date} [fecha=new Date()]
 * @returns {string}
 */
function calcularVentanaInicio(fecha = new Date()) {
    const pad = (n) => String(n).padStart(2, '0');
    const anio = fecha.getFullYear();
    const mes = pad(fecha.getMonth() + 1);
    const dia = pad(fecha.getDate());
    const hora = pad(fecha.getHours());
    const minutoVentana = fecha.getMinutes() < 30 ? '00' : '30';

    return `${anio}-${mes}-${dia} ${hora}:${minutoVentana}:00`;
}

/**
 * Registra una visualización deduplicada en ventana de 30 minutos (HU-17).
 * Valida objetivo exclusivo (chk_visualizaciones_un_objetivo) y existencia en
 * estado 'publicado'.
 *
 * @param {{
 *   id_emprendimiento?: number|string|null,
 *   id_producto?: number|string|null,
 *   ip?: string,
 *   userAgent?: string
 * }} datos
 * @returns {Promise<{ registrada: boolean }>}
 */
async function registrarVisualizacion(datos = {}) {
    const {
        id_emprendimiento,
        id_producto,
        ip = 'unknown',
        userAgent = '',
    } = datos;

    const tieneEmprendimiento = id_emprendimiento !== undefined && id_emprendimiento !== null && id_emprendimiento !== '';
    const tieneProducto = id_producto !== undefined && id_producto !== null && id_producto !== '';

    if (tieneEmprendimiento === tieneProducto) {
        throw crearErrorHttp(
            'Debe especificar exactamente un objetivo: id_emprendimiento o id_producto.',
            400
        );
    }

    let idEmprendimientoNum = null;
    let idProductoNum = null;

    if (tieneEmprendimiento) {
        idEmprendimientoNum = parsearEnteroPositivo(id_emprendimiento);
        if (Number.isNaN(idEmprendimientoNum)) {
            throw crearErrorHttp('El identificador id_emprendimiento debe ser un entero positivo.', 400);
        }

        const existe = await estadisticasRepository.existeEmprendimientoPublicado(idEmprendimientoNum);
        if (!existe) {
            throw crearErrorHttp('El emprendimiento especificado no existe o no está publicado.', 404);
        }
    } else {
        idProductoNum = parsearEnteroPositivo(id_producto);
        if (Number.isNaN(idProductoNum)) {
            throw crearErrorHttp('El identificador id_producto debe ser un entero positivo.', 400);
        }

        const existe = await estadisticasRepository.existeProductoPublicado(idProductoNum);
        if (!existe) {
            throw crearErrorHttp('La publicación especificada no existe o no está publicada.', 404);
        }
    }

    const sessionHash = calcularSessionHash(ip, userAgent);
    const ventanaInicio = calcularVentanaInicio();

    const registrada = await estadisticasRepository.registrarVisualizacion({
        id_emprendimiento: idEmprendimientoNum,
        id_producto: idProductoNum,
        session_hash: sessionHash,
        ventana_inicio: ventanaInicio,
    });

    return { registrada };
}

/**
 * Obtiene el tablero de métricas privadas para el emprendimiento del usuario
 * autenticado (HU-18, RNF-02).
 *
 * @param {number} idUsuario
 * @returns {Promise<{
 *   resumenPerfil: {
 *     totalVisitasPerfil: number,
 *     visitasUltimos7Dias: number,
 *     visitasUltimos30Dias: number
 *   },
 *   resumenPublicaciones: {
 *     totalVistaProductos: number,
 *     publicacionesActivas: number
 *   },
 *   metricasPorPublicacion: Array<{
 *     id_producto: number,
 *     nombre: string,
 *     tipo: string,
 *     estado: string,
 *     total_vistas: number,
 *     vistas_ultimos_30_dias: number
 *   }>
 * }>}
 */
async function obtenerEstadisticasMiNegocio(idUsuario) {
    const emprendimiento = await estadisticasRepository.obtenerEmprendimientoPorUsuario(idUsuario);

    if (!emprendimiento) {
        throw crearErrorHttp('Aún no tienes un emprendimiento registrado para consultar estadísticas.', 404);
    }

    const idEmprendimiento = emprendimiento.id_emprendimiento;

    const [resumenPerfil, resumenPublicaciones, metricasPorPublicacion] = await Promise.all([
        estadisticasRepository.obtenerResumenPerfil(idEmprendimiento),
        estadisticasRepository.obtenerResumenPublicaciones(idEmprendimiento),
        estadisticasRepository.obtenerMetricasPorPublicacion(idEmprendimiento),
    ]);

    return {
        resumenPerfil,
        resumenPublicaciones,
        metricasPorPublicacion,
    };
}

module.exports = {
    calcularSessionHash,
    calcularVentanaInicio,
    registrarVisualizacion,
    obtenerEstadisticasMiNegocio,
};
