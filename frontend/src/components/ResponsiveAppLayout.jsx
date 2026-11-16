import React from 'react';

export default function ResponsiveAppLayout({
  user,
  currentScreen,
  onNavigate,
  onLogout,
  children,
}) {
  const isGestor = user?.role === 'gestor';
  const userInitial = user?.nome ? user.nome.charAt(0).toUpperCase() : 'U';
  const userFirstName = user?.nome ? user.nome.split(' ')[0] : 'Colaborador';
  const userCargo = user?.funcionario?.cargo || (isGestor ? 'Gestor de RH' : 'Colaborador');
  const empresaNome = user?.empresa?.nome || 'ACME Matriz';

  const navItems = isGestor
    ? [
        { id: 'gestor', label: 'Painel do Gestor', icon: '🏢' },
        { id: 'conta', label: 'Minha Conta', icon: '👤' },
      ]
    : [
        { id: 'home', label: 'Início (Bater Ponto)', icon: '🏠' },
        { id: 'historico', label: 'Histórico & Espelho', icon: '📅' },
        { id: 'justificativas', label: 'Justificativas', icon: '📝' },
        { id: 'conta', label: 'Minha Conta', icon: '👤' },
      ];

  const getScreenTitle = () => {
    switch (currentScreen) {
      case 'home':
        return 'Registro de Ponto Eletrônico';
      case 'historico':
        return 'Histórico de Batidas & Banco de Horas';
      case 'justificativas':
        return 'Solicitações & Justificativas Externas';
      case 'conta':
        return 'Perfil & Conformidade Trabalhista';
      case 'gestor':
        return 'Painel de Gestão & Homologação de Equipe';
      default:
        return 'Pontoazul';
    }
  };

  return (
    <div className="responsive-app-shell">
      {/* SIDEBAR PARA DESKTOP / TABLET (>= 768px) */}
      <aside className="app-desktop-sidebar">
        {/* Identidade Visual Pontoazul */}
        <div className="sidebar-brand-box">
          <div className="brand-logo-wrap">
            <div className="brand-icon-box">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
            </div>
            <div className="brand-name">
              Ponto<span className="teal">azul</span>
            </div>
          </div>
          <span className="brand-compliance-pill">PORTARIA 671 MTE</span>
        </div>

        {/* Card do Usuário Logado */}
        <div className="sidebar-user-card" onClick={() => onNavigate('conta')} title="Ver meu perfil">
          <div className="user-avatar-badge">{userInitial}</div>
          <div className="sidebar-user-info">
            <strong className="sidebar-user-name">{user?.nome || 'Marina Silva'}</strong>
            <span className="sidebar-user-role">{userCargo}</span>
            <span className="sidebar-user-company">📍 {empresaNome}</span>
          </div>
        </div>

        {/* Menu de Navegação Interno do Site */}
        <nav className="sidebar-nav-menu" aria-label="Navegação Principal">
          <div className="sidebar-menu-heading">MENU DO SISTEMA</div>
          {navItems.map((item) => {
            const isActive = currentScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => onNavigate(item.id)}
              >
                <span className="nav-item-icon">{item.icon}</span>
                <span className="nav-item-label">{item.label}</span>
                {isActive && <span className="nav-active-pip" />}
              </button>
            );
          })}
        </nav>

        {/* Rodapé da Sidebar */}
        <div className="sidebar-footer">
          <div className="system-status-indicator">
            <span className="status-dot-pulse"></span>
            <span className="status-text">Biometria & GPS Ativos</span>
          </div>
          <button type="button" className="sidebar-logout-btn" onClick={onLogout}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
            <span>Encerrar Sessão</span>
          </button>
        </div>
      </aside>

      {/* ÁREA PRINCIPAL DA APLICAÇÃO */}
      <div className="app-main-viewport">
        {/* CABEÇALHO SUPERIOR INTERNO (Dentro da página) */}
        <header className="app-internal-header">
          <div className="header-mobile-brand">
            <div className="brand-logo-wrap">
              <div className="brand-icon-box small">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
              </div>
              <div className="brand-name">
                Ponto<span className="teal">azul</span>
              </div>
            </div>
          </div>

          <div className="header-screen-title-wrap">
            <h1 className="header-screen-title">{getScreenTitle()}</h1>
            <span className="header-context-tag">Sessão Segura · {userFirstName} ({empresaNome})</span>
          </div>

          <div className="header-right-actions">
            <div className="header-user-chip" onClick={() => onNavigate('conta')} title="Minha Conta">
              <span className="chip-name">{userFirstName}</span>
              <div className="user-avatar-badge small">{userInitial}</div>
            </div>
            <button
              type="button"
              className="header-logout-btn-mobile"
              onClick={onLogout}
              title="Encerrar Sessão"
            >
              Sair
            </button>
          </div>
        </header>

        {/* CONTEÚDO DA TELA ATIVA */}
        <main className="app-screen-body-container">
          {children}
        </main>

        {/* NAVEGAÇÃO INFERIOR PARA MOBILE (< 768px) */}
        <nav className="mobile-bottom-tab-bar" aria-label="Navegação Mobile">
          {navItems.map((item) => {
            const isActive = currentScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`mobile-tab-btn ${isActive ? 'active' : ''}`}
                onClick={() => onNavigate(item.id)}
              >
                <span className="mobile-tab-icon">{item.icon}</span>
                <span className="mobile-tab-label">{item.label.split(' ')[0]}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
