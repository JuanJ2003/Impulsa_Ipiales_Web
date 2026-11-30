const fs = require('node:fs');
const path = require('node:path');

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const env = require('./config/env');
const apiRoutes = require('./routes');

const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');

function resolveClientDistDir() {
    const candidates = [
        path.resolve(__dirname, '../../client/dist/client/browser'),
        path.resolve(__dirname, '../../client/dist/client'),
    ];

    for (const candidate of candidates) {
        if (fs.existsSync(path.join(candidate, 'index.html'))) {
            return candidate;
        }
    }

    return null;
}

const app = express();

app.disable('x-powered-by');
// Confía en el primer proxy inverso (Railway) para que express-rate-limit e IP funcionen correctamente.
app.set('trust proxy', 1);

if (env.nodeEnv !== 'production') {
    app.set('etag', false);

    app.use('/api/v1', (req, res, next) => {
        res.setHeader('Cache-Control', 'no-store');
        next();
    });
}

app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "'unsafe-inline'"],
                styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
                fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
                imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
                connectSrc: ["'self'", ...env.clientOrigins],
            },
        },
    })
);

// Permite solicitudes desde los orígenes autorizados del frontend.
app.use(
    cors({
        origin(origin, callback) {
            if (!origin) {
                return callback(null, true);
            }

            const normalizedOrigin = origin.replace(/\/+$/, '');
            if (env.clientOrigins.includes(normalizedOrigin)) {
                return callback(null, true);
            }

            return callback(null, false);
        },
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    })
);

// Permite recibir solicitudes cuyo cuerpo contiene JSON.
app.use(express.json({ limit: '1mb' }));

// Archivos públicos subidos (imágenes de emprendimientos y publicaciones).
// Helmet restringe por defecto los recursos a mismo origen; en desarrollo el frontend corre
// en otro origen, por lo que se habilita su carga cruzada solo para esta carpeta estática.
app.use(
    '/uploads',
    (req, res, next) => {
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
        next();
    },
    express.static(path.join(__dirname, '../uploads'), {
        index: false,
        dotfiles: 'ignore',
    })
);

// Endpoint básico para comprobar que la API responde.
app.get('/api/v1/health', (req, res) => {
    res.status(200).json({
        status: 'ok',
        service: 'impulsa-ipiales-api',
    });
});

// Integra los módulos funcionales.
app.use('/api/v1', apiRoutes);

// En producción, sirve el bundle compilado de Angular si existe y habilita fallback SPA.
const clientDistDir = env.nodeEnv === 'production' ? resolveClientDistDir() : null;

if (clientDistDir) {
    app.use(
        express.static(clientDistDir, {
            index: false,
            dotfiles: 'ignore',
        })
    );

    app.use((req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
            return next();
        }

        if (
            req.path === '/api' ||
            req.path.startsWith('/api/') ||
            req.path === '/assets' ||
            req.path.startsWith('/assets/') ||
            req.path === '/uploads' ||
            req.path.startsWith('/uploads/')
        ) {
            return next();
        }

        return res.sendFile(path.join(clientDistDir, 'index.html'));
    });
}

// Deben ubicarse después de las rutas.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
