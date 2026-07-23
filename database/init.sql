-- =============================================================================
-- 3 Tentaciones ERP — Esquema de Base de Datos
-- PostgreSQL 16
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Hermanas (socias del negocio) ─────────────────────────────────────────
CREATE TABLE hermanas (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre       VARCHAR(100) NOT NULL,
  especialidad VARCHAR(50)  NOT NULL
                 CHECK (especialidad IN ('postres', 'bebidas', 'comida')),
  email        VARCHAR(100) UNIQUE,
  telefono     VARCHAR(15),
  activa       BOOLEAN      DEFAULT TRUE,
  created_at   TIMESTAMP    DEFAULT NOW()
);

-- ── Categorías de producto ─────────────────────────────────────────────────
CREATE TABLE categorias (
  id     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre VARCHAR(50) NOT NULL UNIQUE,
  color  VARCHAR(10) NOT NULL  -- hex: #FF69B4, #8B4513, #FF6347
);

-- ── Catálogo de productos ──────────────────────────────────────────────────
CREATE TABLE productos (
  id                     UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre                 VARCHAR(200) NOT NULL,
  descripcion            TEXT,
  categoria_id           UUID         REFERENCES categorias(id),
  precio_venta           DECIMAL(10,2) NOT NULL,
  costo_insumos          DECIMAL(10,2) NOT NULL DEFAULT 0,
  tiempo_preparacion_min INT          DEFAULT 10,
  imagen_url             VARCHAR(500),
  disponible             BOOLEAN      DEFAULT TRUE,
  hermana_id             UUID         REFERENCES hermanas(id),
  created_at             TIMESTAMP    DEFAULT NOW(),
  updated_at             TIMESTAMP    DEFAULT NOW()
);

-- ── Comandas ──────────────────────────────────────────────────────────────
CREATE TABLE comandas (
  id         UUID     PRIMARY KEY DEFAULT uuid_generate_v4(),
  mesa       INT      NOT NULL,
  mesero     VARCHAR(100) NOT NULL,
  estado     VARCHAR(30)  NOT NULL DEFAULT 'pendiente'
               CHECK (estado IN ('pendiente','en_preparacion','listo','entregado','cancelado')),
  notas      TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ── Items de comanda ──────────────────────────────────────────────────────
CREATE TABLE comanda_items (
  id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  comanda_id      UUID         NOT NULL REFERENCES comandas(id) ON DELETE CASCADE,
  producto_id     UUID         NOT NULL REFERENCES productos(id),
  cantidad        INT          NOT NULL CHECK (cantidad > 0),
  precio_unitario DECIMAL(10,2) NOT NULL,
  modificaciones  TEXT[],
  hermana_id      UUID         REFERENCES hermanas(id)
);

-- ── Ventas ────────────────────────────────────────────────────────────────
CREATE TABLE ventas (
  id          UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  comanda_id  UUID         REFERENCES comandas(id),
  fecha       TIMESTAMP    DEFAULT NOW(),
  total       DECIMAL(10,2) NOT NULL,
  metodo_pago VARCHAR(30)  NOT NULL DEFAULT 'efectivo'
                CHECK (metodo_pago IN ('efectivo','tarjeta','transferencia')),
  mesero      VARCHAR(100),
  notas       TEXT
);

-- ── Detalle de venta ──────────────────────────────────────────────────────
CREATE TABLE detalle_venta (
  id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  venta_id        UUID         NOT NULL REFERENCES ventas(id) ON DELETE CASCADE,
  producto_id     UUID         NOT NULL REFERENCES productos(id),
  hermana_id      UUID         REFERENCES hermanas(id),
  cantidad        INT          NOT NULL,
  precio_unitario DECIMAL(10,2) NOT NULL,
  descuento       DECIMAL(10,2) DEFAULT 0
);

-- ── Inventario de insumos ─────────────────────────────────────────────────
CREATE TABLE inventario (
  id           UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre       VARCHAR(200) NOT NULL,
  unidad       VARCHAR(20)  NOT NULL DEFAULT 'piezas',
  stock_actual DECIMAL(10,3) DEFAULT 0,
  stock_minimo DECIMAL(10,3) DEFAULT 5,
  hermana_id   UUID         REFERENCES hermanas(id),
  updated_at   TIMESTAMP    DEFAULT NOW()
);

-- ── Compras de insumos ────────────────────────────────────────────────────
CREATE TABLE compras_insumos (
  id            UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  inventario_id UUID         REFERENCES inventario(id),
  fecha         TIMESTAMP    DEFAULT NOW(),
  cantidad      DECIMAL(10,3) NOT NULL,
  precio_compra DECIMAL(10,2) NOT NULL,
  proveedor     VARCHAR(200),
  factura_url   VARCHAR(500)
);

-- ── Notificaciones ────────────────────────────────────────────────────────
CREATE TABLE notificaciones (
  id         UUID    PRIMARY KEY DEFAULT uuid_generate_v4(),
  tipo       VARCHAR(50) NOT NULL,
  mensaje    TEXT        NOT NULL,
  hermana_id UUID        REFERENCES hermanas(id),
  leida      BOOLEAN     DEFAULT FALSE,
  created_at TIMESTAMP   DEFAULT NOW()
);

-- ── Usuarios del sistema ──────────────────────────────────────────────────
CREATE TABLE usuarios (
  id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre     VARCHAR(100) NOT NULL,
  email      VARCHAR(100) UNIQUE NOT NULL,
  password   VARCHAR(255) NOT NULL,
  rol        VARCHAR(30)  NOT NULL DEFAULT 'mesero'
               CHECK (rol IN ('admin','hermana','mesero','cocina')),
  hermana_id UUID         REFERENCES hermanas(id),
  activo     BOOLEAN      DEFAULT TRUE,
  created_at TIMESTAMP    DEFAULT NOW()
);

-- =============================================================================
-- ÍNDICES DE RENDIMIENTO
-- =============================================================================

CREATE INDEX idx_ventas_fecha          ON ventas(fecha);
CREATE INDEX idx_ventas_comanda        ON ventas(comanda_id);
CREATE INDEX idx_detalle_venta_id      ON detalle_venta(venta_id);
CREATE INDEX idx_detalle_producto      ON detalle_venta(producto_id);
CREATE INDEX idx_detalle_hermana       ON detalle_venta(hermana_id);
CREATE INDEX idx_comanda_items_cmd     ON comanda_items(comanda_id);
CREATE INDEX idx_productos_categoria   ON productos(categoria_id);
CREATE INDEX idx_productos_disponible  ON productos(disponible);
CREATE INDEX idx_comandas_estado       ON comandas(estado);
CREATE INDEX idx_comandas_mesa         ON comandas(mesa);
CREATE INDEX idx_notif_hermana_leida   ON notificaciones(hermana_id, leida);

-- =============================================================================
-- VISTAS ANALÍTICAS
-- =============================================================================

-- Ganancias por hermana (últimos 30 días)
CREATE VIEW ganancias_por_hermana AS
SELECT
  h.nombre                                                                AS hermana,
  h.especialidad,
  COUNT(DISTINCT v.id)                                                    AS total_ventas,
  SUM(dv.cantidad * dv.precio_unitario)                                   AS ingresos,
  SUM(dv.cantidad * p.costo_insumos)                                      AS costos,
  SUM(dv.cantidad * (dv.precio_unitario - p.costo_insumos))               AS ganancia_bruta,
  ROUND(
    SUM(dv.cantidad * (dv.precio_unitario - p.costo_insumos)) /
    NULLIF(SUM(dv.cantidad * dv.precio_unitario), 0) * 100, 2
  )                                                                       AS margen_pct
FROM detalle_venta dv
JOIN productos  p ON dv.producto_id = p.id
JOIN hermanas   h ON dv.hermana_id  = h.id
JOIN ventas     v ON dv.venta_id    = v.id
WHERE v.fecha >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY h.id, h.nombre, h.especialidad;

-- Top productos
CREATE VIEW top_productos AS
SELECT
  p.nombre,
  cat.nombre                          AS categoria,
  SUM(dv.cantidad)                    AS unidades_vendidas,
  SUM(dv.cantidad * dv.precio_unitario) AS ingresos_totales,
  ROUND(
    (p.precio_venta - p.costo_insumos) / NULLIF(p.precio_venta, 0) * 100, 2
  )                                   AS margen_pct
FROM detalle_venta dv
JOIN productos   p   ON dv.producto_id = p.id
JOIN categorias  cat ON p.categoria_id = cat.id
JOIN ventas      v   ON dv.venta_id    = v.id
WHERE v.fecha >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY p.id, p.nombre, cat.nombre, p.precio_venta, p.costo_insumos
ORDER BY unidades_vendidas DESC;

-- =============================================================================
-- SEEDS INICIALES
-- =============================================================================

-- Hermanas (socias del negocio: Paola, Yadira y Raquel Fernández)
INSERT INTO hermanas (nombre, especialidad, email) VALUES
  ('Paola Fernández',  'postres',  'paola@3tentaciones.com'),
  ('Yadira Fernández', 'bebidas',  'yadira@3tentaciones.com'),
  ('Raquel Fernández', 'comida',   'raquel@3tentaciones.com');

-- Categorías
INSERT INTO categorias (nombre, color) VALUES
  ('postres',  '#FF69B4'),
  ('bebidas',  '#8B4513'),
  ('comida',   '#FF6347');

-- Usuarios del sistema (password: <Nombre>1234! — cambiar en producción)
INSERT INTO usuarios (nombre, email, password, rol, hermana_id) VALUES
  ('Administrador', 'admin@3tentaciones.com', '$2b$10$dYJPM2rhaOLnvKAHsWvWduawKLkjw5OgDR26gkCgDoZ4iAVoHBA6a', 'admin', NULL),
  ('Paola Fernández', 'paola@3tentaciones.com', '$2b$10$F/lgbLXZ7Cufsh2MEZeaO./BwDrOgammFmOAcUZRGpbO32oKRuv5S', 'hermana', (SELECT id FROM hermanas WHERE especialidad = 'postres')),
  ('Yadira Fernández', 'yadira@3tentaciones.com', '$2b$10$vBjhyzLdE.QuuoMUdeRzX.G4m3c.ONbC46W5s5uprtcrO8U5WEQ0.', 'hermana', (SELECT id FROM hermanas WHERE especialidad = 'bebidas')),
  ('Raquel Fernández', 'raquel@3tentaciones.com', '$2b$10$v9d/yZFftAKgOi3XqrwjVOxPIsfdBCaFZsyOT4RlmNQqGzULOAR1q', 'hermana', (SELECT id FROM hermanas WHERE especialidad = 'comida')),
  ('Claudia (Suegra)', 'claudia@3tentaciones.com', '$2b$10$.IpTPkgoeGfGWml3NehZoOR5Q5A91kl7pdeTp1sIvjAsuVRhFRCyS', 'mesero', NULL),
  ('Sergio', 'sergio@3tentaciones.com', '$2b$10$ZwBZahjP95XxbzTTjpIgIeaulNZhOGZ606xCQLe11vry9y/1vpXVK', 'admin', NULL);

-- Productos de ejemplo
INSERT INTO productos (nombre, descripcion, categoria_id, precio_venta, costo_insumos, tiempo_preparacion_min, disponible, hermana_id)
SELECT
  p.nombre, p.descripcion, cat.id, p.precio_venta, p.costo_insumos, p.tiempo_prep, true, h.id
FROM (VALUES
  ('Churros con Chocolate', 'Churros crujientes con salsa de chocolate artesanal', 'postres', 45.00, 12.00, 8,  'Paola Fernández'),
  ('Pastel de Tres Leches',  'Esponjoso pastel bañado en tres tipos de leche',        'postres', 65.00, 18.00, 5,  'Paola Fernández'),
  ('Brownie con Helado',     'Brownie de chocolate tibio con helado de vainilla',     'postres', 55.00, 14.00, 5,  'Paola Fernández'),
  ('Frappé de Oreo',         'Bebida fría de leche con galletas Oreo trituradas',     'bebidas', 55.00, 15.00, 7,  'Yadira Fernández'),
  ('Café Americano',         'Café negro filtrado, taza grande',                      'bebidas', 35.00,  6.00, 4,  'Yadira Fernández'),
  ('Agua de Jamaica',        'Agua fresca de flor de Jamaica, 1L',                   'bebidas', 30.00,  5.00, 3,  'Yadira Fernández'),
  ('Tacos Dorados',          '3 tacos dorados de papa con crema y salsa',             'comida',  50.00, 14.00, 12, 'Raquel Fernández'),
  ('Quesadillas',            'Quesadillas de queso Oaxaca con guacamole',             'comida',  60.00, 16.00, 10, 'Raquel Fernández'),
  ('Sincronizadas',          'Sincronizadas de jamón y queso, 2 piezas',             'comida',  45.00, 12.00, 8,  'Raquel Fernández')
) AS p(nombre, descripcion, categoria, precio_venta, costo_insumos, tiempo_prep, hermana_nombre)
JOIN categorias cat ON cat.nombre = p.categoria
JOIN hermanas   h   ON h.nombre   = p.hermana_nombre;
