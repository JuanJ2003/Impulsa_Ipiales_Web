const path = require('node:path');

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const env = require('./config/env');
const apiRoutes = require('./routes');

const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');

const app = express();

app.disable('x-powered-by');

if (env.nodeEnv !== 'production') {
    app.set('etag', false);

    app.use('/api/v1', (req, res, next) => {
        res.setHeader('Cache-Control', 'no-store');
        next();
    });
}

app.use(helmet());

// Permite solicitudes desde el frontend autorizado.
app.use(
    cors({
        origin: env.clientOrigin,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    })
);

// Permite recibir solicitudes cuyo cuerpo contiene JSON.
app.use(express.json({ limit: '1mb' }));

// Archivos públicos subidos (imágenes de emprendimientos y publicaciones).
// Helmet restringe por defecto los recursos a mismo origen; el frontend corre en otro
// origen, por lo que se habilita su carga cruzada solo para esta carpeta estática.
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

// Deben ubicarse después de las rutas.
app.use(notFound);
app.use(errorHandler);

module.exports = app;