const path = require('node:path');
const dotenv = require('dotenv');

// Carga el archivo .env ubicado en la raíz de server (si existe en desarrollo local).
dotenv.config({
    path: path.resolve(__dirname, '../../.env'),
});

const INSECURE_SECRET_VALUES = new Set([
    'impulsa_ipiales_dev_jwt_secret_key_minimum_32_characters_long_for_security',
    'impulsa_ipiales_dev_mfa_aes256_key_32_bytes_safe!',
    'clave secreta segura para firmar tokens jwt (mínimo 32 caracteres)',
    'clave secreta segura para cifrar los secretos totp en la base de datos (mínimo 32 caracteres)',
    'clave_secreta_de_al_menos_32_caracteres',
    'changeme',
    'secret',
    'default',
]);

function trimEnv(name) {
    const value = process.env[name];
    return typeof value === 'string' ? value.trim() : '';
}

function firstNonEmptyEnv(names) {
    for (const name of names) {
        const value = trimEnv(name);
        if (value) {
            return value;
        }
    }

    return '';
}

function positiveIntegerValue(rawValue, name, defaultValue) {
    if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
        return defaultValue;
    }

    const value = Number(rawValue);

    if (!Number.isInteger(value) || value <= 0) {
        throw new Error(
            `La variable de entorno ${name} debe ser un entero positivo`
        );
    }

    return value;
}

function positiveInteger(name, defaultValue) {
    return positiveIntegerValue(process.env[name], name, defaultValue);
}

function parseMysqlUrl() {
    const rawUrl = trimEnv('MYSQL_URL');
    if (!rawUrl) {
        return null;
    }

    let parsed;
    try {
        parsed = new URL(rawUrl);
    } catch {
        throw new Error('La variable de entorno MYSQL_URL no tiene un formato de URL válido.');
    }

    if (parsed.protocol !== 'mysql:' && parsed.protocol !== 'mysql2:') {
        throw new Error('La variable de entorno MYSQL_URL debe utilizar el protocolo mysql://.');
    }

    return {
        host: parsed.hostname || '',
        port: parsed.port || '',
        user: parsed.username ? decodeURIComponent(parsed.username) : '',
        password: parsed.password ? decodeURIComponent(parsed.password) : '',
        name: parsed.pathname ? decodeURIComponent(parsed.pathname.replace(/^\/+/, '')) : '',
    };
}

function resolveDatabaseConfig() {
    const urlConfig = parseMysqlUrl();

    const host = firstNonEmptyEnv(['DB_HOST', 'MYSQLHOST']) || (urlConfig ? urlConfig.host : '');
    const portRaw = firstNonEmptyEnv(['DB_PORT', 'MYSQLPORT']) || (urlConfig ? urlConfig.port : '');
    const user = firstNonEmptyEnv(['DB_USER', 'MYSQLUSER']) || (urlConfig ? urlConfig.user : '');
    const password = firstNonEmptyEnv(['DB_PASSWORD', 'MYSQLPASSWORD']) || (urlConfig ? urlConfig.password : '');
    const name = firstNonEmptyEnv(['DB_NAME', 'MYSQLDATABASE']) || (urlConfig ? urlConfig.name : '');

    if (!host) {
        throw new Error('Falta configurar el host de MySQL (DB_HOST, MYSQLHOST o MYSQL_URL).');
    }
    if (!user) {
        throw new Error('Falta configurar el usuario de MySQL (DB_USER, MYSQLUSER o MYSQL_URL).');
    }
    if (!password) {
        throw new Error('Falta configurar la contraseña de MySQL (DB_PASSWORD, MYSQLPASSWORD o MYSQL_URL).');
    }
    if (!name) {
        throw new Error('Falta configurar el nombre de la base de datos MySQL (DB_NAME, MYSQLDATABASE o MYSQL_URL).');
    }

    return Object.freeze({
        host,
        port: positiveIntegerValue(portRaw, 'DB_PORT/MYSQLPORT', 3306),
        user,
        password,
        name,
    });
}

const nodeEnv = trimEnv('NODE_ENV') || 'development';

function validateProductionSecret(name, value) {
    if (!value) {
        throw new Error(
            `Falta configurar la variable de entorno ${name} para el entorno de producción`
        );
    }

    if (INSECURE_SECRET_VALUES.has(value.toLowerCase()) || INSECURE_SECRET_VALUES.has(value)) {
        throw new Error(
            `La variable de entorno ${name} utiliza un valor inseguro por defecto y no puede usarse en producción`
        );
    }

    if (value.length < 32) {
        throw new Error(
            `La variable de entorno ${name} debe tener al menos 32 caracteres en producción`
        );
    }
}

function getJwtSecret() {
    const raw = trimEnv('JWT_SECRET');

    if (nodeEnv === 'production') {
        validateProductionSecret('JWT_SECRET', raw);
        return raw;
    }

    if (raw) {
        return raw;
    }

    // Valor seguro de respaldo para desarrollo local si aún no se definió en server/.env
    return 'impulsa_ipiales_dev_jwt_secret_key_minimum_32_characters_long_for_security';
}

function getMfaEncryptionKey() {
    const raw = trimEnv('MFA_ENCRYPTION_KEY');

    if (nodeEnv === 'production') {
        validateProductionSecret('MFA_ENCRYPTION_KEY', raw);
        return raw;
    }

    if (raw) {
        return raw;
    }

    // Valor determinista y seguro de respaldo en desarrollo si no se definió en server/.env
    return 'impulsa_ipiales_dev_mfa_aes256_key_32_bytes_safe!';
}

function resolveClientOrigins() {
    const rawOrigins = trimEnv('CLIENT_ORIGIN');
    const origins = rawOrigins
        ? rawOrigins
              .split(',')
              .map((origin) => origin.trim().replace(/\/+$/, ''))
              .filter(Boolean)
        : [];

    const railwayDomain = trimEnv('RAILWAY_PUBLIC_DOMAIN')
        .replace(/^https?:\/\//i, '')
        .replace(/\/+$/, '');

    if (railwayDomain) {
        const railwayOrigin = `https://${railwayDomain}`;
        if (!origins.includes(railwayOrigin)) {
            origins.push(railwayOrigin);
        }
    }

    if (origins.length === 0) {
        origins.push('http://localhost:4200');
    }

    return Object.freeze(origins);
}

const clientOrigins = resolveClientOrigins();

const env = Object.freeze({
    nodeEnv,

    host: trimEnv('HOST') || '0.0.0.0',
    port: positiveInteger('PORT', 3001),

    clientOrigin: clientOrigins[0],
    clientOrigins,

    jwt: Object.freeze({
        secret: getJwtSecret(),
        expiresInSeconds: positiveInteger('JWT_EXPIRES_IN_SECONDS', 28800),
    }),

    mfa: Object.freeze({
        encryptionKey: getMfaEncryptionKey(),
        issuer: trimEnv('MFA_ISSUER') || 'Impulsa Ipiales',
    }),

    smtp: Object.freeze({
        host: trimEnv('SMTP_HOST'),
        port: positiveInteger('SMTP_PORT', 587),
        secure:
            process.env.SMTP_SECURE === 'true' ||
            positiveInteger('SMTP_PORT', 587) === 465,
        user: trimEnv('SMTP_USER'),
        pass: trimEnv('SMTP_PASS'),
        from:
            trimEnv('SMTP_FROM') ||
            trimEnv('SMTP_USER') ||
            'no-reply@impulsaipiales.local',
    }),

    db: resolveDatabaseConfig(),
});

module.exports = env;
