import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, AlertCircle } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('sergio@3tentaciones.com');
  const [password, setPassword] = useState('Sergio1234!');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Credenciales incorrectas o error de conexión');
    } finally {
      setSubmitting(false);
    }
  };

  const setDemoUser = (usrEmail: string, usrPass: string) => {
    setEmail(usrEmail);
    setPassword(usrPass);
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, var(--brand-crema) 0%, #FFFDF7 100%)',
      padding: '1.5rem'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '480px',
        background: '#FFFFFF',
        borderRadius: '20px',
        border: '2px solid var(--brand-chocolate)',
        padding: '2.5rem 2rem',
        boxShadow: '0 12px 36px rgba(107, 58, 31, 0.15)',
        textAlign: 'center'
      }}>
        {/* Header / Logo Badge */}
        <div style={{
          width: '72px',
          height: '72px',
          borderRadius: '50%',
          background: 'var(--brand-chocolate)',
          color: 'var(--brand-crema)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 1rem',
          fontSize: '1.8rem',
          fontWeight: 'bold',
          boxShadow: '0 4px 12px rgba(107, 58, 31, 0.3)'
        }}>
          3T
        </div>

        <h1 style={{
          fontFamily: 'var(--font-heading)',
          fontSize: '2rem',
          color: 'var(--brand-chocolate)',
          marginBottom: '0.25rem'
        }}>
          3 Tentaciones
        </h1>
        <p style={{
          color: 'var(--color-text-muted)',
          fontSize: '0.9rem',
          marginBottom: '1.5rem'
        }}>
          Sistema KDS & Toma de Pedidos
        </p>

        {error && (
          <div style={{
            background: '#FEE2E2',
            border: '1px solid #FCA5A5',
            color: '#991B1B',
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '1.5rem',
            textAlign: 'left'
          }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
          <div style={{ marginBottom: '1.25rem' }}>
            <label className="label">Correo Electrónico</label>
            <div style={{ position: 'relative' }}>
              <Mail size={18} style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--color-text-muted)'
              }} />
              <input
                type="email"
                className="input"
                style={{ paddingLeft: '2.5rem' }}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@3tentaciones.com"
                required
              />
            </div>
          </div>

          <div style={{ marginBottom: '1.75rem' }}>
            <label className="label">Contraseña</label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--color-text-muted)'
              }} />
              <input
                type="password"
                className="input"
                style={{ paddingLeft: '2.5rem' }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
            style={{ width: '100%', padding: '0.85rem', fontSize: '1rem' }}
          >
            {submitting ? 'Ingresando...' : 'Iniciar Sesión'}
          </button>
        </form>

        {/* Clic Rápido de Usuarios Demo */}
        <div style={{
          marginTop: '1.75rem',
          paddingTop: '1.25rem',
          borderTop: '1px solid var(--color-border)',
          fontSize: '0.8rem',
          color: 'var(--color-text-muted)',
          textAlign: 'left'
        }}>
          <div style={{ fontWeight: 'bold', marginBottom: '0.5rem', color: 'var(--brand-chocolate)' }}>
            👤 Seleccionar Usuario para Acceso Rápido:
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }}>
            <button type="button" className="btn btn-sm btn-outline" style={{ fontSize: '0.75rem', textAlign: 'left', justifyContent: 'flex-start' }} onClick={() => setDemoUser('sergio@3tentaciones.com', 'Sergio1234!')}>
              👨‍💻 Sergio
            </button>
            <button type="button" className="btn btn-sm btn-outline" style={{ fontSize: '0.75rem', textAlign: 'left', justifyContent: 'flex-start' }} onClick={() => setDemoUser('claudia@3tentaciones.com', 'Claudia1234!')}>
              👵 Claudia (Suegra)
            </button>
            <button type="button" className="btn btn-sm btn-outline" style={{ fontSize: '0.75rem', textAlign: 'left', justifyContent: 'flex-start' }} onClick={() => setDemoUser('raquel@3tentaciones.com', 'Raquel1234!')}>
              🟠 Raquel (Comida)
            </button>
            <button type="button" className="btn btn-sm btn-outline" style={{ fontSize: '0.75rem', textAlign: 'left', justifyContent: 'flex-start' }} onClick={() => setDemoUser('paola@3tentaciones.com', 'Paola1234!')}>
              🌸 Paola (Postres)
            </button>
            <button type="button" className="btn btn-sm btn-outline" style={{ fontSize: '0.75rem', textAlign: 'left', justifyContent: 'flex-start' }} onClick={() => setDemoUser('yadira@3tentaciones.com', 'Yadira1234!')}>
              🩵 Yadira (Bebidas)
            </button>
            <button type="button" className="btn btn-sm btn-outline" style={{ fontSize: '0.75rem', textAlign: 'left', justifyContent: 'flex-start' }} onClick={() => setDemoUser('admin@3tentaciones.com', 'Admin1234!')}>
              🔑 Administrador
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
