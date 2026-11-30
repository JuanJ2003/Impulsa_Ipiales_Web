const env = require('./config/env');
const app = require('./app');
const pool = require('./database/pool');

async function startServer() {
    // Verificamos la conexión a MySQL antes de iniciar.
    await pool.query('SELECT 1');

    const server = app.listen(env.port, env.host, () => {
        console.log(`API disponible en http://${env.host}:${env.port} (${env.nodeEnv})`);
    });

    return server;
}

startServer().catch((error) => {
    console.error('No se pudo iniciar la API:', error.message);
    process.exit(1);
});
