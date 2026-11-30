'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const multer = require('multer');

const UPLOADS_DIR = path.join(__dirname, '..', '..', 'uploads');
const TMP_UPLOADS_DIR = path.join(UPLOADS_DIR, '_tmp');
const UPLOADS_URL_PREFIX = '/uploads/';
const MAX_BYTES = 3 * 1024 * 1024; // 3 MB
const MAX_GALERIA_PUBLICACION = 4;

// Garantiza que la carpeta pública de archivos y la temporal existan.
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(TMP_UPLOADS_DIR, { recursive: true });

const TIPOS_PERMITIDOS = new Map([
    ['image/jpeg', ['.jpg', '.jpeg']],
    ['image/png', ['.png']],
    ['image/webp', ['.webp']],
]);

const MENSAJE_TIPO = 'Formato de imagen no permitido. Use archivos JPG, PNG o WEBP.';
const MENSAJE_TAMANO = 'La imagen supera el tamaño máximo permitido de 3 MB.';
const MENSAJE_CONTENIDO = 'El archivo no es una imagen válida (JPG, PNG o WEBP).';
const MENSAJE_CANTIDAD = `Solo se permiten máximo ${MAX_GALERIA_PUBLICACION} imágenes por publicación.`;

function errorHttp(message, status = 400) {
    const error = new Error(message);
    error.status = status;
    return error;
}

/**
 * Convierte un texto libre en un segmento seguro de carpeta:
 * minúsculas, sin tildes ni ñ, solo caracteres [a-z0-9-].
 *
 * @param {string|null|undefined} texto
 * @param {string} [respaldo='item']
 * @returns {string}
 */
function slugifySegment(texto, respaldo = 'item') {
    if (typeof texto !== 'string') return respaldo;
    const limpio = texto
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 50)
        .replace(/-+$/g, '');

    return limpio || respaldo;
}

const storage = multer.diskStorage({
    destination: (req, _file, cb) => {
        const destino = req.uploadDestination || TMP_UPLOADS_DIR;
        try {
            fs.mkdirSync(destino, { recursive: true });
            cb(null, destino);
        } catch (err) {
            cb(err);
        }
    },
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const aleatorio = crypto.randomBytes(6).toString('hex');
        cb(null, `${Date.now()}-${aleatorio}${ext}`);
    },
});

function fileFilter(_req, file, cb) {
    const extensiones = TIPOS_PERMITIDOS.get(file.mimetype);
    const ext = path.extname(file.originalname).toLowerCase();

    if (!extensiones || !extensiones.includes(ext)) {
        return cb(errorHttp(MENSAJE_TIPO));
    }
    return cb(null, true);
}

const uploadSingleInstance = multer({
    storage,
    fileFilter,
    limits: { fileSize: MAX_BYTES, files: 1 },
});

const uploadGaleriaInstance = multer({
    storage,
    fileFilter,
    limits: { fileSize: MAX_BYTES, files: MAX_GALERIA_PUBLICACION },
});

/**
 * Verifica la firma binaria (magic bytes) del archivo guardado para evitar
 * que un cliente suplante el tipo MIME de un archivo no-imagen.
 */
function tieneFirmaDeImagen(rutaArchivo) {
    const fd = fs.openSync(rutaArchivo, 'r');
    try {
        const buffer = Buffer.alloc(12);
        fs.readSync(fd, buffer, 0, 12, 0);

        const esJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
        const esPng = buffer.subarray(0, 8).equals(
            Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
        );
        const esWebp =
            buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
            buffer.subarray(8, 12).toString('ascii') === 'WEBP';

        return esJpeg || esPng || esWebp;
    } finally {
        fs.closeSync(fd);
    }
}

/**
 * Mueve un archivo entre directorios garantizando la creación recursiva del destino.
 */
function moverArchivo(origen, destino) {
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    try {
        fs.renameSync(origen, destino);
    } catch (err) {
        if (err && err.code === 'EXDEV') {
            fs.copyFileSync(origen, destino);
            fs.unlinkSync(origen);
        } else {
            throw err;
        }
    }
}

/**
 * Elimina de forma segura un archivo temporal o en ruta física dada.
 */
function eliminarArchivoFisico(rutaArchivo) {
    if (typeof rutaArchivo !== 'string' || !rutaArchivo) return;
    fs.unlink(rutaArchivo, () => {});
}

/**
 * Elimina una lista de archivos recibidos por multer.
 */
function eliminarArchivosSubidos(archivos) {
    if (!Array.isArray(archivos)) return;
    for (const archivo of archivos) {
        if (archivo && archivo.path) {
            eliminarArchivoFisico(archivo.path);
        }
    }
}

/**
 * Elimina del disco un archivo referenciado por una imagen_url local
 * ("/uploads/<archivo>" o "/uploads/emp_<id>-<slug>/...").
 * Protege contra path traversal e ignora URLs externas o errores de borrado.
 *
 * @param {string|null|undefined} imagenUrl
 */
function eliminarArchivoPorUrl(imagenUrl) {
    if (typeof imagenUrl !== 'string' || !imagenUrl.startsWith(UPLOADS_URL_PREFIX)) {
        return;
    }

    const relativa = imagenUrl.slice(UPLOADS_URL_PREFIX.length).replace(/^\/+/, '');
    if (!relativa) return;

    const rutaAbsoluta = path.resolve(UPLOADS_DIR, relativa);
    const baseNormalizada = path.resolve(UPLOADS_DIR) + path.sep;
    if (!rutaAbsoluta.startsWith(baseNormalizada)) {
        return;
    }

    fs.unlink(rutaAbsoluta, () => {});
}

/**
 * Construye la carpeta raíz del emprendimiento: `emp_<id>-<slug_negocio>`.
 */
function carpetaEmprendimiento(idEmprendimiento, nombreNegocio) {
    return `emp_${Number(idEmprendimiento)}-${slugifySegment(nombreNegocio, 'negocio')}`;
}

/**
 * Mueve la imagen de un emprendimiento a:
 * `server/uploads/emp_<id>-<slug_negocio>/negocio/<timestamp>-<random>.<ext>`
 * y retorna su URL pública `/uploads/...`.
 */
function guardarImagenEmprendimiento(archivo, { idEmprendimiento, nombreNegocio }) {
    if (!archivo || !archivo.path) return null;

    const ext = path.extname(archivo.originalname || archivo.filename).toLowerCase() || '.jpg';
    const aleatorio = crypto.randomBytes(6).toString('hex');
    const nombreArchivo = `${Date.now()}-${aleatorio}${ext}`;
    const carpetaEmp = carpetaEmprendimiento(idEmprendimiento, nombreNegocio);
    const rutaRelativa = path.posix.join(carpetaEmp, 'negocio', nombreArchivo);
    const rutaDestino = path.join(UPLOADS_DIR, carpetaEmp, 'negocio', nombreArchivo);

    moverArchivo(archivo.path, rutaDestino);
    return `${UPLOADS_URL_PREFIX}${rutaRelativa}`;
}

/**
 * Mueve una imagen de publicación a:
 * `server/uploads/emp_<id>-<slug_negocio>/publicaciones/prod_<id_producto>-<slug_producto>/<timestamp>-<orden>.<ext>`
 * y retorna su URL pública `/uploads/...`.
 */
function guardarImagenPublicacion(
    archivo,
    { idEmprendimiento, nombreNegocio, idProducto, nombreProducto, orden = 1 }
) {
    if (!archivo || !archivo.path) return null;

    const ext = path.extname(archivo.originalname || archivo.filename).toLowerCase() || '.jpg';
    const ordenNum = Math.max(1, Number(orden) || 1);
    const sufijoUnico = crypto.randomBytes(3).toString('hex');
    const nombreArchivo = `${Date.now()}-${ordenNum}-${sufijoUnico}${ext}`;
    const carpetaEmp = carpetaEmprendimiento(idEmprendimiento, nombreNegocio);
    const carpetaProd = `prod_${Number(idProducto)}-${slugifySegment(nombreProducto, 'publicacion')}`;
    const rutaRelativa = path.posix.join(carpetaEmp, 'publicaciones', carpetaProd, nombreArchivo);
    const rutaDestino = path.join(UPLOADS_DIR, carpetaEmp, 'publicaciones', carpetaProd, nombreArchivo);

    moverArchivo(archivo.path, rutaDestino);
    return `${UPLOADS_URL_PREFIX}${rutaRelativa}`;
}

/**
 * Construye la URL relativa pública del archivo subido en la petición (compatibilidad).
 */
function obtenerImagenUrl(req) {
    if (!req.file) return null;
    const rel = path.relative(UPLOADS_DIR, req.file.path).split(path.sep).join('/');
    return `${UPLOADS_URL_PREFIX}${rel}`;
}

/**
 * Extrae todos los archivos de imagen adjuntos en una petición de publicación
 * (compatible con `imagenes` múltiple y `imagen` individual).
 *
 * @param {import('express').Request} req
 * @returns {Array<Express.Multer.File>}
 */
function obtenerArchivosSubidos(req) {
    if (Array.isArray(req.files)) {
        return req.files;
    }
    if (req.files && typeof req.files === 'object') {
        const lista = [];
        if (Array.isArray(req.files.imagenes)) lista.push(...req.files.imagenes);
        if (Array.isArray(req.files.imagen)) lista.push(...req.files.imagen);
        return lista;
    }
    if (req.file) {
        return [req.file];
    }
    return [];
}

/**
 * Middleware reutilizable para una sola imagen: `uploadImagen.single('imagen')`.
 */
function single(campo = 'imagen') {
    const manejador = uploadSingleInstance.single(campo);

    return (req, res, next) => {
        manejador(req, res, (err) => {
            if (err) {
                if (err instanceof multer.MulterError) {
                    const message =
                        err.code === 'LIMIT_FILE_SIZE'
                            ? MENSAJE_TAMANO
                            : `No fue posible procesar la imagen enviada (${campo}).`;
                    return res.status(400).json({ message });
                }
                if (err.status === 400) {
                    return res.status(400).json({ message: err.message });
                }
                return next(err);
            }

            if (req.file && !tieneFirmaDeImagen(req.file.path)) {
                eliminarArchivoFisico(req.file.path);
                return res.status(400).json({ message: MENSAJE_CONTENIDO });
            }

            return next();
        });
    };
}

/**
 * Middleware para galería de publicaciones (hasta 4 imágenes).
 * Acepta tanto el campo `imagenes` (hasta 4) como el campo legado `imagen` (1).
 */
function galeria() {
    const manejador = uploadGaleriaInstance.fields([
        { name: 'imagenes', maxCount: MAX_GALERIA_PUBLICACION },
        { name: 'imagen', maxCount: 1 },
    ]);

    return (req, res, next) => {
        manejador(req, res, (err) => {
            if (err) {
                eliminarArchivosSubidos(obtenerArchivosSubidos(req));
                if (err instanceof multer.MulterError) {
                    let message = 'No fue posible procesar las imágenes enviadas.';
                    if (err.code === 'LIMIT_FILE_SIZE') message = MENSAJE_TAMANO;
                    else if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
                        message = MENSAJE_CANTIDAD;
                    }
                    return res.status(400).json({ message });
                }
                if (err.status === 400) {
                    return res.status(400).json({ message: err.message });
                }
                return next(err);
            }

            const archivos = obtenerArchivosSubidos(req);
            if (archivos.length > MAX_GALERIA_PUBLICACION) {
                eliminarArchivosSubidos(archivos);
                return res.status(400).json({ message: MENSAJE_CANTIDAD });
            }

            for (const archivo of archivos) {
                if (!tieneFirmaDeImagen(archivo.path)) {
                    eliminarArchivosSubidos(archivos);
                    return res.status(400).json({ message: MENSAJE_CONTENIDO });
                }
            }

            return next();
        });
    };
}

module.exports = {
    single,
    galeria,
    slugifySegment,
    guardarImagenEmprendimiento,
    guardarImagenPublicacion,
    obtenerImagenUrl,
    obtenerArchivosSubidos,
    eliminarArchivoFisico,
    eliminarArchivosSubidos,
    eliminarArchivoPorUrl,
    UPLOADS_DIR,
    MAX_BYTES,
    MAX_GALERIA_PUBLICACION,
};
