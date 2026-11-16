import React, { useState } from 'react';
import { User, Building2, AlertTriangle, LogIn, Mail, Lock } from 'lucide-react';
import { authService } from '../services/api';

export default function LoginView({ onLoginSuccess }) {
  const [activeTab, setActiveTab] = useState('funcionario');
  const [email, setEmail] = useState('marina@acme.com.br');
  const [password, setPassword] = useState('123456');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setError('');
    if (tab === 'funcionario') {
      setEmail('marina@acme.com.br');
      setPassword('123456');
    } else {
      setEmail('rh@acme.com.br');
      setPassword('123456');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const data = await authService.login(email, password);
      onLoginSuccess(data.user);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.detail || 'Erro ao realizar login. Verifique seus dados.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="screen-login">
      <div className="brand-logo-wrap" style={{ justifyContent: 'center', marginBottom: 20 }}>
        <div className="brand-icon-box">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        </div>
        <div className="brand-name" style={{ fontSize: 24 }}>
          Ponto<span className="teal">azul</span>
        </div>
      </div>

      <div style={{ textAlign: 'center', marginBottom: 18 }}>
        <div className="tag-section" style={{ display: 'inline-block', marginBottom: 4 }}>
          PORTARIA MTE 671 · PI 2026
        </div>
        <h1 className="screen-title" style={{ fontSize: 22, marginTop: 4 }}>
          {activeTab === 'funcionario' ? 'Acesso do Colaborador' : 'Portal da Liderança & RH'}
        </h1>
        <p className="screen-subtitle" style={{ fontSize: 13, marginTop: 4 }}>
          {activeTab === 'funcionario'
            ? 'Registre seus pontos com biometria e geofencing'
            : 'Gestão de equipe, justificativas e espelho de ponto'}
        </p>
      </div>

      <div className="login-segmented-control">
        <button
          type="button"
          className={`login-tab-btn ${activeTab === 'funcionario' ? 'active' : ''}`}
          onClick={() => handleTabChange('funcionario')}
        >
          <User size={15} />
          <span>Funcionário</span>
        </button>
        <button
          type="button"
          className={`login-tab-btn ${activeTab === 'gestor' ? 'active' : ''}`}
          onClick={() => handleTabChange('gestor')}
        >
          <Building2 size={15} />
          <span>Gestor / RH</span>
        </button>
      </div>

      {error && (
        <div className="alert-error-box">
          <AlertTriangle size={16} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="login-form-body">
        <div className="form-group">
          <label className="form-label">E-mail Corporativo</label>
          <div className="input-box">
            <span className="input-icon">
              <Mail size={18} />
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu.email@empresa.com.br"
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Senha de Acesso</label>
          <div className="input-box">
            <span className="input-icon">
              <Lock size={18} />
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          className="btn-primary-cyan btn-action-login"
          disabled={loading}
          style={{ marginTop: 8 }}
        >
          <LogIn size={17} />
          <span>{loading ? 'Autenticando...' : 'Entrar no Sistema'}</span>
        </button>
      </form>

      <div className="demo-credentials-helper" style={{ marginTop: 22, borderTop: '1px solid #f1f5f9', paddingTop: 16, textAlign: 'center' }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', letterSpacing: 0.5, display: 'block', marginBottom: 8 }}>
          TESTE RÁPIDO DO PI (1-CLIQUE):
        </span>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          <button
            type="button"
            className="quick-demo-btn"
            style={{
              background: activeTab === 'funcionario' ? '#ecfeff' : '#ffffff',
              color: activeTab === 'funcionario' ? '#0e656d' : '#475569',
            }}
            onClick={() => handleTabChange('funcionario')}
          >
            <User size={12} />
            <span>Marina (Func)</span>
          </button>
          <button
            type="button"
            className="quick-demo-btn"
            style={{
              background: activeTab === 'gestor' ? '#ecfeff' : '#ffffff',
              color: activeTab === 'gestor' ? '#0e656d' : '#475569',
            }}
            onClick={() => handleTabChange('gestor')}
          >
            <Building2 size={12} />
            <span>Carlos (Gestor RH)</span>
          </button>
        </div>
      </div>
    </section>
  );
}
