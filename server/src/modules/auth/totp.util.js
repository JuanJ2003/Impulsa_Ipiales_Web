const {
    createHmac,
    createHash,
    createCipheriv,
    createDecipheriv,
    randomBytes,
    timingSafeEqual,
} = require('node:crypto');
const env = require('../../config/env');

const RFC4648_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/**
 * Codifica un Buffer en Base32 (RFC 4648) sin relleno.
 */
function base32Encode(buffer) {
    let bits = 0;
    let value = 0;
    let output = '';

    for (let i = 0; i < buffer.length; i++) {
        value = (value << 8) | buffer[i];
        bits += 8;

        while (bits >= 5) {
            output += RFC4648_ALPHABET[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }

    if (bits > 0) {
        output += RFC4648_ALPHABET[(value << (5 - bits)) & 31];
    }

    return output;
}

/**
 * Decodifica una cadena Base32 (RFC 4648) en Buffer.
 */
function base32Decode(base32Str) {
    if (typeof base32Str !== 'string') {
        throw new Error('La cadena Base32 debe ser de tipo string.');
    }

    const cleaned = base32Str.toUpperCase().replace(/=+$/, '').replace(/\s+/g, '');
    let bits = 0;
    let value = 0;
    const bytes = [];

    for (let i = 0; i < cleaned.length; i++) {
        const char = cleaned[i];
        const idx = RFC4648_ALPHABET.indexOf(char);
        if (idx === -1) {
            throw new Error(`Carácter Base32 no válido: ${char}`);
        }

        value = (value << 5) | idx;
        bits += 5;

        if (bits >= 8) {
            bytes.push((value >>> (bits - 8)) & 255);
            bits -= 8;
        }
    }

    return Buffer.from(bytes);
}

/**
 * Deriva la clave de 32 bytes para aes-256-gcm a partir de la configuración.
 */
function obtenerClaveCifrado() {
    return createHash('sha256').update(env.mfa.encryptionKey).digest();
}

/**
 * Cifra simétricamente el objeto con el secreto MFA y metadatos con aes-256-gcm.
 * Formato resultante: <ivHex>:<tagHex>:<cipherHex>
 */
function cifrarPayloadMfa(payloadObj) {
    const key = obtenerClaveCifrado();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);

    const json = JSON.stringify(payloadObj);
    const ciphertext = Buffer.concat([
        cipher.update(json, 'utf8'),
        cipher.final(),
    ]);

    const tag = cipher.getAuthTag();

    return `${iv.toString('hex')}:${tag.toString('hex')}:${ciphertext.toString('hex')}`;
}

/**
 * Descifra el objeto serializado con aes-256-gcm verificando autenticidad.
 */
function descifrarPayloadMfa(encryptedString) {
    if (typeof encryptedString !== 'string') {
        throw new Error('Formato de secreto cifrado no válido.');
    }

    const partes = encryptedString.split(':');
    if (partes.length !== 3) {
        throw new Error('Estructura de secreto cifrado corrupta o no reconocida.');
    }

    const [ivHex, tagHex, cipherHex] = partes;
    const key = obtenerClaveCifrado();
    const iv = Buffer.from(ivHex, 'hex');
    const tag = Buffer.from(tagHex, 'hex');

    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);

    const decrypted = Buffer.concat([
        decipher.update(Buffer.from(cipherHex, 'hex')),
        decipher.final(),
    ]);

    return JSON.parse(decrypted.toString('utf8'));
}

/**
 * Genera un secreto aleatorio de 20 bytes en Base32 (32 caracteres).
 */
function generarSecretoBase32() {
    const buffer = randomBytes(20);
    return base32Encode(buffer);
}

/**
 * Genera un código de recuperación único formateado (ej. 16 caracteres hex en bloques de 4).
 */
function generarCodigoRecuperacion() {
    const raw = randomBytes(8).toString('hex').toUpperCase();
    return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}`;
}

/**
 * Calcula el hash SHA-256 de un código de recuperación normalizado.
 */
function hashCodigoRecuperacion(codigo) {
    const normalizado = String(codigo || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    return createHash('sha256').update(normalizado).digest('hex');
}

/**
 * Genera la URI estándar otpauth://totp/ para registrar en Google/Microsoft Authenticator.
 */
function generarUriOtpauth({ secret, correo, issuer = env.mfa.issuer }) {
    const issuerEnc = encodeURIComponent(issuer);
    const accountEnc = encodeURIComponent(correo);
    const label = `${issuerEnc}:${accountEnc}`;

    return `otpauth://totp/${label}?secret=${secret}&issuer=${issuerEnc}&algorithm=SHA1&digits=6&period=30`;
}

/**
 * Calcula el código TOTP de 6 dígitos para un time-step counter dado (RFC 6238).
 */
function calcularTotpParaCounter(secretBase32, counter) {
    const secretBuffer = base32Decode(secretBase32);

    const counterBuffer = Buffer.alloc(8);
    counterBuffer.writeBigUInt64BE(BigInt(counter));

    const hmac = createHmac('sha1', secretBuffer).update(counterBuffer).digest();

    const offset = hmac[hmac.length - 1] & 0x0f;
    const binary =
        ((hmac[offset] & 0x7f) << 24) |
        ((hmac[offset + 1] & 0xff) << 16) |
        ((hmac[offset + 2] & 0xff) << 8) |
        (hmac[offset + 3] & 0xff);

    const otp = (binary % 1000000).toString().padStart(6, '0');
    return otp;
}

/**
 * Verifica un código TOTP de 6 dígitos con tolerancia de ±1 ventana (30s)
 * y protección contra reutilización de código en la misma ventana temporal.
 */
function validarCodigoTotp(secretBase32, codigo, lastUsedCounter = null) {
    if (typeof codigo !== 'string' || !/^\d{6}$/.test(codigo.trim())) {
        return { valido: false, motivo: 'invalido' };
    }

    const codigoLimpio = codigo.trim();
    const ahoraSegundos = Math.floor(Date.now() / 1000);
    const pasoActual = Math.floor(ahoraSegundos / 30);

    // Ventanas a comprobar: actual - 1, actual, actual + 1 (tolerancia ±1 ventana de 30s)
    const pasos = [pasoActual, pasoActual - 1, pasoActual + 1];

    for (const paso of pasos) {
        const codigoEsperado = calcularTotpParaCounter(secretBase32, paso);

        const bufA = Buffer.from(codigoLimpio, 'utf8');
        const bufB = Buffer.from(codigoEsperado, 'utf8');

        if (bufA.length === bufB.length && timingSafeEqual(bufA, bufB)) {
            // Protección contra reutilización en la misma ventana
            if (lastUsedCounter !== null && paso <= Number(lastUsedCounter)) {
                return { valido: false, motivo: 'reutilizado' };
            }

            return { valido: true, matchingCounter: paso };
        }
    }

    return { valido: false, motivo: 'invalido' };
}

/**
 * Verifica un código (TOTP o de recuperación) contra la carga cifrada almacenada.
 * Si es válido, actualiza el estado interno (lastUsedCounter o recoveryCodeUsed)
 * y retorna el nuevo secreto cifrado listo para persistir.
 */
function verificarSegundoFactorConPayload(secretoCifrado, codigoIngresado) {
    if (!secretoCifrado) {
        return {
            valido: false,
            motivo: 'No hay configuración de verificación en dos pasos activa para este usuario.',
        };
    }

    let payload;
    try {
        payload = descifrarPayloadMfa(secretoCifrado);
    } catch {
        return {
            valido: false,
            motivo: 'Error al descifrar los datos de verificación en dos pasos.',
        };
    }

    if (!codigoIngresado || typeof codigoIngresado !== 'string') {
        return {
            valido: false,
            motivo: 'Debe ingresar un código de 6 dígitos o un código de recuperación.',
        };
    }

    const codigoLimpio = codigoIngresado.trim();

    // 1. Probar primero si es código de recuperación de emergencia
    const hashIngresado = hashCodigoRecuperacion(codigoLimpio);
    if (payload.recoveryCodeHash && hashIngresado === payload.recoveryCodeHash) {
        if (payload.recoveryCodeUsed) {
            return {
                valido: false,
                motivo: 'El código de recuperación de emergencia ya fue utilizado anteriormente.',
            };
        }

        payload.recoveryCodeUsed = true;
        const secretoActualizado = cifrarPayloadMfa(payload);

        return {
            valido: true,
            esRecuperacion: true,
            secretoActualizado,
        };
    }

    // 2. Probar si es código TOTP de 6 dígitos
    if (/^\d{6}$/.test(codigoLimpio)) {
        const resultadoTotp = validarCodigoTotp(
            payload.secret,
            codigoLimpio,
            payload.lastUsedCounter
        );

        if (resultadoTotp.valido) {
            payload.lastUsedCounter = resultadoTotp.matchingCounter;
            const secretoActualizado = cifrarPayloadMfa(payload);

            return {
                valido: true,
                esRecuperacion: false,
                secretoActualizado,
            };
        }

        if (resultadoTotp.motivo === 'reutilizado') {
            return {
                valido: false,
                motivo: 'Este código de verificación ya fue utilizado. Espera el siguiente código en tu aplicación.',
            };
        }

        return {
            valido: false,
            motivo: 'Código de verificación incorrecto o expirado.',
        };
    }

    return {
        valido: false,
        motivo: 'El código debe ser de 6 dígitos numéricos o un código de recuperación válido.',
    };
}

module.exports = {
    base32Encode,
    base32Decode,
    cifrarPayloadMfa,
    descifrarPayloadMfa,
    generarSecretoBase32,
    generarCodigoRecuperacion,
    hashCodigoRecuperacion,
    generarUriOtpauth,
    calcularTotpParaCounter,
    validarCodigoTotp,
    verificarSegundoFactorConPayload,
};

