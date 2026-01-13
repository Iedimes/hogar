const { Pool } = require('pg');

const pool = new Pool({
    user: 'postgres',
    host: '127.0.0.1',
    database: 'hogar',
    password: '123',
    port: 5432,
});

async function fixDatabase() {
    console.log('--- Iniciando reparación de Base de Datos ---');
    try {
        // 1. Intentar agregar la columna password por si no existe
        await pool.query('ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS password VARCHAR(255) DEFAULT \'123\'');
        console.log('✅ Columna "password" verificada/creada.');

        // 2. Asegurar que los campos técnicos existan en propiedades
        await pool.query('ALTER TABLE propiedades ADD COLUMN IF NOT EXISTS habitaciones INT DEFAULT 0');
        await pool.query('ALTER TABLE propiedades ADD COLUMN IF NOT EXISTS banos INT DEFAULT 0');
        await pool.query('ALTER TABLE propiedades ADD COLUMN IF NOT EXISTS metros_cuadrados INT DEFAULT 0');
        console.log('✅ Columnas técnicas de propiedades verificadas.');

        console.log('\n🚀 ¡Base de datos reparada con éxito! Ya puedes registrarte.');
    } catch (err) {
        console.error('❌ Error reparando la base de datos:', err.message);
    } finally {
        await pool.end();
    }
}

fixDatabase();
