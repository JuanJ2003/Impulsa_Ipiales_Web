require('dotenv').config();

const app = require('./app');
const pool = require('./database/pool');

const PORT = Number(process.env.PORT || 3001);

async function startServer() {
    // Verificamos la conexión a MySQL antes de iniciar.
    await pool.query('SELECT 1');

    app.listen(PORT, () => {
        console.log(`API disponible en el puerto ${PORT}`);
    });
}

startServer().catch((error) => {
    console.error('No se pudo iniciar la API:', error.message);
    process.exit(1);
});