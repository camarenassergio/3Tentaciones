# 🍫 3 Tentaciones — ERP / POS System
## Plan de Desarrollo con Roles Diferenciados

---

## 👥 Roles del Equipo

| Rol | Responsable | Tecnologías |
|-----|-------------|------------|
| **Backend Senior** | Antigravity (yo) | NestJS · PostgreSQL · Redis · Docker · Nginx · Cloudflare Tunnel |
| **Frontend Full Stack** | StitchMCP | React Native + Expo (móvil) · React.js + Tailwind CSS (dashboard web) |

---

## 🏗️ Arquitectura del Sistema

```yaml
Frontend (StitchMCP):
  Mobile (Comandas):
    - React Native + Expo (tablets de meseros)
    - React Navigation (bottom tabs)
    - Socket.io-client (actualizaciones en tiempo real)

  Dashboard Web (Admin):
    - React.js + Tailwind CSS
    - Recharts (gráficas)
    - Axios + React Query

Backend (Antigravity):
  - NestJS (framework principal — módulos, guards, pipes, decorators)
  - PostgreSQL 16 (base de datos relacional principal)
  - TypeORM (ORM y migraciones)
  - Redis 7 (caché de sesiones + pub/sub para WebSockets)
  - Socket.io (eventos en tiempo real: comandas, cocina)
  - Passport.js + JWT (autenticación)
  - class-validator + class-transformer (DTOs validados)

Infraestructura:
  - Docker + Docker Compose (todos los servicios)
  - Nginx (proxy inverso, SSL termination local)
  - Cloudflare Tunnel (exposición segura a internet sin abrir puertos)
  - Proxmox CT 204 — Debian 12 (servidor casero)
  - Cron + pg_dump (backups automáticos diarios)
```

---

## 📁 Estructura del Monorepo

```text
3-tentaciones-erp/
├── docker-compose.yml          # Dev
├── docker-compose.prod.yml     # Producción
├── .env.example
├── .gitignore
│
├── backend/                    ← 🔵 Antigravity (Backend Senior)
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── main.ts
│       ├── app.module.ts
│       ├── auth/               # JWT, guards, estrategias
│       ├── comandas/           # Módulo de comandas + WebSocket gateway
│       ├── productos/          # CRUD productos, categorías
│       ├── ventas/             # Registro de ventas, detalles
│       ├── inventario/         # Stock, alertas, proveedores
│       ├── hermanas/           # Perfiles de las socias
│       ├── reportes/           # Ganancias, márgenes, predicciones
│       ├── notificaciones/     # Alertas de margen bajo, stock crítico
│       └── database/
│           ├── migrations/
│           └── seeds/
│
├── frontend-mobile/            ← 🟢 StitchMCP (Frontend)
│   ├── app.json
│   ├── package.json
│   └── src/
│       ├── screens/
│       │   ├── ComandaScreen.tsx
│       │   ├── CocinaScreen.tsx
│       │   └── HistorialScreen.tsx
│       ├── components/
│       │   ├── ProductCard.tsx
│       │   ├── CategoryTabs.tsx
│       │   └── FloatingCart.tsx
│       └── config/
│           └── api.ts
│
├── frontend-dashboard/         ← 🟢 StitchMCP (Frontend)
│   ├── package.json
│   └── src/
│       ├── pages/
│       │   ├── Dashboard.tsx
│       │   ├── Inventario.tsx
│       │   ├── Reportes.tsx
│       │   └── Configuracion.tsx
│       └── components/
│
├── database/
│   └── init.sql                ← 🔵 Antigravity
│
└── nginx/
    └── nginx.conf              ← 🔵 Antigravity
```

---

## 🔵 BACKEND — Responsabilidades de Antigravity

### API REST — Módulos NestJS

```typescript
// app.module.ts
@Module({
  imports: [
    DatabaseModule,      // TypeORM + PostgreSQL
    RedisModule,         // Cache y pub/sub
    AuthModule,          // JWT + Passport
    HermanasModule,      // CRUD socias
    ProductosModule,     // Catálogo y disponibilidad
    ComandasModule,      // Pedidos + WebSocket Gateway
    VentasModule,        // Registro de ventas
    InventarioModule,    // Stock + alertas
    ReportesModule,      // Analytics y ganancias
    NotificacionesModule // Alertas automáticas
  ]
})
export class AppModule {}
```

### Contratos de API — DTOs Validados

```typescript
// POST /api/comandas
export class CreateComandaDto {
  @IsString() @IsNotEmpty()
  mesero: string;

  @IsInt() @Min(1)
  mesa: number;

  @IsArray() @ValidateNested({ each: true })
  items: ComandaItemDto[];
}

export class ComandaItemDto {
  @IsUUID()
  producto_id: string;

  @IsInt() @Min(1)
  cantidad: number;

  @IsOptional() @IsArray()
  modificaciones?: string[];
}
```

### WebSocket Gateway — Tiempo Real (Cocina)

```typescript
@WebSocketGateway({ cors: true, namespace: '/comandas' })
export class ComandasGateway {
  @WebSocketServer() server: Server;

  // Emite a cocina cuando llega nueva comanda
  async notificarNuevaComanda(comanda: Comanda) {
    this.server.to('cocina').emit('nueva_comanda', comanda);
  }

  // Actualiza estado al mesero
  async actualizarEstado(comandaId: string, estado: EstadoComanda) {
    this.server.to(`comanda_${comandaId}`).emit('estado_actualizado', { estado });
  }
}
```

### Servicio de Reportes

```typescript
@Injectable()
export class ReportesService {
  async gananciasporHermana(desde: Date, hasta: Date) {
    return this.dataSource.query(`
      SELECT
        h.nombre                                                              AS hermana,
        h.especialidad,
        SUM(dv.cantidad * dv.precio_unitario)                                 AS ingresos,
        SUM(dv.cantidad * p.costo_insumos)                                    AS costos,
        SUM(dv.cantidad * (dv.precio_unitario - p.costo_insumos))             AS ganancia_bruta,
        ROUND(
          SUM(dv.cantidad * (dv.precio_unitario - p.costo_insumos)) /
          NULLIF(SUM(dv.cantidad * dv.precio_unitario), 0) * 100, 2
        )                                                                     AS margen_pct
      FROM detalle_venta dv
      JOIN productos p ON dv.producto_id = p.id
      JOIN hermanas  h ON dv.hermana_id  = h.id
      JOIN ventas    v ON dv.venta_id    = v.id
      WHERE v.fecha BETWEEN $1 AND $2
      GROUP BY h.id, h.nombre, h.especialidad
      ORDER BY ganancia_bruta DESC
    `, [desde, hasta]);
  }
}
```

### Alertas Automáticas — Márgenes y Stock

```typescript
@Injectable()
export class NotificacionesService {
  @Cron('0 */6 * * *') // Cada 6 horas
  async verificarMargenes() {
    const productos = await this.productosRepo.find();
    for (const p of productos) {
      const margen = ((p.precio_venta - p.costo_insumos) / p.precio_venta) * 100;
      if (margen < 30) {
        await this.crearAlerta({
          tipo: 'margen_bajo',
          mensaje: `⚠️ ${p.nombre} tiene margen de ${margen.toFixed(1)}%`,
          hermana_id: p.hermana_id,
        });
      }
    }
  }

  @Cron('0 8 * * *') // Diario a las 8 AM
  async verificarStock() {
    const criticos = await this.inventarioRepo.findBy({ stock_actual: LessThan(5) });
    for (const item of criticos) {
      await this.crearAlerta({
        tipo: 'stock_critico',
        mensaje: `🔴 ${item.nombre}: quedan ${item.stock_actual} ${item.unidad}`,
        hermana_id: item.hermana_id,
      });
    }
  }
}
```

---

## 🗄️ Base de Datos — PostgreSQL (Antigravity)

```sql
-- ============================================================
-- ESQUEMA PRINCIPAL — 3 Tentaciones ERP
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE hermanas (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre        VARCHAR(100) NOT NULL,
  especialidad  VARCHAR(50)  NOT NULL CHECK (especialidad IN ('postres','bebidas','comida')),
  email         VARCHAR(100) UNIQUE,
  telefono      VARCHAR(15),
  created_at    TIMESTAMP DEFAULT NOW()
);

CREATE TABLE categorias (
  id     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre VARCHAR(50) NOT NULL UNIQUE,
  color  VARCHAR(10)
);

CREATE TABLE productos (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre                 VARCHAR(200) NOT NULL,
  descripcion            TEXT,
  categoria_id           UUID REFERENCES categorias(id),
  precio_venta           DECIMAL(10,2) NOT NULL,
  costo_insumos          DECIMAL(10,2) NOT NULL,
  tiempo_preparacion_min INT,
  imagen_url             VARCHAR(500),
  disponible             BOOLEAN DEFAULT TRUE,
  hermana_id             UUID REFERENCES hermanas(id),
  created_at             TIMESTAMP DEFAULT NOW(),
  updated_at             TIMESTAMP DEFAULT NOW()
);

CREATE TABLE comandas (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mesa       INT NOT NULL,
  mesero     VARCHAR(100) NOT NULL,
  estado     VARCHAR(30) DEFAULT 'pendiente'
               CHECK (estado IN ('pendiente','en_preparacion','listo','entregado','cancelado')),
  notas      TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE comanda_items (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  comanda_id       UUID REFERENCES comandas(id) ON DELETE CASCADE,
  producto_id      UUID REFERENCES productos(id),
  cantidad         INT NOT NULL,
  precio_unitario  DECIMAL(10,2) NOT NULL,
  modificaciones   TEXT[],
  hermana_id       UUID REFERENCES hermanas(id)
);

CREATE TABLE ventas (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  comanda_id  UUID REFERENCES comandas(id),
  fecha       TIMESTAMP DEFAULT NOW(),
  total       DECIMAL(10,2) NOT NULL,
  metodo_pago VARCHAR(30) CHECK (metodo_pago IN ('efectivo','tarjeta','transferencia')),
  mesero      VARCHAR(100)
);

CREATE TABLE detalle_venta (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  venta_id        UUID REFERENCES ventas(id) ON DELETE CASCADE,
  producto_id     UUID REFERENCES productos(id),
  hermana_id      UUID REFERENCES hermanas(id),
  cantidad        INT NOT NULL,
  precio_unitario DECIMAL(10,2) NOT NULL,
  descuento       DECIMAL(10,2) DEFAULT 0
);

CREATE TABLE inventario (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre       VARCHAR(200) NOT NULL,
  unidad       VARCHAR(20),
  stock_actual DECIMAL(10,3) DEFAULT 0,
  stock_minimo DECIMAL(10,3) DEFAULT 5,
  hermana_id   UUID REFERENCES hermanas(id),
  updated_at   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE compras_insumos (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  inventario_id UUID REFERENCES inventario(id),
  fecha         TIMESTAMP DEFAULT NOW(),
  cantidad      DECIMAL(10,3) NOT NULL,
  precio_compra DECIMAL(10,2) NOT NULL,
  proveedor     VARCHAR(200),
  factura_url   VARCHAR(500)
);

CREATE TABLE notificaciones (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tipo       VARCHAR(50),
  mensaje    TEXT,
  hermana_id UUID REFERENCES hermanas(id),
  leida      BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- VISTAS DE ANÁLISIS
CREATE VIEW ganancias_por_hermana AS
SELECT
  h.nombre                                                              AS hermana,
  h.especialidad,
  SUM(dv.cantidad * dv.precio_unitario)                                 AS ingresos,
  SUM(dv.cantidad * p.costo_insumos)                                    AS costos,
  SUM(dv.cantidad * (dv.precio_unitario - p.costo_insumos))             AS ganancia_bruta,
  ROUND(
    SUM(dv.cantidad * (dv.precio_unitario - p.costo_insumos)) /
    NULLIF(SUM(dv.cantidad * dv.precio_unitario), 0) * 100, 2
  )                                                                     AS margen_pct
FROM detalle_venta dv
JOIN productos p ON dv.producto_id = p.id
JOIN hermanas  h ON dv.hermana_id  = h.id
JOIN ventas    v ON dv.venta_id    = v.id
WHERE v.fecha >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY h.id, h.nombre, h.especialidad;

-- Índices de rendimiento
CREATE INDEX idx_ventas_fecha        ON ventas(fecha);
CREATE INDEX idx_detalle_venta_id    ON detalle_venta(venta_id);
CREATE INDEX idx_comanda_items_cmd   ON comanda_items(comanda_id);
CREATE INDEX idx_productos_categoria ON productos(categoria_id);
CREATE INDEX idx_notif_hermana_leida ON notificaciones(hermana_id, leida);
```

---

## 🟢 FRONTEND — Responsabilidades de StitchMCP

### App Móvil — Pantalla de Comandas

```tsx
// src/screens/ComandaScreen.tsx
const ComandaScreen = () => {
  return (
    <View style={styles.container}>
      <CategoryTabs>
        <Tab icon="cake"   label="Postres" color="#FF69B4" />
        <Tab icon="coffee" label="Bebidas" color="#8B4513" />
        <Tab icon="taco"   label="Comida"  color="#FF6347" />
      </CategoryTabs>

      <ProductGrid productos={productos} onAdd={addToComanda} />

      <FloatingCart
        items_count={comanda.items.length}
        total={comanda.total}
        onPress={showComanda}
      />
    </View>
  );
};
```

### Dashboard Web — Panel Administrativo

```tsx
// src/pages/Dashboard.tsx
const AdminDashboard = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-6">
      <MetricCard title="Ventas Hoy"      value="$2,450" trend="+12.5%" color="green" />
      <MetricCard title="Comandas Activas" value="8"     trend="+3"     color="blue"  />
      <MetricCard title="Stock Crítico"    value="2"     trend=""       color="red"   />

      <PieChartComponent
        data={[
          { name: 'Postres', value: 850,  color: '#FF69B4' },
          { name: 'Bebidas', value: 1200, color: '#8B4513' },
          { name: 'Comida',  value: 400,  color: '#FF6347' },
        ]}
        title="Ventas por Categoría"
      />

      <TopProducts />
      <InventoryAlerts />
    </div>
  );
};
```

### Conexión con la API Backend

```typescript
// src/config/api.ts
const getApiUrl = () => {
  if (__DEV__) return 'http://localhost:3000/api';
  return 'https://api.3tentaciones.masterdeltalab.online/api';  // Cloudflare Tunnel
};

export const API_URL = getApiUrl();
export const WS_URL  = API_URL.replace('/api', '');
```

---

## 🐳 Infraestructura Docker (Antigravity)

```yaml
# docker-compose.yml — Desarrollo
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: 3tentaciones-db
    environment:
      POSTGRES_DB:       tentaciones_db
      POSTGRES_USER:     admin
      POSTGRES_PASSWORD: ${DB_PASSWORD:-dev_pass_123}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./database/init.sql:/docker-entrypoint-initdb.d/init.sql
    ports: ["5432:5432"]
    networks: [app-network]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U admin"]
      interval: 10s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: 3tentaciones-redis
    command: redis-server --requirepass ${REDIS_PASSWORD:-redis_dev}
    ports: ["6379:6379"]
    networks: [app-network]

  backend:
    build: ./backend
    container_name: 3tentaciones-api
    environment:
      NODE_ENV:     development
      DATABASE_URL: postgresql://admin:${DB_PASSWORD:-dev_pass_123}@postgres:5432/tentaciones_db
      REDIS_URL:    redis://:${REDIS_PASSWORD:-redis_dev}@redis:6379
      JWT_SECRET:   ${JWT_SECRET:-dev_secret_key}
      PORT:         3000
    volumes:
      - ./backend:/app
      - /app/node_modules
    ports: ["3000:3000"]
    depends_on:
      postgres: { condition: service_healthy }
      redis:    { condition: service_started }
    networks: [app-network]
    command: npm run start:dev

  dashboard:
    build: ./frontend-dashboard
    container_name: 3tentaciones-dashboard
    environment:
      VITE_API_URL: http://localhost:3000/api
    volumes:
      - ./frontend-dashboard:/app
      - /app/node_modules
    ports: ["3001:5173"]
    networks: [app-network]

  nginx:
    image: nginx:alpine
    container_name: 3tentaciones-nginx
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
    ports: ["80:80"]
    depends_on: [backend, dashboard]
    networks: [app-network]

volumes:
  postgres_data:

networks:
  app-network:
    driver: bridge
```

---

## ☁️ Despliegue — Proxmox CT 204 + Cloudflare Tunnel

### Preparación del CT 204 (Debian 12)

```bash
# En Proxmox host
pct create 204 local:vztmpl/debian-12-standard_12.0-1_amd64.tar.zst \
  --hostname 3tentaciones \
  --storage local-lvm \
  --cores 4 \
  --memory 4096 \
  --swap 2048 \
  --rootfs local-lvm:50 \
  --net0 name=eth0,bridge=vmbr0,ip=dhcp \
  --features nesting=1 \
  --unprivileged 1

pct start 204
pct enter 204

apt update && apt upgrade -y
apt install -y curl wget git vim htop ufw ca-certificates gnupg lsb-release

curl -fsSL https://get.docker.com | sh
usermod -aG docker developer
```

### Cloudflare Tunnel — Producción

```bash
# Instalar cloudflared en CT 204
curl -L https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb \
  -o cloudflared.deb && dpkg -i cloudflared.deb

cloudflared tunnel login
cloudflared tunnel create 3tentaciones-prod

# /etc/cloudflared/config.yml
cat > /etc/cloudflared/config.yml << EOF
tunnel: 3tentaciones-prod
credentials-file: /etc/cloudflared/credentials.json

ingress:
  - hostname: 3tentaciones.masterdeltalab.online
    service: http://localhost:80
  - hostname: api.3tentaciones.masterdeltalab.online
    service: http://localhost:3000
  - service: http_status:404
EOF

cloudflared service install
systemctl enable --now cloudflared
```

### Backup Automático de PostgreSQL

```bash
cat > /home/developer/backup.sh << 'EOF'
#!/bin/bash
DIR="/home/developer/backups"
mkdir -p $DIR
docker exec 3tentaciones-db \
  pg_dump -U admin tentaciones_db > $DIR/backup_$(date +%Y%m%d_%H%M%S).sql
find $DIR -name "*.sql" -mtime +7 -delete
EOF

chmod +x /home/developer/backup.sh
echo "0 3 * * * /home/developer/backup.sh" | crontab -
```

---

## 📱 Plan de Fases

| Fase | Período | Backend (Antigravity) | Frontend (StitchMCP) |
|------|---------|----------------------|---------------------|
| **MVP** | Semanas 1-2 | Auth JWT · CRUD Productos · API Comandas · WebSocket cocina · DB init | App móvil comandas · Pantalla categorías/productos · Carrito flotante |
| **Fase 2** | Semanas 3-4 | Control inventario · Alertas automáticas · Reportes por hermana · API compras | Dashboard web admin · Gráficas ventas · Panel inventario · Notificaciones |
| **Fase 3** | Semanas 5-6 | Predicción demanda · Integración pagos · API pedidos online | App cliente · Programa lealtad · Historial pedidos · PWA |

---

## 🚀 Comandos de Inicio Rápido

```bash
# Backend — NestJS
npx -y @nestjs/cli new backend --package-manager npm --skip-git
cd backend
npm install @nestjs/typeorm typeorm pg \
            @nestjs/jwt passport-jwt \
            @nestjs/websockets socket.io \
            @nestjs/schedule \
            ioredis class-validator class-transformer
cd ..

# Frontend Dashboard — Vite + React + Tailwind
npm create vite@latest frontend-dashboard -- --template react-ts
cd frontend-dashboard
npm install axios react-query recharts socket.io-client
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
cd ..

# Frontend Móvil — Expo
npx create-expo-app frontend-mobile --template blank-typescript
cd frontend-mobile
npm install @react-navigation/native @react-navigation/bottom-tabs \
            react-native-paper axios socket.io-client
```

---

## ✅ Checklist de Verificación

```bash
# Servicios Docker activos
docker-compose ps

# Health check API
curl http://localhost:3000/api/health

# Tunnel Cloudflare activo
cloudflared tunnel list
cloudflared tunnel info 3tentaciones-prod

# Logs en tiempo real
docker-compose logs -f backend
journalctl -u cloudflared -f

# Backup funcional
/home/developer/backup.sh && ls -la /home/developer/backups/
```
