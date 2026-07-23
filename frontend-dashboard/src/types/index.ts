export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: 'admin' | 'hermana' | 'mesero' | 'cocina';
  hermana_id?: string;
  activo: boolean;
}

export interface Hermana {
  id: string;
  nombre: string;
  especialidad: 'postres' | 'bebidas' | 'comida';
  email?: string;
  telefono?: string;
  activa: boolean;
}

export interface Producto {
  id: string;
  nombre: string;
  descripcion?: string;
  precio_venta: number | string;
  costo_insumos: number | string;
  tiempo_preparacion_min: number;
  imagen_url?: string;
  disponible: boolean;
  categoria_id?: string;
  hermana_id?: string;
  categoria?: {
    id: string;
    nombre: string;
    color: string;
  };
  hermana?: Hermana;
}

export interface ComandaItem {
  id?: string;
  comanda_id?: string;
  producto_id: string;
  cantidad: number;
  precio_unitario: number;
  modificaciones?: string[];
  hermana_id?: string;
  producto?: Producto;
  hermana?: Hermana;
}

export interface Comanda {
  id: string;
  mesa: number;
  mesero: string;
  estado: 'pendiente' | 'en_preparacion' | 'listo' | 'entregado' | 'cancelado';
  notas?: string;
  created_at: string;
  updated_at: string;
  items?: ComandaItem[];
}

export interface DetalleVenta {
  id?: string;
  venta_id?: string;
  producto_id: string;
  hermana_id?: string;
  cantidad: number;
  precio_unitario: number | string;
  descuento?: number | string;
  producto?: Producto;
  hermana?: Hermana;
}

export interface Venta {
  id: string;
  comanda_id?: string;
  fecha: string;
  total: number | string;
  metodo_pago: 'efectivo' | 'tarjeta' | 'transferencia';
  mesero?: string;
  notas?: string;
  detalles?: DetalleVenta[];
}

export interface LoginResponse {
  access_token: string;
  usuario: Usuario;
}
