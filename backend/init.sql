-- Limpiar tablas
DROP TABLE IF EXISTS interesados CASCADE;
DROP TABLE IF EXISTS propiedades CASCADE;
DROP TABLE IF EXISTS usuarios CASCADE;

-- Tabla de Usuarios con Password
CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    telefono VARCHAR(50),
    es_premium BOOLEAN DEFAULT FALSE,
    rol VARCHAR(20) DEFAULT 'propietario'
);

-- Tabla de Propiedades
CREATE TABLE propiedades (
    id SERIAL PRIMARY KEY,
    usuario_id INT REFERENCES usuarios(id),
    titulo VARCHAR(255) NOT NULL,
    ubicacion VARCHAR(255) NOT NULL,
    precio VARCHAR(100) NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    habitaciones INT DEFAULT 0,
    banos INT DEFAULT 0,
    metros_cuadrados INT DEFAULT 0,
    imagen_url TEXT,
    es_premium BOOLEAN DEFAULT FALSE,
    verificado BOOLEAN DEFAULT FALSE,
    visitas INT DEFAULT 0,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de Leads
CREATE TABLE interesados (
    id SERIAL PRIMARY KEY,
    propiedad_id INT REFERENCES propiedades(id),
    nombre_interesado VARCHAR(255),
    telefono_interesado VARCHAR(50),
    mensaje TEXT,
    fecha_contacto TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Usuario de prueba (Pass: 123)
INSERT INTO usuarios (id, nombre, email, password, es_premium) 
VALUES (1, 'Juan Dueño', 'juan@ejemplo.com', '123', true)
ON CONFLICT (id) DO NOTHING;

-- Propiedades de prueba
INSERT INTO propiedades (usuario_id, titulo, ubicacion, precio, tipo, habitaciones, banos, metros_cuadrados, imagen_url, es_premium, verificado)
VALUES 
(1, 'Dpto Moderno con Vista al Parque', 'Palermo Soho, CABA', '$850.000', 'Deptos', 2, 1, 65, 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80', true, true),
(1, 'Casa Familiar con Piscina', 'Nordelta, Tigre', '$2.500.000', 'Casas', 4, 3, 210, 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80', false, true);
