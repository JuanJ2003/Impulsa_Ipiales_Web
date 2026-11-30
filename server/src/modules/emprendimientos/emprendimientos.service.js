'use strict';

const emprendimientosRepository = require('./emprendimientos.repository');
const categoriasRepository = require('../categorias/categorias.repository');
const {
    guardarImagenEmprendimiento,
    eliminarArchivoPorUrl,
    eliminarArchivoFisico,
} = require('../../middlewares/upload-imagen');

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGEX_URL_HTTP = /^https?:\/\/.+/i;
const REGEX_TELEFONO_CARACTERES = /^\+?[\d\s\-()]{7,20}$/;

/**
 * Valida un formato de número telefónico (7 a 15 dígitos numéricos).
 *
 * @param {string} valor
 * @param {string} etiqueta
 */
function validarFormatoTelefono(valor, etiqueta) {
    if (!valor) return;
    const digitos = valor.replace(/\D/g, '');
    if (!REGEX_TELEFONO_CARACTERES.test(valor) || digitos.length < 7 || digitos.length > 15) {
        const error = new Error(`El ${etiqueta} debe contener un número válido de 7 a 15 dígitos.`);
        error.status = 400;
        throw error;
    }
}

/**
 * Valida que una URL inicie con http:// o https://
 *
 * @param {string} url
 * @param {string} etiqueta
 */
function validarFormatoUrl(url, etiqueta) {
    if (!url) return;
    if (!REGEX_URL_HTTP.test(url)) {
        const error = new Error(`El enlace de ${etiqueta} debe iniciar con http:// o https://.`);
        error.status = 400;
        throw error;
    }
}

/**
 * Valida y normaliza los datos de un emprendimiento (HU-03 / HU-04 / HU-11).
 *
 * @param {object} datos
 * @returns {Promise<object>}
 */
async function validarYNormalizarDatos(datos = {}) {
    // Normalizar enlaces_redes si viene como string JSON o como objeto
    let redes = {};
    if (datos.enlaces_redes) {
        if (typeof datos.enlaces_redes === 'string') {
            try {
                redes = JSON.parse(datos.enlaces_redes);
            } catch {
                redes = {};
            }
        } else if (typeof datos.enlaces_redes === 'object') {
            redes = datos.enlaces_redes;
        }
    }

    // Extracción tolerante de nombres de campos
    const nombre = (datos.nombre_negocio ?? datos.nombre)?.toString().trim() ?? '';
    const descripcion = (datos.descripcion)?.toString().trim() ?? '';
    const idCategoriaRaw = datos.id_categoria_emprendimiento ?? datos.id_categoria;

    const telefono = (datos.telefono_contacto ?? datos.telefono)?.toString().trim() || null;
    const whatsapp = (datos.whatsapp ?? redes.whatsapp)?.toString().trim() || null;
    const correo = (datos.correo_contacto ?? datos.correo)?.toString().trim() || null;

    const instagram = (datos.instagram_url ?? redes.instagram_url)?.toString().trim() || null;
    const facebook = (datos.facebook_url ?? redes.facebook_url)?.toString().trim() || null;
    const sitioWeb = (datos.sitio_web_url ?? redes.sitio_web_url)?.toString().trim() || null;

    // 1. Validación de nombre_negocio
    if (!nombre || nombre.length < 3 || nombre.length > 150) {
        const error = new Error('El nombre del negocio es obligatorio y debe tener entre 3 y 150 caracteres.');
        error.status = 400;
        throw error;
    }

    // 2. Validación de categoría (entero positivo perteneciente a categoría activa)
    const idCategoria = Number(idCategoriaRaw);
    if (!idCategoriaRaw || !Number.isInteger(idCategoria) || idCategoria <= 0) {
        const error = new Error('Debe seleccionar una categoría válida para el emprendimiento.');
        error.status = 400;
        throw error;
    }

    const categoriaActiva = await categoriasRepository.obtenerEmprendimientoPorId(idCategoria);
    if (!categoriaActiva) {
        const error = new Error('La categoría seleccionada no existe o no se encuentra activa.');
        error.status = 400;
        throw error;
    }

    // 3. Validación de descripción
    if (!descripcion || descripcion.length < 3) {
        const error = new Error('La descripción del negocio es obligatoria y debe tener al menos 3 caracteres.');
        error.status = 400;
        throw error;
    }

    // 4. Canal de contacto obligatorio (HU-11)
    if (!telefono && !whatsapp && !correo) {
        const error = new Error('Debe proporcionar al menos un canal de contacto directo (teléfono, WhatsApp o correo electrónico).');
        error.status = 400;
        throw error;
    }

    // 5. Validaciones de formato de contacto
    if (telefono) {
        validarFormatoTelefono(telefono, 'teléfono de contacto');
    }
    if (whatsapp) {
        validarFormatoTelefono(whatsapp, 'número de WhatsApp');
    }
    if (correo) {
        if (!REGEX_EMAIL.test(correo) || correo.length > 254) {
            const error = new Error('El correo de contacto no tiene un formato de correo electrónico válido.');
            error.status = 400;
            throw error;
        }
    }

    // 6. Validaciones de formato de enlaces web y redes sociales
    if (instagram) validarFormatoUrl(instagram, 'Instagram');
    if (facebook) validarFormatoUrl(facebook, 'Facebook');
    if (sitioWeb) validarFormatoUrl(sitioWeb, 'sitio web');

    return {
        nombre,
        descripcion,
        id_categoria_emprendimiento: idCategoria,
        telefono_contacto: telefono,
        correo_contacto: correo,
        whatsapp,
        enlaces_redes: {
            whatsapp,
            instagram_url: instagram,
            facebook_url: facebook,
            sitio_web_url: sitioWeb,
        },
    };
}

/**
 * Retorna la lista de emprendimientos en estado 'publicado' para el catálogo (HU-08 / HU-12).
 * Permite filtrar opcionalmente por término de búsqueda (q) y categoría comercial.
 *
 * @param {{ q?: string, categoria?: number|string }} [filtros={}]
 * @returns {Promise<Array>}
 */
async function obtenerEmprendimientosPublicados(filtros = {}) {
    return emprendimientosRepository.obtenerEmprendimientosPublicados(filtros);
}

/**
 * Retorna el emprendimiento registrado por el usuario.
 * Lanza un error 404 controlado si no existe, para que el
 * controlador pueda informar al frontend que debe mostrar el
 * formulario de registro.
 *
 * @param {number|string} idUsuario
 * @returns {Promise<object>}
 */
async function obtenerPorUsuario(idUsuario) {
    const emprendimiento = await emprendimientosRepository.obtenerPorUsuario(idUsuario);

    if (!emprendimiento) {
        const error = new Error('El usuario aún no tiene un emprendimiento registrado.');
        error.status = 404;
        throw error;
    }

    return emprendimiento;
}

/**
 * Registra un nuevo emprendimiento para el usuario (HU-03).
 * Valida campos obligatorios base, canales de contacto y formatos (HU-03 / HU-11).
 *
 * @param {number|string} idUsuario
 * @param {object} datos
 * @returns {Promise<{ id: number, estado: string }>}
 */
async function registrar(idUsuario, datos = {}, archivoImagen = null) {
    const datosNormalizados = await validarYNormalizarDatos(datos);
    let imagenUrlFinal = null;

    try {
        const id = await emprendimientosRepository.crear(idUsuario, {
            ...datosNormalizados,
            imagen_url: null,
        });

        if (archivoImagen) {
            imagenUrlFinal = guardarImagenEmprendimiento(archivoImagen, {
                idEmprendimiento: id,
                nombreNegocio: datosNormalizados.nombre,
            });
            await emprendimientosRepository.actualizarImagenPorId(id, imagenUrlFinal);
        }

        return { id, estado: 'pendiente_revision', imagen_url: imagenUrlFinal };
    } catch (err) {
        if (imagenUrlFinal) {
            eliminarArchivoPorUrl(imagenUrlFinal);
        } else if (archivoImagen && archivoImagen.path) {
            eliminarArchivoFisico(archivoImagen.path);
        }
        // ER_DUP_ENTRY indica que el usuario ya tiene un emprendimiento (UNIQUE id_usuario)
        if (err.code === 'ER_DUP_ENTRY') {
            const conflict = new Error('Ya tienes un emprendimiento registrado.');
            conflict.status = 409;
            throw conflict;
        }
        throw err;
    }
}

/**
 * Actualiza el emprendimiento del usuario autenticado (HU-04).
 * Valida campos y formatos requeridos.
 * Regla de negocio: el estado se fuerza a 'pendiente_revision' para moderación.
 *
 * @param {number|string} idUsuario
 * @param {object} datos
 * @returns {Promise<{ estado: string, imagen_url: string|null }>}
 */
async function actualizarEmprendimiento(idUsuario, datos = {}, archivoImagen = null) {
    const emprendimientoExistente = await emprendimientosRepository.obtenerPorUsuario(idUsuario);
    if (!emprendimientoExistente) {
        if (archivoImagen && archivoImagen.path) {
            eliminarArchivoFisico(archivoImagen.path);
        }
        const error = new Error('No se encontró un emprendimiento asociado a tu cuenta para actualizar.');
        error.status = 404;
        throw error;
    }

    const datosNormalizados = await validarYNormalizarDatos(datos);
    let imagenUrlNueva = null;

    try {
        if (archivoImagen) {
            imagenUrlNueva = guardarImagenEmprendimiento(archivoImagen, {
                idEmprendimiento: emprendimientoExistente.id_emprendimiento,
                nombreNegocio: datosNormalizados.nombre,
            });
        }

        // Si no llega imagen nueva se conserva la existente (imagen_url = COALESCE(?, imagen_url))
        await emprendimientosRepository.actualizarPorUsuario(idUsuario, {
            ...datosNormalizados,
            imagen_url: imagenUrlNueva,
        });
    } catch (err) {
        if (imagenUrlNueva) {
            eliminarArchivoPorUrl(imagenUrlNueva);
        } else if (archivoImagen && archivoImagen.path) {
            eliminarArchivoFisico(archivoImagen.path);
        }
        throw err;
    }

    // Limpia del disco la imagen anterior cuando fue reemplazada
    if (imagenUrlNueva && emprendimientoExistente.imagen_url !== imagenUrlNueva) {
        eliminarArchivoPorUrl(emprendimientoExistente.imagen_url);
    }

    return {
        estado: 'pendiente_revision',
        imagen_url: imagenUrlNueva ?? emprendimientoExistente.imagen_url ?? null,
    };
}

/**
 * Retorna el perfil comercial de un emprendimiento publicado por su ID (HU-09).
 * Lanza un error 404 si el emprendimiento no existe o no se encuentra publicado.
 *
 * @param {number|string} id
 * @returns {Promise<object>}
 */
async function obtenerEmprendimientoPublicadoPorId(id) {
    const idNumero = Number(id);
    if (!id || !Number.isInteger(idNumero) || idNumero <= 0) {
        const error = new Error('El emprendimiento solicitado no existe o no se encuentra publicado.');
        error.status = 404;
        throw error;
    }

    const emprendimiento = await emprendimientosRepository.obtenerEmprendimientoPublicadoPorId(idNumero);
    if (!emprendimiento) {
        const error = new Error('El emprendimiento solicitado no existe o no se encuentra publicado.');
        error.status = 404;
        throw error;
    }

    return emprendimiento;
}

/**
 * Retorna las publicaciones (productos/servicios) en estado 'publicado'
 * pertenecientes a un emprendimiento publicado (HU-09).
 * Lanza un error 404 si el emprendimiento no existe o no se encuentra publicado.
 *
 * @param {number|string} id
 * @returns {Promise<Array<object>>}
 */
async function obtenerPublicacionesPorEmprendimiento(id) {
    // Valida que el negocio exista y esté en estado 'publicado' antes de listar
    await obtenerEmprendimientoPublicadoPorId(id);

    return emprendimientosRepository.obtenerPublicacionesPorEmprendimiento(Number(id));
}

module.exports = {
    obtenerEmprendimientosPublicados,
    obtenerPorUsuario,
    registrar,
    actualizarEmprendimiento,
    obtenerEmprendimientoPublicadoPorId,
    obtenerPublicacionesPorEmprendimiento,
};