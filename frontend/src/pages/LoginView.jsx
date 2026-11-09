import React, { useState } from 'react';
import { authService } from '../services/api';

export default function LoginView({ onLoginSuccess }) {
  const [activeTab, setActiveTab] = useState('funcionario'); // 'funcionario' | 'gestor'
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
      setError(err.response?.data?.detail || 'Erro ao realizar login. Verifique seus dados.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="screen-inner-content screen-login">
      <div className="brand-logo-wrap">
        <div className="brand-icon-box">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
        </div>
        <div className="brand-name">Ponto<span className="teal">azul</span></div>
        <p className="brand-tagline">Controle de Jornada & Biometria Inteligente</p>
      </div>

      {/* Abas Funcionário / Gestor */}
      <div className="login-tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'funcionario' ? 'active' : ''}`}
          onClick={() => handleTabChange('funcionario')}
        >
          👤 Funcionário
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'gestor' ? 'active' : ''}`}
          onClick={() => handleTabChange('gestor')}
        >
          🏢 Gestor / RH
        </button>
      </div>

      <div className="auth-card">
        <div className="auth-card-header">
          <h2>{activeTab === 'funcionario' ? 'Acesso do Colaborador' : 'Portal da Liderança'}</h2>
          <p>{activeTab === 'funcionario' ? 'Registre seus pontos com validação facial' : 'Gerencie solicitações e banco de horas'}</p>
        </div>

        {error && <div className="alert-error-box">{error}</div>}

        <form onSubmit={handleSubmit} className="login-form">
          <div className="input-group">
            <label>E-mail Corporativo</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu.email@empresa.com.br"
              required
            />
          </div>

          <div className="input-group">
            <label>Senha de Acesso</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button type="submit" className="btn-login-submit" disabled={loading}>
            {loading ? 'Entrando...' : 'Entrar no Sistema'}
          </button>
        </form>

        <div className="demo-credentials-helper">
          <span className="helper-label">Ambiente de Demonstração PI:</span>
          <div className="credentials-pills">
            <span
              className="cred-pill"
              onClick={() => handleTabChange('funcionario')}
              title="Clique para preencher Marina"
            >
              Marina (Func)
            </span>
            <span
              className="cred-pill"
              onClick={() => handleTabChange('gestor')}
              title="Clique para preencher RH"
            >
              Carlos (Gestor)
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
