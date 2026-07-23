import React, { useEffect, useState } from 'react';
import { Producto, Hermana } from '../types';
import { productosService, hermanasService } from '../services/api';
import { Search, CheckCircle, XCircle, Clock, Tag, Plus, Edit2, Trash2, X, DollarSign } from 'lucide-react';

export const ProductosPage: React.FC = () => {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [hermanas, setHermanas] = useState<Hermana[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [catFilter, setCatFilter] = useState<string>('todas');

  // Modal State para Crear / Editar Producto
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [formNombre, setFormNombre] = useState<string>('');
  const [formDescripcion, setFormDescripcion] = useState<string>('');
  const [formPrecio, setFormPrecio] = useState<number | string>(50);
  const [formCosto, setFormCosto] = useState<number | string>(15);
  const [formTiempo, setFormTiempo] = useState<number>(8);
  const [formCategoria, setFormCategoria] = useState<string>('comida');
  const [formHermanaId, setFormHermanaId] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const fetchProductos = async () => {
    try {
      const data = await productosService.getAll();
      setProductos(data);
    } catch (err) {
      console.error('Error cargando catálogo:', err);
    }
  };

  const fetchHermanas = async () => {
    try {
      const data = await hermanasService.getAll();
      setHermanas(data);
      if (data.length > 0 && !formHermanaId) {
        setFormHermanaId(data[0].id);
      }
    } catch (err) {
      console.error('Error cargando hermanas:', err);
    }
  };

  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      await Promise.all([fetchProductos(), fetchHermanas()]);
      setLoading(false);
    };
    loadAll();
  }, []);

  const handleToggleDisponible = async (id: string) => {
    try {
      await productosService.toggleDisponible(id);
      fetchProductos();
    } catch (err) {
      alert('Error al cambiar disponibilidad');
    }
  };

  const handleOpenCreateModal = () => {
    setEditingId(null);
    setFormNombre('');
    setFormDescripcion('');
    setFormPrecio(50);
    setFormCosto(15);
    setFormTiempo(8);
    setFormCategoria('comida');
    if (hermanas.length > 0) setFormHermanaId(hermanas[0].id);
    setShowModal(true);
  };

  const handleOpenEditModal = (prod: Producto) => {
    setEditingId(prod.id);
    setFormNombre(prod.nombre);
    setFormDescripcion(prod.descripcion || '');
    setFormPrecio(Number(prod.precio_venta));
    setFormCosto(Number(prod.costo_insumos || 0));
    setFormTiempo(prod.tiempo_preparacion_min || 8);
    setFormCategoria(prod.categoria?.nombre?.toLowerCase() || 'comida');
    setFormHermanaId(prod.hermana_id || (hermanas.length > 0 ? hermanas[0].id : ''));
    setShowModal(true);
  };

  const handleDeleteProduct = async (id: string, nombre: string) => {
    if (!window.confirm(`¿Estás seguro de que deseas eliminar "${nombre}" del catálogo?`)) {
      return;
    }
    try {
      await productosService.delete(id);
      fetchProductos();
    } catch (err) {
      alert('Error al eliminar el producto. Verifica que no tenga comandas asociadas.');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: Partial<Producto> = {
        nombre: formNombre,
        descripcion: formDescripcion,
        precio_venta: Number(formPrecio),
        costo_insumos: Number(formCosto),
        tiempo_preparacion_min: Number(formTiempo),
        hermana_id: formHermanaId || undefined,
      };

      if (editingId) {
        await productosService.update(editingId, payload);
      } else {
        await productosService.create(payload);
      }

      setShowModal(false);
      fetchProductos();
    } catch (err) {
      alert('Error al guardar el producto');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = productos.filter((p) => {
    const matchesSearch = p.nombre.toLowerCase().includes(search.toLowerCase()) || (p.descripcion && p.descripcion.toLowerCase().includes(search.toLowerCase()));
    const matchesCat = catFilter === 'todas' ? true : (p.categoria?.nombre?.toLowerCase() === catFilter.toLowerCase());
    return matchesSearch && matchesCat;
  });

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem' }}>Gestión de Catálogo de Productos</h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>
            Añadir, ajustar precios, tiempos de preparación y eliminar productos del menú.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {/* Búsqueda */}
          <div style={{ position: 'relative', width: '240px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
            <input
              type="text"
              className="input"
              style={{ paddingLeft: '2.2rem', fontSize: '0.85rem' }}
              placeholder="Buscar producto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button className="btn btn-primary" onClick={handleOpenCreateModal}>
            <Plus size={18} /> Crear Producto
          </button>
        </div>
      </div>

      {/* Tabs por Categoría */}
      <div className="scrollable-tabs" style={{ marginBottom: '1.5rem' }}>
        {[
          { id: 'todas', label: 'Todas las Categorías' },
          { id: 'postres', label: '🌸 Postres (Paola)' },
          { id: 'bebidas', label: '🩵 Bebidas (Yadira)' },
          { id: 'comida', label: '🟠 Comida (Raquel)' },
        ].map((cat) => (
          <button
            key={cat.id}
            onClick={() => setCatFilter(cat.id)}
            className={`btn btn-sm ${catFilter === cat.id ? 'btn-primary' : 'btn-outline'}`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
          Cargando catálogo...
        </div>
      ) : (
        <div className="grid-3">
          {filtered.map((prod) => {
            const catName = prod.categoria?.nombre?.toLowerCase() || 'comida';
            const catClass = `card-category-${catName}`;

            return (
              <div key={prod.id} className={`card ${catClass} animate-fade-in`} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                    <span className="badge" style={{
                      backgroundColor: catName === 'postres' ? 'var(--brand-rosa-light)' : catName === 'bebidas' ? 'var(--brand-turquesa-light)' : 'var(--brand-naranja-light)',
                      color: catName === 'postres' ? 'var(--brand-rosa)' : catName === 'bebidas' ? '#007A7A' : 'var(--brand-naranja)'
                    }}>
                      <Tag size={12} /> {prod.categoria?.nombre || 'General'}
                    </span>

                    <button
                      onClick={() => handleToggleDisponible(prod.id)}
                      className={`badge ${prod.disponible ? 'badge-listo' : 'badge-cancelado'}`}
                      style={{ cursor: 'pointer', border: 'none' }}
                      title="Haz clic para cambiar disponibilidad"
                    >
                      {prod.disponible ? <CheckCircle size={12} /> : <XCircle size={12} />}
                      {prod.disponible ? 'Disponible' : 'Agotado'}
                    </button>
                  </div>

                  <h3 style={{ fontSize: '1.25rem', marginBottom: '0.35rem', color: 'var(--brand-chocolate)' }}>{prod.nombre}</h3>
                  {prod.descripcion && (
                    <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.75rem', lineHeight: '1.4' }}>
                      {prod.descripcion}
                    </p>
                  )}

                  {prod.hermana && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--brand-chocolate)', fontWeight: 'bold', marginBottom: '0.75rem' }}>
                      👤 A cargo de: {prod.hermana.nombre}
                    </div>
                  )}
                </div>

                <div>
                  <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '0.75rem', marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Precio Venta</div>
                      <div style={{ fontSize: '1.35rem', fontWeight: 'bold', color: 'var(--brand-chocolate)', fontFamily: 'var(--font-heading)' }}>
                        ${Number(prod.precio_venta).toFixed(2)}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Preparación</div>
                      <div style={{ fontSize: '0.85rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                        <Clock size={14} color="var(--brand-naranja)" />
                        {prod.tiempo_preparacion_min} min
                      </div>
                    </div>
                  </div>

                  {/* Acciones de Edición y Eliminación */}
                  <div style={{ borderTop: '1px dashed var(--color-border)', paddingTop: '0.6rem', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                    <button className="btn btn-sm btn-outline" onClick={() => handleOpenEditModal(prod)} style={{ fontSize: '0.8rem' }}>
                      <Edit2 size={14} /> Editar / Ajustar
                    </button>
                    <button className="btn btn-sm btn-outline" onClick={() => handleDeleteProduct(prod.id, prod.nombre)} style={{ fontSize: '0.8rem', color: 'var(--brand-rojo)', borderColor: 'var(--brand-rojo)' }}>
                      <Trash2 size={14} /> Eliminar
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal para Crear / Editar Producto */}
      {showModal && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}>
          <div className="modal-content animate-fade-in">
            <div className="modal-header">
              <h2>{editingId ? '✏️ Editar / Ajustar Producto' : '➕ Crear Nuevo Producto'}</h2>
              <button className="btn btn-icon btn-outline" onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div className="modal-body">
                <div style={{ marginBottom: '1.25rem' }}>
                  <label className="label">Nombre del Producto *</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Ej: Tacos Dorados, Frappé de Oreo"
                    value={formNombre}
                    onChange={(e) => setFormNombre(e.target.value)}
                    required
                  />
                </div>

                <div style={{ marginBottom: '1.25rem' }}>
                  <label className="label">Descripción</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Ej: Servidos con crema, salsa y queso"
                    value={formDescripcion}
                    onChange={(e) => setFormDescripcion(e.target.value)}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                  <div>
                    <label className="label">Precio de Venta ($) *</label>
                    <input
                      type="number"
                      step="0.50"
                      min="0"
                      className="input"
                      value={formPrecio}
                      onChange={(e) => setFormPrecio(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label className="label">Costo Insumos ($)</label>
                    <input
                      type="number"
                      step="0.50"
                      min="0"
                      className="input"
                      value={formCosto}
                      onChange={(e) => setFormCosto(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="label">Tiempo Prep (Minutos)</label>
                    <input
                      type="number"
                      min="1"
                      className="input"
                      value={formTiempo}
                      onChange={(e) => setFormTiempo(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '1.25rem' }}>
                  <label className="label">Socia / Encargada de la Estación</label>
                  <select
                    className="input"
                    value={formHermanaId}
                    onChange={(e) => setFormHermanaId(e.target.value)}
                  >
                    {hermanas.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.nombre} ({h.especialidad})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Guardando...' : (editingId ? 'Guardar Cambios' : 'Crear Producto')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
