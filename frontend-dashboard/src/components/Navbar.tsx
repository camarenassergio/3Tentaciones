import React from 'react';
import { useAuth } from '../context/AuthContext';
import { ClipboardList, Package, Users, DollarSign, LogOut, CheckCircle2 } from 'lucide-react';

interface NavbarProps {
  activeTab: 'comandas' | 'productos' | 'hermanas' | 'ventas';
  setActiveTab: (tab: 'comandas' | 'productos' | 'hermanas' | 'ventas') => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab }) => {
  const { usuario, logout } = useAuth();

  return (
    <header className="navbar-header">
      <div className="navbar-container">
        {/* Fila Superior (Logo + Usuario) */}
        <div className="navbar-top-row">
          {/* Brand / Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{
              background: 'var(--brand-crema)',
              color: 'var(--brand-chocolate)',
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.1rem',
              fontWeight: 'bold',
              boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
            }}>
              3T
            </div>
            <div>
              <h1 style={{
                fontSize: '1.2rem',
                color: 'var(--brand-crema)',
                margin: 0,
                lineHeight: 1.1,
                fontFamily: 'var(--font-heading)'
              }}>
                3 Tentaciones
              </h1>
              <span style={{ fontSize: '0.65rem', opacity: 0.85, letterSpacing: '0.04em' }}>
                POS & ESTACIONES
              </span>
            </div>
          </div>

          {/* User Info & Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.3rem',
              background: 'rgba(255,255,255,0.15)',
              padding: '0.25rem 0.6rem',
              borderRadius: '20px',
              fontSize: '0.75rem'
            }}>
              <CheckCircle2 size={12} color="#4ADE80" />
              <span>Online</span>
            </div>

            <div style={{ fontSize: '0.8rem', textAlign: 'right' }}>
              <div style={{ fontWeight: 'bold', whiteSpace: 'nowrap' }}>{usuario?.nombre?.split(' ')[0] || 'Usuario'}</div>
            </div>

            <button
              onClick={logout}
              title="Cerrar Sesión"
              style={{
                background: 'rgba(255,255,255,0.1)',
                border: 'none',
                color: 'var(--brand-crema)',
                cursor: 'pointer',
                padding: '0.4rem',
                display: 'flex',
                alignItems: 'center',
                borderRadius: '50%',
                transition: 'background 0.2s ease'
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>

        {/* Navigation Tabs (Scrollable en móviles) */}
        <nav className="navbar-nav">
          <button
            onClick={() => setActiveTab('comandas')}
            className={`btn ${activeTab === 'comandas' ? 'btn-secondary' : 'btn-outline'}`}
            style={{
              color: activeTab === 'comandas' ? '#FFF' : 'var(--brand-crema)',
              borderColor: activeTab === 'comandas' ? 'transparent' : 'rgba(245, 230, 200, 0.4)'
            }}
          >
            <ClipboardList size={16} />
            Comandas POS
          </button>

          <button
            onClick={() => setActiveTab('productos')}
            className={`btn ${activeTab === 'productos' ? 'btn-secondary' : 'btn-outline'}`}
            style={{
              color: activeTab === 'productos' ? '#FFF' : 'var(--brand-crema)',
              borderColor: activeTab === 'productos' ? 'transparent' : 'rgba(245, 230, 200, 0.4)'
            }}
          >
            <Package size={16} />
            Productos
          </button>

          <button
            onClick={() => setActiveTab('hermanas')}
            className={`btn ${activeTab === 'hermanas' ? 'btn-secondary' : 'btn-outline'}`}
            style={{
              color: activeTab === 'hermanas' ? '#FFF' : 'var(--brand-crema)',
              borderColor: activeTab === 'hermanas' ? 'transparent' : 'rgba(245, 230, 200, 0.4)'
            }}
          >
            <Users size={16} />
            Hermanas
          </button>

          <button
            onClick={() => setActiveTab('ventas')}
            className={`btn ${activeTab === 'ventas' ? 'btn-secondary' : 'btn-outline'}`}
            style={{
              color: activeTab === 'ventas' ? '#FFF' : 'var(--brand-crema)',
              borderColor: activeTab === 'ventas' ? 'transparent' : 'rgba(245, 230, 200, 0.4)'
            }}
          >
            <DollarSign size={16} />
            Ventas
          </button>
        </nav>
      </div>
    </header>
  );
};
