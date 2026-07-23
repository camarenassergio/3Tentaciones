import axios from 'axios';
import { LoginResponse, Producto, Comanda, Hermana, Venta, Usuario } from '../types';

// Detectar la URL base según el puerto desde el cual el usuario navega
const getBaseUrl = () => {
  if (typeof window !== 'undefined') {
    const { port, hostname } = window.location;
    // Si el usuario ingresa por http://localhost:3001 (dev server de Vite)
    if (port === '3001') {
      return `http://${hostname}:3002/api`;
    }
    // Si el usuario ingresa por http://localhost (Nginx puerto 80) o dominio final
    return '/api';
  }
  return import.meta.env.VITE_API_URL || '/api';
};

export const api = axios.create({
  baseURL: getBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

// Inyectar Token JWT en cada petición si existe
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Manejo centralizado de respuestas de error
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
    }
    return Promise.reject(error);
  }
);

// --- Servicios de API ---

// 1. Auth
export const authService = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const res = await api.post<LoginResponse>('/auth/login', { email, password });
    return res.data;
  },
  getMe: async (): Promise<Usuario> => {
    const res = await api.get<Usuario>('/auth/me');
    return res.data;
  },
};

// 2. Productos
export const productosService = {
  getAll: async (): Promise<Producto[]> => {
    const res = await api.get<Producto[]>('/productos');
    return res.data;
  },
  getDisponibles: async (): Promise<Producto[]> => {
    const res = await api.get<Producto[]>('/productos/disponibles');
    return res.data;
  },
  create: async (data: Partial<Producto>): Promise<Producto> => {
    const res = await api.post<Producto>('/productos', data);
    return res.data;
  },
  update: async (id: string, data: Partial<Producto>): Promise<Producto> => {
    const res = await api.patch<Producto>(`/productos/${id}`, data);
    return res.data;
  },
  delete: async (id: string): Promise<{ success: boolean }> => {
    const res = await api.delete<{ success: boolean }>(`/productos/${id}`);
    return res.data;
  },
  toggleDisponible: async (id: string): Promise<Producto> => {
    const res = await api.patch<Producto>(`/productos/${id}/toggle`);
    return res.data;
  },
};

// 3. Comandas
export const comandasService = {
  getAll: async (): Promise<Comanda[]> => {
    const res = await api.get<Comanda[]>('/comandas');
    return res.data;
  },
  getActivas: async (): Promise<Comanda[]> => {
    const res = await api.get<Comanda[]>('/comandas/activas');
    return res.data;
  },
  create: async (data: { mesa: number; mesero: string; items: { producto_id: string; cantidad: number; precio_unitario: number; hermana_id?: string }[]; notas?: string }): Promise<Comanda> => {
    const res = await api.post<Comanda>('/comandas', data);
    return res.data;
  },
  updateEstado: async (id: string, estado: Comanda['estado']): Promise<Comanda> => {
    const res = await api.patch<Comanda>(`/comandas/${id}/estado`, { estado });
    return res.data;
  },
};

// 4. Hermanas / Socias
export const hermanasService = {
  getAll: async (): Promise<Hermana[]> => {
    const res = await api.get<Hermana[]>('/hermanas');
    return res.data;
  },
};

// 5. Ventas
export const ventasService = {
  getAll: async (): Promise<Venta[]> => {
    const res = await api.get<Venta[]>('/ventas');
    return res.data;
  },
  create: async (data: Partial<Venta>): Promise<Venta> => {
    const res = await api.post<Venta>('/ventas', data);
    return res.data;
  },
};
