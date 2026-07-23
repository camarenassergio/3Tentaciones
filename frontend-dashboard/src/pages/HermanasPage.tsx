import React, { useEffect, useState } from 'react';
import { Hermana } from '../types';
import { hermanasService } from '../services/api';
import { Sparkles, Coffee, Utensils } from 'lucide-react';

export const HermanasPage: React.FC = () => {
  const [hermanas, setHermanas] = useState<Hermana[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchHermanas = async () => {
      try {
        const data = await hermanasService.getAll();
        setHermanas(data);
      } catch (err) {
        console.error('Error cargando hermanas:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchHermanas();
  }, []);

  const getEspecialidadIcon = (esp: string) => {
    switch (esp) {
      case 'postres':
        return <Sparkles color="var(--brand-rosa)" size={28} />;
      case 'bebidas':
        return <Coffee color="var(--brand-turquesa)" size={28} />;
      default:
        return <Utensils color="var(--brand-naranja)" size={28} />;
    }
  };

  const getDescripcion = (nombre: string) => {
    if (nombre.includes('Raquel')) {
      return 'Encargada de la estación de Comida (Tacos dorados, Quesadillas, Sincronizadas). Su meta es despachar con agilidad los antojitos calientes.';
    }
    if (nombre.includes('Paola')) {
      return 'Encargada de la estación de Postres (Churros artesanales, Pastel de tres leches, Brownies). Le da el toque dulce a 3 Tentaciones.';
    }
    return 'Encargada de la estación de Bebidas (Frappés de Oreo, Café americano, Aguas frescas). Mantiene frescas las órdenes de los clientes.';
  };

  return (
    <div className="animate-fade-in">
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <h2 style={{ fontSize: '2.25rem', color: 'var(--brand-chocolate)' }}>
          Hermanas Fernández — 3 Tentaciones
        </h2>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '1.05rem', maxWidth: '650px', margin: '0.5rem auto 0' }}>
          Raquel, Paola y Yadira lideran sus respectivas estaciones en tiempo real (KDS) para un despacho rápido FIFO en banquitos y para llevar.
        </p>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
          Cargando perfiles de las hermanas...
        </div>
      ) : (
        <div className="grid-3">
          {hermanas.map((h) => (
            <div key={h.id} className="card animate-fade-in" style={{ padding: '2rem', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
              {/* Header Badge Especialidad */}
              <div style={{
                position: 'absolute',
                top: 0, right: 0,
                background: h.especialidad === 'postres' ? 'var(--brand-rosa-light)' : h.especialidad === 'bebidas' ? 'var(--brand-turquesa-light)' : 'var(--brand-naranja-light)',
                color: h.especialidad === 'postres' ? 'var(--brand-rosa)' : h.especialidad === 'bebidas' ? '#007A7A' : 'var(--brand-naranja)',
                padding: '0.4rem 1rem',
                borderBottomLeftRadius: '12px',
                fontWeight: 'bold',
                fontSize: '0.8rem',
                textTransform: 'uppercase'
              }}>
                Estación: {h.especialidad}
              </div>

              {/* Avatar Icon */}
              <div style={{
                width: '84px',
                height: '84px',
                borderRadius: '50%',
                background: 'var(--brand-crema)',
                border: '3px solid var(--brand-chocolate)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '1.25rem auto 1rem',
                boxShadow: '0 4px 12px rgba(107, 58, 31, 0.15)'
              }}>
                {getEspecialidadIcon(h.especialidad)}
              </div>

              <h3 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>{h.nombre}</h3>
              <div style={{ color: 'var(--brand-chocolate)', fontWeight: 'bold', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                Socia / Especialista en {h.especialidad.toUpperCase()}
              </div>

              <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem', lineHeight: '1.4' }}>
                {getDescripcion(h.nombre)}
              </p>

              <div style={{ background: '#FFFDF7', padding: '1rem', borderRadius: '10px', border: '1px solid var(--color-border)', textAlign: 'left', fontSize: '0.85rem' }}>
                <div style={{ marginBottom: '0.4rem' }}>
                  ✉️ <strong>Correo:</strong> {h.email || 'N/A'}
                </div>
                <div>
                  🟢 <strong>Estación KDS:</strong> Conectada en tiempo real
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
