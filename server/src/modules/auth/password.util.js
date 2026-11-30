const { scrypt, randomBytes, timingSafeEqual } = require('node:crypto');

const SALT_BYTES = 16;
const KEY_LENGTH = 64;
const ALGORITHM = 'scrypt';

function derivarClave(password, salt) {
    return new Promise((resolve, reject) => {
        scrypt(password, salt, KEY_LENGTH, (error, derivedKey) => {
            if (error) {
                return reject(error);
            }

            return resolve(derivedKey);
        });
    });
}

async function hashPassword(password) {
    const salt = randomBytes(SALT_BYTES);
    const hash = await derivarClave(password, salt);

    return `${ALGORITHM}$${salt.toString('hex')}$${hash.toString('hex')}`;
}

async function verifyPassword(password, storedHash) {
    if (typeof password !== 'string' || typeof storedHash !== 'string') {
        return false;
    }

    const [algoritmo, saltHex, hashHex] = storedHash.split('$');

    if (algoritmo !== ALGORITHM || !saltHex || !hashHex) {
        return false;
    }

    const expected = Buffer.from(hashHex, 'hex');

    if (expected.length !== KEY_LENGTH) {
        return false;
    }

    const actual = await derivarClave(password, Buffer.from(saltHex, 'hex'));

    return timingSafeEqual(actual, expected);
}

module.exports = {
    hashPassword,
    verifyPassword,
};
