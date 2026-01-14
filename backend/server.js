const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const path = require('path');

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// SERVIMOS EL FRONTEND (Solución al "Cannot GET /")
app.use(express.static(path.join(__dirname, '..')));
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'index.html'));
});

const pool = new Pool({
    user: 'postgres',
    host: '127.0.0.1',
    database: 'hogar',
    password: '123',
    port: 5432,
});

// Inicialización de Tablas de Negocio
const initBusinessDB = async () => {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS pagos (
            id SERIAL PRIMARY KEY,
            propiedad_id INTEGER REFERENCES propiedades(id),
            monto TEXT,
            plan TEXT,
            referencia TEXT,
            fecha_pago TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `);
};
initBusinessDB();

// Middleware Logging
app.use((req, res, next) => {
    console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
    next();
});

// AUTH ROUTES
app.post('/api/register', async (req, res) => {
    const { nombre, email, password, telefono } = req.body;
    try {
        const check = await pool.query('SELECT * FROM usuarios WHERE email = $1', [email]);
        if (check.rows.length > 0) {
            return res.status(400).json({ error: 'El email ya está registrado' });
        }
        const result = await pool.query(
            'INSERT INTO usuarios (nombre, email, password, telefono) VALUES ($1, $2, $3, $4) RETURNING id, nombre, email, telefono',
            [nombre, email, password, telefono]
        );
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const result = await pool.query('SELECT * FROM usuarios WHERE email = $1 AND password = $2', [email, password]);
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/reset-password', async (req, res) => {
    const { email, password } = req.body;
    try {
        const result = await pool.query('UPDATE usuarios SET password = $1 WHERE email = $2 RETURNING id', [password, email]);
        if (result.rowCount === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PROPERTY ROUTES
app.get('/api/propiedades', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT p.*, u.nombre as owner_name, u.telefono as owner_phone 
            FROM propiedades p 
            LEFT JOIN usuarios u ON p.usuario_id = u.id 
            ORDER BY p.es_premium DESC, p.fecha_creacion DESC
        `);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/propiedades/:id/boost', async (req, res) => {
    const { monto, plan, tarjeta_last4 } = req.body;
    try {
        // 1. Registramos el recibo del pago
        await pool.query(
            'INSERT INTO pagos (propiedad_id, monto, plan, referencia) VALUES ($1, $2, $3, $4)',
            [req.params.id, monto, plan, `Visa **** ${tarjeta_last4}`]
        );

        // 2. Activamos el modo Premium
        const result = await pool.query(
            'UPDATE propiedades SET es_premium = true WHERE id = $1 RETURNING *',
            [req.params.id]
        );

        console.log(`💰 PAGO RECIBIDO: Propiedad ${req.params.id} ahora es PREMIUM (${plan})`);
        res.json({ success: true, propiedad: result.rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/propiedades', async (req, res) => {
    try {
        const { usuario_id, titulo, ubicacion, precio, tipo, habitaciones, banos, metros, imagen_url, descripcion } = req.body;
        const query = `
      INSERT INTO propiedades 
      (usuario_id, titulo, ubicacion, precio, tipo, habitaciones, banos, metros_cuadrados, imagen_url, descripcion) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`;
        const values = [usuario_id, titulo, ubicacion, precio, tipo, habitaciones || 0, banos || 0, metros || 0, imagen_url, descripcion];
        const result = await pool.query(query, values);
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// LEADS ROUTES
app.post('/api/interesados', async (req, res) => {
    const { propiedad_id, nombre_interesado, telefono_interesado, mensaje } = req.body;
    try {
        const result = await pool.query(
            'INSERT INTO interesados (propiedad_id, nombre_interesado, telefono_interesado, mensaje) VALUES ($1, $2, $3, $4) RETURNING *',
            [propiedad_id, nombre_interesado, telefono_interesado, mensaje]
        );
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/owner/stats', async (req, res) => {
    const userId = req.query.id || 1;
    try {
        const stats = await pool.query(`
            SELECT 
                COUNT(*) as total_propiedades,
                COALESCE(SUM(visitas), 0) as total_visitas,
                (SELECT COUNT(*) FROM interesados i JOIN propiedades p ON i.propiedad_id = p.id WHERE p.usuario_id = $1) as total_contactos
            FROM propiedades WHERE usuario_id = $1
        `, [userId]);
        res.json(stats.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/owner/leads', async (req, res) => {
    const userId = req.query.id || 1;
    try {
        const result = await pool.query(`
            SELECT i.*, p.titulo as prop_titulo, i.mensaje as tipo_contacto
            FROM interesados i
            JOIN propiedades p ON i.propiedad_id = p.id
            WHERE p.usuario_id = $1
            ORDER BY i.fecha_contacto DESC
        `, [userId]);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/owner/propiedades', async (req, res) => {
    const userId = req.query.id || 1;
    try {
        const result = await pool.query('SELECT * FROM propiedades WHERE usuario_id = $1 ORDER BY fecha_creacion DESC', [userId]);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/propiedades/:id', async (req, res) => {
    try {
        const { titulo, ubicacion, precio, tipo, habitaciones, banos, metros, descripcion, imagen_url } = req.body;
        const result = await pool.query(
            `UPDATE propiedades SET 
            titulo=$1, ubicacion=$2, precio=$3, tipo=$4, habitaciones=$5, banos=$6, metros_cuadrados=$7, descripcion=$8, imagen_url=$9 
            WHERE id=$10 RETURNING *`,
            [titulo, ubicacion, precio, tipo, habitaciones, banos, metros, descripcion, imagen_url, req.params.id]
        );
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/propiedades/:id/visita', async (req, res) => {
    try {
        await pool.query('UPDATE propiedades SET visitas = visitas + 1 WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(port, '0.0.0.0', () => console.log(`🚀 Backend HogarYa activo y visible en la red en el puerto ${port}`));
