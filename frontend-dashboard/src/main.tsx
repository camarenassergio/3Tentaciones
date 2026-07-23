import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { LoginPage } from './pages/LoginPage';
import { ComandasPage } from './pages/ComandasPage';
import { ProductosPage } from './pages/ProductosPage';
import { HermanasPage } from './pages/HermanasPage';
import { VentasPage } from './pages/VentasPage';
import './index.css';

const AppContent: React.FC = () => {
  const { usuario, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<'comandas' | 'productos' | 'hermanas' | 'ventas'>('comandas');

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--brand-crema-bg)',
        fontFamily: 'var(--font-heading)',
        fontSize: '1.2rem',
        color: 'var(--brand-chocolate)'
      }}>
        🍫 Cargando 3 Tentaciones...
      </div>
    );
  }

  if (!usuario) {
    return <LoginPage />;
  }

  return (
    <div className="app-container">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="main-content">
        {activeTab === 'comandas' && <ComandasPage />}
        {activeTab === 'productos' && <ProductosPage />}
        {activeTab === 'hermanas' && <HermanasPage />}
        {activeTab === 'ventas' && <VentasPage />}
      </main>
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  </React.StrictMode>
);
