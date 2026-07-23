import React, { useEffect, useState } from 'react';
import { Venta } from '../types';
import { ventasService } from '../services/api';
import { DollarSign, Calendar, CreditCard, Wallet, TrendingUp, Receipt, X, RefreshCw } from 'lucide-react';

export const VentasPage: React.FC = () => {
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Default a 'todos' para mostrar el 100% de las ventas cobradas inmediatamente
  const [dateFilter, setDateFilter] = useState<'todos' | 'hoy' | '7dias' | 'mes'>('todos');

  // Ticket Preview Modal
  const [selectedVenta, setSelectedVenta] = useState<Venta | null>(null);

  const fetchVentas = async () => {
    try {
      setLoading(true);
      const data = await ventasService.getAll();
      setVentas(data);
    } catch (err) {
      console.error('Error cargando ventas:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVentas();
  }, []);

  // 🔍 Helper para comparar fecha local o UTC sin desfase de zona horaria
  const isSameDayLocal = (vFechaStr: string) => {
    const vDate = new Date(vFechaStr);
    const now = new Date();

    return (
      (vDate.getFullYear() === now.getFullYear() &&
       vDate.getMonth() === now.getMonth() &&
       vDate.getDate() === now.getDate()) ||
      vDate.toISOString().slice(0, 10) === now.toISOString().slice(0, 10)
    );
  };

  // 🔍 Contadores para cada pestaña de fecha
  const countHoy = ventas.filter((v) => isSameDayLocal(v.fecha)).length;
  const count7Dias = ventas.filter((v) => {
    const diffMs = new Date().getTime() - new Date(v.fecha).getTime();
    return diffMs <= 7 * 24 * 60 * 60 * 1000;
  }).length;
  const countMes = ventas.filter((v) => {
    const d = new Date(v.fecha);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  // 🔍 Lista de ventas filtradas según la pestaña activa
  const filteredVentas = ventas.filter((v) => {
    if (dateFilter === 'todos') return true;
    if (dateFilter === 'hoy') return isSameDayLocal(v.fecha);
    if (dateFilter === '7dias') {
      const diffMs = new Date().getTime() - new Date(v.fecha).getTime();
      return diffMs <= 7 * 24 * 60 * 60 * 1000;
    }
    if (dateFilter === 'mes') {
      const d = new Date(v.fecha);
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }
    return true;
  });

  // 💵 Totales Financieros Generales
  const totalVentas = filteredVentas.reduce((sum, v) => sum + (parseFloat(String(v.total)) || 0), 0);
  const ticketPromedio = filteredVentas.length > 0 ? totalVentas / filteredVentas.length : 0;

  // Desglose por Método de Pago
  const totalEfectivo = filteredVentas
    .filter((v) => String(v.metodo_pago).toLowerCase().includes('efectivo'))
    .reduce((sum, v) => sum + (parseFloat(String(v.total)) || 0), 0);

  const totalTarjeta = filteredVentas
    .filter((v) => String(v.metodo_pago).toLowerCase().includes('tarjeta'))
    .reduce((sum, v) => sum + (parseFloat(String(v.total)) || 0), 0);

  const totalTransferencia = filteredVentas
    .filter((v) => String(v.metodo_pago).toLowerCase().includes('transfer'))
    .reduce((sum, v) => sum + (parseFloat(String(v.total)) || 0), 0);

  // 👩‍🍳 Desglose de Ingresos por Hermana / Estación
  const gananciasHermanas = filteredVentas.reduce(
    (acc, v) => {
      v.detalles?.forEach((d) => {
        const subtotal = (parseFloat(String(d.precio_unitario)) || 0) * (d.cantidad || 1);
        const hId = String(d.hermana_id || d.producto?.hermana_id || '');
        const hNombre = String(d.hermana?.nombre || d.producto?.hermana?.nombre || '').toLowerCase();
        const catNombre = String(d.producto?.categoria?.nombre || '').toLowerCase();

        // 🟠 Raquel Fernández (Comida)
        if (hId === 'c7138b31-25fb-4427-8b67-c2012d98b9df' || hNombre.includes('raquel') || catNombre.includes('comida')) {
          acc.raquel += subtotal;
        }
        // 🌸 Paola Fernández (Postres)
        else if (hId === '1edbcc51-bce9-4529-b9e9-deb79dc794a7' || hNombre.includes('paola') || catNombre.includes('postre')) {
          acc.paola += subtotal;
        }
        // 🩵 Yadira Fernández (Bebidas)
        else if (hId === '414a4114-374b-4008-90bf-0523eeae5188' || hNombre.includes('yadira') || catNombre.includes('bebida')) {
          acc.yadira += subtotal;
        } else {
          acc.otros += subtotal;
        }
      });
      return acc;
    },
    { raquel: 0, paola: 0, yadira: 0, otros: 0 }
  );

  const getMetodoBadge = (metodo: string) => {
    const m = String(metodo).toLowerCase();
    if (m.includes('tarjeta')) {
      return (
        <span className="badge" style={{ background: '#E0F2FE', color: '#0369A1', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
          <CreditCard size={12} /> TARJETA
        </span>
      );
    }
    if (m.includes('transfer')) {
      return (
        <span className="badge" style={{ background: '#F0FDF4', color: '#15803D', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
          <TrendingUp size={12} /> TRANSFER
        </span>
      );
    }
    return (
      <span className="badge" style={{ background: '#FEF3C7', color: '#92400E', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
        <Wallet size={12} /> EFECTIVO
      </span>
    );
  };

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem' }}>Registro de Ventas & Arqueo de Caja</h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>
            Historial de cobros procesados, desglose por método de pago e ingresos por hermana.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button className="btn btn-outline btn-sm" onClick={fetchVentas}>
            <RefreshCw size={14} /> Refrescar Ventas
          </button>
        </div>
      </div>

      {/* Selector de Período de Tiempo con Conteo Real */}
      <div className="scrollable-tabs" style={{ marginBottom: '1.25rem' }}>
        <button
          onClick={() => setDateFilter('todos')}
          className={`btn btn-sm ${dateFilter === 'todos' ? 'btn-primary' : 'btn-outline'}`}
        >
          🌐 Todo el Histórico ({ventas.length})
        </button>

        <button
          onClick={() => setDateFilter('hoy')}
          className={`btn btn-sm ${dateFilter === 'hoy' ? 'btn-primary' : 'btn-outline'}`}
        >
          📅 Ventas de Hoy ({countHoy})
        </button>

        <button
          onClick={() => setDateFilter('7dias')}
          className={`btn btn-sm ${dateFilter === '7dias' ? 'btn-primary' : 'btn-outline'}`}
        >
          🗓️ Últimos 7 Días ({count7Dias})
        </button>

        <button
          onClick={() => setDateFilter('mes')}
          className={`btn btn-sm ${dateFilter === 'mes' ? 'btn-primary' : 'btn-outline'}`}
        >
          📆 Este Mes ({countMes})
        </button>
      </div>

      {/* KPI Cards Principal */}
      <div className="grid-3" style={{ marginBottom: '1.5rem' }}>
        <div className="card" style={{ background: 'linear-gradient(135deg, #FFFDF7 0%, var(--brand-crema) 100%)', border: '1.5px solid var(--brand-chocolate)' }}>
          <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Total Ingresos Cobrados</div>
          <div style={{ fontSize: '2.25rem', fontWeight: 'bold', color: 'var(--brand-chocolate)', fontFamily: 'var(--font-heading)' }}>
            ${totalVentas.toFixed(2)}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#059669', marginTop: '0.25rem', fontWeight: 'bold' }}>
            📈 {filteredVentas.length} ventas cobradas ({dateFilter.toUpperCase()})
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Ticket Promedio</div>
          <div style={{ fontSize: '2.25rem', fontWeight: 'bold', color: 'var(--brand-rosa)', fontFamily: 'var(--font-heading)' }}>
            ${ticketPromedio.toFixed(2)}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
            Promedio por transacción cobrada
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Desglose por Método de Pago</div>
          <div style={{ fontSize: '0.85rem', marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>💵 Efectivo:</span>
              <strong style={{ color: 'var(--brand-chocolate)' }}>${totalEfectivo.toFixed(2)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>💳 Tarjeta:</span>
              <strong style={{ color: '#0369A1' }}>${totalTarjeta.toFixed(2)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>📱 Transferencia:</span>
              <strong style={{ color: '#15803D' }}>${totalTransferencia.toFixed(2)}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Desglose por Hermana / Estación */}
      <div className="card" style={{ marginBottom: '1.5rem', background: '#FFFDF7', border: '1.5px solid var(--color-border)' }}>
        <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--brand-chocolate)' }}>
          👩‍🍳 Distribución de Ventas por Hermana / Estación ({dateFilter.toUpperCase()})
        </h3>
        <div className="grid-3">
          <div style={{ padding: '0.85rem', borderRadius: '10px', background: 'var(--brand-naranja-light)', border: '1.5px solid var(--brand-naranja)' }}>
            <div style={{ fontSize: '0.8rem', color: '#C2410C', fontWeight: 'bold' }}>🟠 Raquel Fernández (Comida)</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 'bold', color: 'var(--brand-chocolate)', marginTop: '0.2rem' }}>
              ${gananciasHermanas.raquel.toFixed(2)}
            </div>
          </div>

          <div style={{ padding: '0.85rem', borderRadius: '10px', background: 'var(--brand-rosa-light)', border: '1.5px solid var(--brand-rosa)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--brand-rosa)', fontWeight: 'bold' }}>🌸 Paola Fernández (Postres)</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 'bold', color: 'var(--brand-chocolate)', marginTop: '0.2rem' }}>
              ${gananciasHermanas.paola.toFixed(2)}
            </div>
          </div>

          <div style={{ padding: '0.85rem', borderRadius: '10px', background: 'var(--brand-turquesa-light)', border: '1.5px solid var(--brand-turquesa)' }}>
            <div style={{ fontSize: '0.8rem', color: '#007A7A', fontWeight: 'bold' }}>🩵 Yadira Fernández (Bebidas)</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 'bold', color: 'var(--brand-chocolate)', marginTop: '0.2rem' }}>
              ${gananciasHermanas.yadira.toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      {/* Tabla Histórica de Ventas */}
      <div className="table-container animate-fade-in">
        <table className="table">
          <thead>
            <tr>
              <th>Fecha / Hora</th>
              <th>Cliente / Comanda</th>
              <th>Mesero</th>
              <th>Método Pago</th>
              <th style={{ textAlign: 'right' }}>Total Cobrado</th>
              <th style={{ textAlign: 'center' }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '2rem' }}>Cargando registro de ventas...</td>
              </tr>
            ) : filteredVentas.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
                  No se encontraron ventas para este período ({dateFilter.toUpperCase()}). Cierra un pedido en Comandas para generar cobranza.
                </td>
              </tr>
            ) : (
              filteredVentas.map((v) => (
                <tr key={v.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}>
                      <Calendar size={14} color="var(--brand-chocolate)" />
                      {new Date(v.fecha).toLocaleString('es-MX')}
                    </div>
                  </td>
                  <td>
                    <strong>{v.notas?.split('|')[0] || `Venta #${v.id.substring(0, 6)}`}</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--brand-rosa)', fontWeight: 'bold' }}>
                      {v.notas?.split('|')[1] || ''}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontSize: '0.85rem' }}>{v.mesero || 'Caja Central'}</div>
                  </td>
                  <td>{getMetodoBadge(v.metodo_pago)}</td>
                  <td style={{ textAlign: 'right', fontWeight: 'bold', fontSize: '1.05rem', color: 'var(--brand-chocolate)' }}>
                    ${(parseFloat(String(v.total)) || 0).toFixed(2)}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button className="btn btn-sm btn-outline" onClick={() => setSelectedVenta(v)} style={{ fontSize: '0.75rem' }}>
                      <Receipt size={14} /> Ver Ticket
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal de Ticket / Recibo de Venta */}
      {selectedVenta && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setSelectedVenta(null); }}>
          <div className="modal-content animate-fade-in" style={{ maxWidth: '440px', height: 'auto', maxHeight: '90vh' }}>
            <div className="modal-header">
              <h2>🧾 Ticket de Venta</h2>
              <button className="btn btn-icon btn-outline" onClick={() => setSelectedVenta(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-body" style={{ background: '#FFFDF7', fontFamily: 'monospace' }}>
              <div style={{ textAlign: 'center', marginBottom: '1rem', borderBottom: '1px dashed #6B3A1F', paddingBottom: '0.75rem' }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 'bold', color: 'var(--brand-chocolate)', fontFamily: 'var(--font-heading)' }}>
                  3 TENTACIONES
                </div>
                <div style={{ fontSize: '0.75rem' }}>Antojitos · Postres · Bebidas</div>
                <div style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>
                  {new Date(selectedVenta.fecha).toLocaleString('es-MX')}
                </div>
              </div>

              <div style={{ fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                <div><strong>Cliente:</strong> {selectedVenta.notas?.split('|')[0] || 'Cliente General'}</div>
                <div><strong>Atendió:</strong> {selectedVenta.mesero}</div>
                <div><strong>Método Pago:</strong> {selectedVenta.metodo_pago?.toUpperCase()}</div>
              </div>

              <div style={{ borderTop: '1px dashed #6B3A1F', borderBottom: '1px dashed #6B3A1F', padding: '0.5rem 0', marginBottom: '0.75rem' }}>
                {selectedVenta.detalles?.map((d, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', padding: '0.2rem 0' }}>
                    <span>{d.cantidad}x {d.producto?.nombre || 'Producto'}</span>
                    <span>${((parseFloat(String(d.precio_unitario)) || 0) * d.cantidad).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--brand-chocolate)' }}>
                <span>TOTAL COBRADO:</span>
                <span>${(parseFloat(String(selectedVenta.total)) || 0).toFixed(2)}</span>
              </div>

              <div style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                ¡Gracias por su preferencia en 3 Tentaciones! ❤️
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-primary" onClick={() => window.print()} style={{ width: '100%' }}>
                🖨️ Imprimir Ticket
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
