import React from 'react';

export default function MinhaContaView({ user, onLogout, onNavigate }) {
  const func = user?.funcionario;
  const empresa = user?.empresa || func?.empresa;

  return (
    <div className="minha-conta-layout">
      {/* Header */}
      <header className="page-header">
        <button className="btn-back" onClick={() => onNavigate('home')}>← Voltar</button>
        <h2>Meu Perfil</h2>
      </header>

      {/* Avatar e Nome */}
      <div className="profile-hero">
        <div className="profile-avatar-large">
          {user?.nome?.charAt(0) || 'U'}
        </div>
        <h3 className="profile-name">{user?.nome || 'Marina Silva'}</h3>
        <span className="profile-cargo">{func?.cargo || 'Colaborador ACME'}</span>
        <span className="profile-email">{user?.email}</span>
      </div>

      {/* Informações da Empresa */}
      <div className="info-group-card">
        <h4>Vínculo Empregatício</h4>
        <div className="info-row">
          <span className="info-label">Empresa</span>
          <strong className="info-value">{empresa?.nome || 'ACME Corporation'}</strong>
        </div>
        <div className="info-row">
          <span className="info-label">Local de Trabalho</span>
          <strong className="info-value">{empresa?.local_trabalho || 'Sede Central'}</strong>
        </div>
        <div className="info-row">
          <span className="info-label">Carga Horária</span>
          <strong className="info-value">{func?.carga_horaria_diaria ? `${func.carga_horaria_diaria / 60}h diárias` : '8h diárias'}</strong>
        </div>
        <div className="info-row">
          <span className="info-label">Data de Admissão</span>
          <strong className="info-value">{func?.data_admissao || '15/01/2025'}</strong>
        </div>
      </div>

      {/* Segurança e Biometria */}
      <div className="info-group-card">
        <h4>Segurança & Conformidade</h4>
        <div className="security-item">
          <span className="security-icon">🔒</span>
          <div>
            <strong>Biometria Facial Ativa</strong>
            <p>Vetor facial criptografado cadastrado no sistema</p>
          </div>
        </div>
        <div className="security-item">
          <span className="security-icon">📍</span>
          <div>
            <strong>Geofencing de Ponto Ativo</strong>
            <p>Raio de tolerância: {empresa?.raio_permitido || 150} metros</p>
          </div>
        </div>
      </div>

      {/* Botão Logout */}
      <div className="logout-container">
        <button className="btn-logout-full" onClick={onLogout}>
          Encerrar Sessão
        </button>
      </div>

      {/* Barra de Navegação Inferior */}
      <nav className="bottom-nav-bar">
        <button className="nav-item" onClick={() => onNavigate('home')}>
          <span className="icon">🏠</span>
          <span className="label">Início</span>
        </button>
        <button className="nav-item" onClick={() => onNavigate('historico')}>
          <span className="icon">📅</span>
          <span className="label">Histórico</span>
        </button>
        <button className="nav-item" onClick={() => onNavigate('justificativas')}>
          <span className="icon">📝</span>
          <span className="label">Justificativas</span>
        </button>
        <button className="nav-item active" onClick={() => onNavigate('conta')}>
          <span className="icon">👤</span>
          <span className="label">Conta</span>
        </button>
      </nav>
    </div>
  );
}
