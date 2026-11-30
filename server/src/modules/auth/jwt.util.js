const { createHmac, timingSafeEqual } = require('node:crypto');
const env = require('../../config/env');

function signToken(payload = {}, expiresInSeconds = env.jwt.expiresInSeconds) {
    const now = Math.floor(Date.now() / 1000);
    const exp = now + Math.floor(Number(expiresInSeconds));

    const header = {
        alg: 'HS256',
        typ: 'JWT',
    };

    const fullPayload = {
        ...payload,
        sub: payload.sub,
        rol: payload.rol,
        mfaVerificado: Boolean(payload.mfaVerificado),
        iat: now,
        exp,
    };

    const headerB64 = Buffer.from(JSON.stringify(header), 'utf8').toString('base64url');
    const payloadB64 = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
    const signingInput = `${headerB64}.${payloadB64}`;

    const signatureB64 = createHmac('sha256', env.jwt.secret)
        .update(signingInput)
        .digest('base64url');

    return `${signingInput}.${signatureB64}`;
}

function verifyToken(token) {
    if (typeof token !== 'string' || !token.trim()) {
        throw new Error('Token ausente o malformado.');
    }

    const parts = token.trim().split('.');
    if (parts.length !== 3) {
        throw new Error('Estructura de token inválida.');
    }

    const [headerB64, payloadB64, signatureB64] = parts;
    const signingInput = `${headerB64}.${payloadB64}`;

    const expectedSig = createHmac('sha256', env.jwt.secret)
        .update(signingInput)
        .digest();

    let actualSig;
    try {
        actualSig = Buffer.from(signatureB64, 'base64url');
    } catch {
        throw new Error('Firma con formato inválido.');
    }

    if (
        actualSig.length !== expectedSig.length ||
        !timingSafeEqual(actualSig, expectedSig)
    ) {
        throw new Error('Firma del token inválida.');
    }

    let header;
    let payload;
    try {
        header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
        payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    } catch {
        throw new Error('Contenido del token ilegible.');
    }

    if (header.alg !== 'HS256') {
        throw new Error('Algoritmo de token no soportado.');
    }

    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp === 'number' && payload.exp <= now) {
        throw new Error('El token ha expirado.');
    }

    return payload;
}

module.exports = {
    signToken,
    verifyToken,
};

