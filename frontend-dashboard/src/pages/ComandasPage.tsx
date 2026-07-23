import React, { useEffect, useState, useRef } from 'react';
import { Comanda, Producto } from '../types';
import { comandasService, productosService, ventasService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Plus, RefreshCw, X, Clock, ChefHat, Sparkles, Coffee, Utensils, ShoppingBag, Armchair, UserCheck, Bell, DollarSign, Wallet, CreditCard, ArrowRight, CheckCircle2 } from 'lucide-react';
import { io, Socket } from 'socket.io-client';

interface CartItem {
  producto: Producto;
  cantidad: number;
  notaItem: string;
}

export const ComandasPage: React.FC = () => {
  const { usuario } = useAuth();
  const [comandas, setComandas] = useState<Comanda[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Tab de Estación activa en pantalla KDS: 'general' | 'comida' | 'postres' | 'bebidas'
  const [activeStation, setActiveStation] = useState<'general' | 'comida' | 'postres' | 'bebidas'>('general');
  const [showModal, setShowModal] = useState<boolean>(false);

  // Modal de Cobro y Caja
  const [payComanda, setPayComanda] = useState<Comanda | null>(null);
  const [metodoPago, setMetodoPago] = useState<'efectivo' | 'tarjeta' | 'transferencia'>('efectivo');
  const [montoEntregado, setMontoEntregado] = useState<number | string>('');
  const [submittingPay, setSubmittingPay] = useState<boolean>(false);

  // Alerta de Notificación en Tiempo Real
  const [notification, setNotification] = useState<string | null>(null);

  // Categoría seleccionada dentro del selector POS (Comida / Postres / Bebidas)
  const [posCatFilter, setPosCatFilter] = useState<'todas' | 'comida' | 'postres' | 'bebidas'>('todas');

  // Form de Toma de Pedido
  const [quienTomaOrden, setQuienTomaOrden] = useState<string>(usuario?.nombre || 'Sergio');
  const [clienteNombre, setClienteNombre] = useState<string>('');
  const [tipoEntrega, setTipoEntrega] = useState<'llevar' | 'banquito'>('llevar');
  const [numeroBanquito, setNumeroBanquito] = useState<number>(1);
  const [notasGenerales, setNotasGenerales] = useState<string>('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (usuario?.nombre) {
      setQuienTomaOrden(usuario.nombre);
    }
  }, [usuario]);

  const fetchComandas = async () => {
    try {
      const data = await comandasService.getAll();
      const sorted = [...data].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      setComandas(sorted);
    } catch (err) {
      console.error('Error cargando comandas:', err);
    }
  };

  const fetchProductos = async () => {
    try {
      const data = await productosService.getDisponibles();
      setProductos(data);
    } catch (err) {
      console.error('Error cargando productos:', err);
    }
  };

  // Conexión a WebSocket para Notificaciones en Tiempo Real por Estación
  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      await Promise.all([fetchComandas(), fetchProductos()]);
      setLoading(false);
    };
    loadAll();

    const socket = io('/comandas', { path: '/socket.io' });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join', 'cocina');
      socket.emit('join', 'dashboard');
    });

    socket.on('nueva_comanda', (nuevaCmd: Comanda) => {
      fetchComandas();
      playChime();
      setNotification(`🔔 ¡NUEVO PEDIDO RECIBIDO! ${nuevaCmd.notas?.split('|')[0] || ''}`);
      setTimeout(() => setNotification(null), 6000);
    });

    socket.on('estado_actualizado', () => {
      fetchComandas();
    });

    const interval = setInterval(fetchComandas, 4000);
    return () => {
      socket.disconnect();
      clearInterval(interval);
    };
  }, []);

  const playChime = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch (e) {
      // Ignorar si el navegador bloquea audio
    }
  };

  const handleUpdateEstado = async (id: string, nuevoEstado: Comanda['estado']) => {
    try {
      await comandasService.updateEstado(id, nuevoEstado);
      fetchComandas();
    } catch (err) {
      alert('Error al actualizar el estado del pedido');
    }
  };

  // Abrir Modal de Cobro al Entregar
  const handleOpenCobroModal = (cmd: Comanda) => {
    setPayComanda(cmd);
    setMetodoPago('efectivo');
    const totalCmd = cmd.items?.reduce((s, i) => s + (Number(i.precio_unitario) * i.cantidad), 0) || 0;
    setMontoEntregado(totalCmd);
  };

  // Confirmar Cobro de Venta y Marcar como Entregado
  const handleConfirmarCobro = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payComanda) return;

    setSubmittingPay(true);
    try {
      const totalCalculado = payComanda.items?.reduce((s, i) => s + (Number(i.precio_unitario) * i.cantidad), 0) || 0;

      // 1. Registrar Venta en BD
      await ventasService.create({
        comanda_id: payComanda.id,
        total: totalCalculado,
        metodo_pago: metodoPago,
        mesero: payComanda.mesero,
        notas: payComanda.notas,
        detalles: payComanda.items?.map((item) => ({
          producto_id: item.producto_id,
          hermana_id: item.hermana_id || item.producto?.hermana_id,
          cantidad: item.cantidad,
          precio_unitario: Number(item.precio_unitario),
          descuento: 0,
        })) || [],
      });

      // 2. Marcar comanda como entregada
      await comandasService.updateEstado(payComanda.id, 'entregado');

      const cambioVal = Number(montoEntregado) - totalCalculado;
      alert(`🎉 ¡Cobro Exitoso!\nTotal: $${totalCalculado.toFixed(2)}\nMétodo: ${metodoPago.toUpperCase()}\n${metodoPago === 'efectivo' && cambioVal > 0 ? `Cambio a entregar: $${cambioVal.toFixed(2)}` : 'Venta registrada en sistema.'}`);

      setPayComanda(null);
      fetchComandas();
    } catch (err) {
      console.error('Error al registrar cobro:', err);
      alert('Error al registrar la venta en caja. Inténtalo de nuevo.');
    } finally {
      setSubmittingPay(false);
    }
  };

  const addToCart = (producto: Producto) => {
    setCart((prev) => {
      const existingIndex = prev.findIndex((item) => item.producto.id === producto.id);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex].cantidad += 1;
        return updated;
      }
      return [...prev, { producto, cantidad: 1, notaItem: '' }];
    });
  };

  const updateCartQty = (productoId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((item) => item.producto.id !== productoId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.producto.id === productoId ? { ...item, cantidad: qty } : item
      )
    );
  };

  const updateCartNota = (productoId: string, nota: string) => {
    setCart((prev) =>
      prev.map((item) =>
        item.producto.id === productoId ? { ...item, notaItem: nota } : item
      )
    );
  };

  const handleCreateComanda = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      alert('Debes agregar al menos un producto al pedido');
      return;
    }
    setSubmitting(true);
    try {
      const etiquetaEntrega = tipoEntrega === 'llevar'
        ? `🛍️ Para Llevar`
        : `🪑 Banquito #${numeroBanquito}`;

      const etiquetaCliente = clienteNombre ? `Cliente: ${clienteNombre}` : 'Cliente General';
      const identificadorCompleto = `${etiquetaEntrega} | ${etiquetaCliente}`;
      const mesaNum = tipoEntrega === 'banquito' ? numeroBanquito : 99;
      const notasFinales = `${identificadorCompleto}${notasGenerales ? ` | ${notasGenerales}` : ''}`;

      await comandasService.create({
        mesa: mesaNum,
        mesero: quienTomaOrden || usuario?.nombre || 'Sergio',
        notas: notasFinales,
        items: cart.map((i) => ({
          producto_id: i.producto.id,
          cantidad: i.cantidad,
          precio_unitario: Number(i.producto.precio_venta),
          modificaciones: i.notaItem ? [i.notaItem] : [],
          hermana_id: i.producto.hermana_id,
        })),
      });

      setShowModal(false);
      setCart([]);
      setNotasGenerales('');
      setClienteNombre('');
      fetchComandas();
    } catch (err: any) {
      console.error('Error al guardar comanda:', err);
      alert('Error al guardar la comanda. Verifica que los campos sean correctos.');
    } finally {
      setSubmitting(false);
    }
  };

  const getItemStation = (item: any): 'comida' | 'postres' | 'bebidas' | 'general' => {
    const cat = item.producto?.categoria?.nombre?.toLowerCase() || '';
    const hermana = item.producto?.hermana?.nombre?.toLowerCase() || '';

    if (cat.includes('comida') || hermana.includes('raquel')) return 'comida';
    if (cat.includes('postre') || hermana.includes('paola')) return 'postres';
    if (cat.includes('bebida') || hermana.includes('yadira')) return 'bebidas';

    return 'general';
  };

  const filterComandasByStation = (station: string) => {
    return comandas.filter((cmd) => {
      if (cmd.estado === 'entregado' || cmd.estado === 'cancelado') return false;
      if (station === 'general') return true;

      return cmd.items?.some((item) => getItemStation(item) === station);
    });
  };

  const activeComandas = filterComandasByStation(activeStation);

  const calcularTiempoEstimadoCola = (station: string) => {
    let minTotales = 0;
    comandas.forEach((cmd) => {
      if (cmd.estado === 'pendiente' || cmd.estado === 'en_preparacion') {
        cmd.items?.forEach((item) => {
          const itemSt = getItemStation(item);
          if (station === 'general' || itemSt === station) {
            minTotales += (item.producto?.tiempo_preparacion_min || 8) * item.cantidad;
          }
        });
      }
    });
    return Math.max(minTotales, 5);
  };

  const tiempoEsperaEstacion = calcularTiempoEstimadoCola(activeStation);

  const getTiempoTranscurrido = (createdAt: string) => {
    const min = Math.floor((new Date().getTime() - new Date(createdAt).getTime()) / 60000);
    if (min < 1) return '¡Recién ingresado!';
    return `Hace ${min} min`;
  };

  const filteredPosProductos = productos.filter((p) => {
    if (posCatFilter === 'todas') return true;
    const cat = p.categoria?.nombre?.toLowerCase() || '';
    return cat.includes(posCatFilter);
  });

  const totalCart = cart.reduce(
    (sum, i) => sum + Number(i.producto.precio_venta) * i.cantidad,
    0
  );

  const totalPayComanda = payComanda?.items?.reduce(
    (sum, i) => sum + Number(i.precio_unitario) * i.cantidad,
    0
  ) || 0;

  const cambioCalculado = Math.max(Number(montoEntregado) - totalPayComanda, 0);

  return (
    <div className="animate-fade-in">
      {/* Toast Banner de Notificación en Tiempo Real */}
      {notification && (
        <div className="animate-fade-in" style={{
          background: 'linear-gradient(135deg, var(--brand-naranja) 0%, var(--brand-rosa) 100%)',
          color: '#FFFFFF',
          padding: '0.85rem 1.25rem',
          borderRadius: '12px',
          marginBottom: '1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 8px 20px rgba(245, 124, 32, 0.35)',
          fontWeight: 'bold',
          fontSize: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Bell size={22} className="animate-bounce" />
            <span>{notification}</span>
          </div>
          <button style={{ background: 'transparent', border: 'none', color: '#FFF', cursor: 'pointer' }} onClick={() => setNotification(null)}>
            <X size={18} />
          </button>
        </div>
      )}

      {/* Banner Principal KDS */}
      <div className="banner-retro" style={{ marginBottom: '1.5rem' }}>
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ color: 'var(--brand-crema)', fontSize: '1.75rem', marginBottom: '0.25rem' }}>
              Control de Pedidos KDS Por Estaciones
            </h2>
            <p style={{ opacity: 0.9, fontSize: '0.95rem' }}>
              Cola FIFO atendida por Raquel (Comida), Paola (Postres) y Yadira (Bebidas).
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ background: 'rgba(255,255,255,0.15)', padding: '0.5rem 1rem', borderRadius: '20px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--brand-crema)' }}>
              <Clock size={16} color="var(--brand-amarillo)" />
              <span>Tiempo de espera: <strong>~{tiempoEsperaEstacion} min</strong></span>
            </div>
            <button className="btn btn-secondary" onClick={() => setShowModal(true)}>
              <Plus size={18} /> Tomar Nuevo Pedido (POS)
            </button>
          </div>
        </div>
      </div>

      {/* Selector de Estaciones KDS (Scrollable en móviles) */}
      <div className="scrollable-tabs" style={{ marginBottom: '1.25rem' }}>
        <button
          onClick={() => setActiveStation('general')}
          className={`btn ${activeStation === 'general' ? 'btn-primary' : 'btn-outline'}`}
        >
          📋 Todas las Estaciones ({filterComandasByStation('general').length})
        </button>

        <button
          onClick={() => setActiveStation('comida')}
          className={`btn ${activeStation === 'comida' ? 'btn-secondary' : 'btn-outline'}`}
          style={{ background: activeStation === 'comida' ? 'var(--brand-naranja)' : 'transparent', color: activeStation === 'comida' ? '#FFF' : 'var(--brand-chocolate)' }}
        >
          <Utensils size={16} /> 🟠 Raquel — Comida ({filterComandasByStation('comida').length})
        </button>

        <button
          onClick={() => setActiveStation('postres')}
          className={`btn ${activeStation === 'postres' ? 'btn-secondary' : 'btn-outline'}`}
          style={{ background: activeStation === 'postres' ? 'var(--brand-rosa)' : 'transparent', color: activeStation === 'postres' ? '#FFF' : 'var(--brand-chocolate)' }}
        >
          <Sparkles size={16} /> 🌸 Paola — Postres ({filterComandasByStation('postres').length})
        </button>

        <button
          onClick={() => setActiveStation('bebidas')}
          className={`btn ${activeStation === 'bebidas' ? 'btn-secondary' : 'btn-outline'}`}
          style={{ background: activeStation === 'bebidas' ? 'var(--brand-turquesa)' : 'transparent', color: activeStation === 'bebidas' ? '#FFF' : 'var(--brand-chocolate)' }}
        >
          <Coffee size={16} /> 🩵 Yadira — Bebidas ({filterComandasByStation('bebidas').length})
        </button>

        <button className="btn btn-outline btn-sm" onClick={fetchComandas}>
          <RefreshCw size={14} /> Refrescar
        </button>
      </div>

      {/* Título de la Cola FIFO Activa */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', padding: '0.6rem 1rem', background: 'var(--brand-crema)', borderRadius: '8px', border: '1px solid var(--color-border)', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ fontWeight: 'bold', color: 'var(--brand-chocolate)', fontSize: '0.95rem' }}>
          📍 Estación Actual: <span style={{ textTransform: 'uppercase', color: 'var(--brand-rosa)' }}>{activeStation === 'general' ? 'Todas las Estaciones' : activeStation === 'comida' ? '🟠 Raquel (Comida)' : activeStation === 'postres' ? '🌸 Paola (Postres)' : '🩵 Yadira (Bebidas)'}</span>
        </div>
        <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
          {activeComandas.length} pedido(s) activo(s)
        </div>
      </div>

      {/* Grid FIFO de Comandas */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
          Cargando cola FIFO por estaciones...
        </div>
      ) : activeComandas.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
          <ChefHat size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
          <h3>¡Estación libre! No hay productos pendientes en esta estación.</h3>
          <p style={{ marginTop: '0.5rem' }}>Los nuevos pedidos con productos correspondientes a esta hermana aparecerán aquí automáticamente.</p>
        </div>
      ) : (
        <div className="grid-3">
          {activeComandas.map((cmd, index) => {
            const itemsEstacion = cmd.items?.filter((i) => {
              if (activeStation === 'general') return true;
              return getItemStation(i) === activeStation;
            }) || [];

            const totalCmd = cmd.items?.reduce((s, i) => s + (Number(i.precio_unitario) * i.cantidad), 0) || 0;

            return (
              <div
                key={cmd.id}
                className="card animate-fade-in"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  border: index === 0 ? '2.5px solid var(--brand-naranja)' : '1px solid var(--color-border)',
                  boxShadow: index === 0 ? '0 6px 20px rgba(245, 124, 32, 0.2)' : 'none'
                }}
              >
                <div>
                  {/* Encabezado FIFO Badge */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
                    <span style={{ background: index === 0 ? 'var(--brand-naranja)' : 'var(--brand-chocolate)', color: '#FFF', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 'bold' }}>
                      FIFO #{index + 1} {index === 0 ? '🔥 ¡Siguiente!' : ''}
                    </span>

                    <span className={`badge badge-${cmd.estado}`}>
                      {cmd.estado.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Detalle del Pedido */}
                  <div style={{ marginBottom: '0.75rem' }}>
                    <h3 style={{ fontSize: '1.2rem', color: 'var(--brand-chocolate)' }}>
                      {cmd.notas?.split('|')[0] || `Pedido #${cmd.id.substring(0, 6)}`}
                    </h3>
                    <div style={{ fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--brand-rosa)', marginTop: '0.25rem' }}>
                      {cmd.notas?.split('|')[1] || ''}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.35rem' }}>
                      <span>Toma orden: <strong>{cmd.mesero}</strong></span>
                      <span style={{ fontWeight: 'bold', color: 'var(--brand-naranja)' }}>
                        <Clock size={12} style={{ display: 'inline', marginRight: '3px' }} />
                        {getTiempoTranscurrido(cmd.created_at)}
                      </span>
                    </div>
                  </div>

                  {/* Lista de Ítems de la Estación con sus Especificaciones */}
                  <div style={{ background: '#FFFDF7', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                        Ítems de esta estación ({itemsEstacion.length}):
                      </span>
                      <span style={{ fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--brand-chocolate)' }}>
                        ${totalCmd.toFixed(2)}
                      </span>
                    </div>

                    {itemsEstacion.map((item, idx) => (
                      <div key={idx} style={{ padding: '0.4rem 0', borderBottom: idx < itemsEstacion.length - 1 ? '1px dashed #EAD8C3' : 'none' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                          <span>
                            <strong style={{ fontSize: '1rem', color: 'var(--brand-chocolate)' }}>{item.cantidad}x</strong> {item.producto?.nombre || 'Producto'}
                          </span>
                          <span style={{ fontSize: '0.8rem', opacity: 0.8 }}>
                            ${(Number(item.precio_unitario) * item.cantidad).toFixed(2)}
                          </span>
                        </div>
                        {item.modificaciones && item.modificaciones.length > 0 && item.modificaciones[0] && (
                          <div style={{ fontSize: '0.8rem', color: 'var(--brand-rosa)', fontWeight: '600', marginLeft: '1.25rem', marginTop: '2px' }}>
                            ✨ Nota: {item.modificaciones.join(', ')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Acciones para las Hermanas & Cobro */}
                <div style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--color-border)', display: 'flex', gap: '0.5rem', flexDirection: 'column' }}>
                  {cmd.estado === 'pendiente' && (
                    <button className="btn btn-sm btn-primary" style={{ width: '100%' }} onClick={() => handleUpdateEstado(cmd.id, 'en_preparacion')}>
                      ▶️ Empezar a Preparar
                    </button>
                  )}

                  {cmd.estado === 'en_preparacion' && (
                    <button className="btn btn-sm btn-secondary" style={{ width: '100%', background: '#059669' }} onClick={() => handleUpdateEstado(cmd.id, 'listo')}>
                      ✅ Marcar Listo para Entregar
                    </button>
                  )}

                  {(cmd.estado === 'listo' || cmd.estado === 'en_preparacion' || cmd.estado === 'pendiente') && (
                    <button
                      className="btn btn-sm"
                      style={{ width: '100%', background: 'linear-gradient(135deg, var(--brand-chocolate) 0%, var(--brand-chocolate-dark) 100%)', color: '#FFF', padding: '0.65rem' }}
                      onClick={() => handleOpenCobroModal(cmd)}
                    >
                      💵 Cobrar (${totalCmd.toFixed(2)}) y Entregar
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal POS OXXO: Toma de Pedidos */}
      {showModal && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}>
          <div className="modal-content animate-fade-in">
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ background: 'var(--brand-chocolate)', color: 'var(--brand-crema)', padding: '0.4rem 0.8rem', borderRadius: '8px', fontWeight: 'bold' }}>
                  POS 3T
                </div>
                <h2 style={{ fontSize: '1.35rem', margin: 0 }}>Toma de Pedido Estilo OXXO</h2>
              </div>
              <button className="btn btn-icon btn-outline" onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateComanda} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <label className="label">
                      <UserCheck size={14} style={{ display: 'inline', marginRight: '4px' }} />
                      Quien Toma la Orden
                    </label>
                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                      {['Sergio', 'Claudia (Suegra)', 'Raquel Fernández', 'Paola Fernández', 'Yadira Fernández'].map((usr) => (
                        <button
                          key={usr}
                          type="button"
                          onClick={() => setQuienTomaOrden(usr)}
                          className={`btn btn-sm ${quienTomaOrden === usr ? 'btn-primary' : 'btn-outline'}`}
                          style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem' }}
                        >
                          {usr.split(' ')[0]}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      className="input"
                      value={quienTomaOrden}
                      onChange={(e) => setQuienTomaOrden(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label className="label">Modalidad de Entrega</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => setTipoEntrega('llevar')}
                        style={{
                          padding: '0.65rem',
                          borderRadius: '8px',
                          border: tipoEntrega === 'llevar' ? '2px solid var(--brand-rosa)' : '1px solid var(--color-border)',
                          background: tipoEntrega === 'llevar' ? 'var(--brand-rosa-light)' : 'var(--color-surface)',
                          color: tipoEntrega === 'llevar' ? 'var(--brand-rosa)' : 'var(--color-text-main)',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                          fontSize: '0.85rem'
                        }}
                      >
                        🛍️ Para Llevar
                      </button>

                      <button
                        type="button"
                        onClick={() => setTipoEntrega('banquito')}
                        style={{
                          padding: '0.65rem',
                          borderRadius: '8px',
                          border: tipoEntrega === 'banquito' ? '2px solid var(--brand-naranja)' : '1px solid var(--color-border)',
                          background: tipoEntrega === 'banquito' ? 'var(--brand-naranja-light)' : 'var(--color-surface)',
                          color: tipoEntrega === 'banquito' ? 'var(--brand-naranja)' : 'var(--color-text-main)',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                          fontSize: '0.85rem'
                        }}
                      >
                        🪑 Banquitos
                      </button>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: tipoEntrega === 'banquito' ? '2fr 1fr' : '1fr', gap: '1rem', marginBottom: '1.25rem' }}>
                  <div>
                    <label className="label">Nombre del Cliente *</label>
                    <input
                      type="text"
                      className="input"
                      placeholder="Ej: Don Pedro, Sofía, Juan"
                      value={clienteNombre}
                      onChange={(e) => setClienteNombre(e.target.value)}
                      required
                    />
                  </div>

                  {tipoEntrega === 'banquito' && (
                    <div>
                      <label className="label">Banquito #</label>
                      <input
                        type="number"
                        min="1"
                        className="input"
                        value={numeroBanquito}
                        onChange={(e) => setNumeroBanquito(Number(e.target.value))}
                        required
                      />
                    </div>
                  )}
                </div>

                <div style={{ marginBottom: '1.25rem' }}>
                  <label className="label">Seleccionar Productos (Categorías Rápidas)</label>
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                    <button type="button" onClick={() => setPosCatFilter('todas')} className={`btn btn-sm ${posCatFilter === 'todas' ? 'btn-primary' : 'btn-outline'}`}>
                      Todos
                    </button>
                    <button type="button" onClick={() => setPosCatFilter('comida')} className={`btn btn-sm ${posCatFilter === 'comida' ? 'btn-secondary' : 'btn-outline'}`} style={{ background: posCatFilter === 'comida' ? 'var(--brand-naranja)' : 'transparent', color: posCatFilter === 'comida' ? '#FFF' : 'var(--brand-chocolate)' }}>
                      🟠 Comida (Raquel)
                    </button>
                    <button type="button" onClick={() => setPosCatFilter('postres')} className={`btn btn-sm ${posCatFilter === 'postres' ? 'btn-secondary' : 'btn-outline'}`} style={{ background: posCatFilter === 'postres' ? 'var(--brand-rosa)' : 'transparent', color: posCatFilter === 'postres' ? '#FFF' : 'var(--brand-chocolate)' }}>
                      🌸 Postres (Paola)
                    </button>
                    <button type="button" onClick={() => setPosCatFilter('bebidas')} className={`btn btn-sm ${posCatFilter === 'bebidas' ? 'btn-secondary' : 'btn-outline'}`} style={{ background: posCatFilter === 'bebidas' ? 'var(--brand-turquesa)' : 'transparent', color: posCatFilter === 'bebidas' ? '#FFF' : 'var(--brand-chocolate)' }}>
                      🩵 Bebidas (Yadira)
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.6rem', maxHeight: '200px', overflowY: 'auto', border: '1.5px solid var(--color-border)', padding: '0.75rem', borderRadius: '10px', background: '#FAF6EF' }}>
                    {filteredPosProductos.map((prod) => (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => addToCart(prod)}
                        style={{
                          padding: '0.75rem',
                          borderRadius: '8px',
                          border: '1.5px solid var(--brand-chocolate)',
                          background: '#FFFFFF',
                          textAlign: 'left',
                          cursor: 'pointer',
                          boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                        }}
                      >
                        <div style={{ fontWeight: 'bold', color: 'var(--brand-chocolate)', fontSize: '0.9rem' }}>{prod.nombre}</div>
                        <div style={{ color: 'var(--brand-rosa)', fontWeight: 'bold', fontSize: '0.85rem', marginTop: '4px' }}>
                          ${Number(prod.precio_venta).toFixed(2)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <label className="label" style={{ margin: 0 }}>
                      🛒 Detalle del Pedido ({cart.length} productos seleccionados)
                    </label>
                    {cart.length > 0 && (
                      <button type="button" onClick={() => setCart([])} style={{ background: 'none', border: 'none', color: 'var(--brand-rojo)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold' }}>
                        Limpiar todo
                      </button>
                    )}
                  </div>

                  {cart.length === 0 ? (
                    <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', fontStyle: 'italic', padding: '1rem', background: '#FFFDF7', border: '1px dashed var(--color-border)', borderRadius: '8px', textAlign: 'center' }}>
                      Haz clic en los botones de productos arriba para sumarlos a este pedido.
                    </div>
                  ) : (
                    <div style={{ background: '#FFFFFF', border: '1.5px solid var(--brand-chocolate)', borderRadius: '10px', padding: '0.75rem' }}>
                      {cart.map((item, idx) => (
                        <div key={item.producto.id} style={{ padding: '0.6rem 0', borderBottom: idx < cart.length - 1 ? '1px solid #EAD8C3' : 'none' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                            <span style={{ fontWeight: 'bold', fontSize: '0.95rem', color: 'var(--brand-chocolate)' }}>
                              {item.producto.nombre}
                            </span>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <button type="button" className="btn btn-sm btn-outline" style={{ padding: '0.2rem 0.5rem', minHeight: '32px' }} onClick={() => updateCartQty(item.producto.id, item.cantidad - 1)}>-</button>
                              <span style={{ fontWeight: 'bold', minWidth: '24px', textAlign: 'center' }}>{item.cantidad}</span>
                              <button type="button" className="btn btn-sm btn-outline" style={{ padding: '0.2rem 0.5rem', minHeight: '32px' }} onClick={() => updateCartQty(item.producto.id, item.cantidad + 1)}>+</button>
                              <span style={{ minWidth: '70px', textAlign: 'right', fontWeight: 'bold', color: 'var(--brand-chocolate)' }}>
                                ${(Number(item.producto.precio_venta) * item.cantidad).toFixed(2)}
                              </span>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.25rem' }}>
                            <span style={{ fontSize: '0.8rem', color: 'var(--brand-rosa)' }}>✨</span>
                            <input
                              type="text"
                              className="input"
                              style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', background: '#FFFDF7' }}
                              placeholder={`Especificación ej: ${item.producto.categoria?.nombre?.toLowerCase() === 'comida' ? 'Sin picante' : item.producto.categoria?.nombre?.toLowerCase() === 'postres' ? 'Con lechera y nuez' : 'Sin azúcar'}`}
                              value={item.notaItem}
                              onChange={(e) => updateCartNota(item.producto.id, e.target.value)}
                            />
                          </div>
                        </div>
                      ))}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '2px solid var(--brand-chocolate)', fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--brand-chocolate)' }}>
                        <span>Total del Pedido:</span>
                        <span style={{ fontSize: '1.3rem', color: 'var(--brand-rosa)' }}>${totalCart.toFixed(2)}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={submitting || cart.length === 0} style={{ padding: '0.75rem 1.5rem', fontSize: '1rem' }}>
                  {submitting ? 'Enviando a Cocina...' : `🔥 Guardar Pedido ($${totalCart.toFixed(2)})`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Cobro en Caja y Registro de Venta */}
      {payComanda && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setPayComanda(null); }}>
          <div className="modal-content animate-fade-in" style={{ maxWidth: '560px', height: 'auto', maxHeight: '90vh' }}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <DollarSign size={22} color="var(--brand-naranja)" />
                <h2 style={{ fontSize: '1.3rem', margin: 0 }}>Cobrar Pedido y Entregar</h2>
              </div>
              <button className="btn btn-icon btn-outline" onClick={() => setPayComanda(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleConfirmarCobro} style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <div className="modal-body">
                {/* Resumen del Cliente */}
                <div style={{ background: '#FFFDF7', border: '1.5px solid var(--color-border)', borderRadius: '10px', padding: '1rem', marginBottom: '1.25rem' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '1.1rem', color: 'var(--brand-chocolate)' }}>
                    {payComanda.notas?.split('|')[0] || `Pedido #${payComanda.id.substring(0, 6)}`}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--brand-rosa)', fontWeight: 'bold', marginTop: '0.2rem' }}>
                    {payComanda.notas?.split('|')[1] || ''}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.35rem' }}>
                    Atendido por: <strong>{payComanda.mesero}</strong>
                  </div>
                </div>

                {/* Desglose de Productos */}
                <div style={{ marginBottom: '1.25rem' }}>
                  <label className="label">Productos a Cobrar</label>
                  <div style={{ border: '1px solid var(--color-border)', borderRadius: '8px', padding: '0.6rem 0.8rem', background: '#FFFFFF' }}>
                    {payComanda.items?.map((item, idx) => (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', padding: '0.3rem 0', borderBottom: idx < (payComanda.items?.length || 0) - 1 ? '1px dashed #EAD8C3' : 'none' }}>
                        <span>
                          <strong>{item.cantidad}x</strong> {item.producto?.nombre || 'Producto'}
                        </span>
                        <span style={{ fontWeight: 'bold', color: 'var(--brand-chocolate)' }}>
                          ${(Number(item.precio_unitario) * item.cantidad).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Total a Cobrar */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem 1rem', background: 'var(--brand-crema)', borderRadius: '10px', border: '1.5px solid var(--brand-chocolate)', marginBottom: '1.25rem' }}>
                  <span style={{ fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--brand-chocolate)' }}>TOTAL A COBRAR:</span>
                  <span style={{ fontSize: '1.6rem', fontWeight: 'bold', color: 'var(--brand-rosa)', fontFamily: 'var(--font-heading)' }}>
                    ${totalPayComanda.toFixed(2)}
                  </span>
                </div>

                {/* Seleccionar Método de Pago */}
                <div style={{ marginBottom: '1.25rem' }}>
                  <label className="label">Método de Pago</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => setMetodoPago('efectivo')}
                      className={`btn btn-sm ${metodoPago === 'efectivo' ? 'btn-primary' : 'btn-outline'}`}
                      style={{ fontSize: '0.8rem', padding: '0.6rem 0.4rem' }}
                    >
                      💵 Efectivo
                    </button>
                    <button
                      type="button"
                      onClick={() => setMetodoPago('tarjeta')}
                      className={`btn btn-sm ${metodoPago === 'tarjeta' ? 'btn-primary' : 'btn-outline'}`}
                      style={{ fontSize: '0.8rem', padding: '0.6rem 0.4rem' }}
                    >
                      💳 Tarjeta
                    </button>
                    <button
                      type="button"
                      onClick={() => setMetodoPago('transferencia')}
                      className={`btn btn-sm ${metodoPago === 'transferencia' ? 'btn-primary' : 'btn-outline'}`}
                      style={{ fontSize: '0.8rem', padding: '0.6rem 0.4rem' }}
                    >
                      📱 Transfer
                    </button>
                  </div>
                </div>

                {/* Cálculo de Cambio si es Efectivo */}
                {metodoPago === 'efectivo' && (
                  <div style={{ background: '#FAF6EF', padding: '0.85rem', borderRadius: '10px', border: '1px solid var(--color-border)', marginBottom: '1rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <label className="label">Monto Entregado ($)</label>
                        <input
                          type="number"
                          step="1"
                          min={totalPayComanda}
                          className="input"
                          value={montoEntregado}
                          onChange={(e) => setMontoEntregado(e.target.value)}
                          required
                        />
                      </div>

                      <div>
                        <label className="label">Cambio a Entregar</label>
                        <div style={{ fontSize: '1.4rem', fontWeight: 'bold', color: cambioCalculado > 0 ? '#059669' : 'var(--brand-chocolate)', paddingTop: '0.3rem' }}>
                          ${cambioCalculado.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setPayComanda(null)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={submittingPay} style={{ background: '#059669', padding: '0.75rem 1.5rem' }}>
                  {submittingPay ? 'Procesando Venta...' : `✅ Confirmar Cobro ($${totalPayComanda.toFixed(2)})`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
