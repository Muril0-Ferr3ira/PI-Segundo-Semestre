import React from 'react';
import { Clock, Calendar, FileText, User, LayoutDashboard, MapPin, LogOut } from 'lucide-react';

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
        { id: 'gestor', label: 'Painel do Gestor', icon: <LayoutDashboard size={18} strokeWidth={2.2} /> },
        { id: 'conta', label: 'Minha Conta', icon: <User size={18} strokeWidth={2.2} /> },
      ]
    : [
        { id: 'home', label: 'Início', icon: <Clock size={18} strokeWidth={2.2} /> },
        { id: 'historico', label: 'Histórico', icon: <Calendar size={18} strokeWidth={2.2} /> },
        { id: 'justificativas', label: 'Justificativas', icon: <FileText size={18} strokeWidth={2.2} /> },
        { id: 'conta', label: 'Conta', icon: <User size={18} strokeWidth={2.2} /> },
      ];

  const getScreenTitle = () => {
    switch (currentScreen) {
      case 'home':
        return 'Registro de Ponto Eletrônico';
      case 'historico':
        return 'Histórico & Banco de Horas';
      case 'justificativas':
        return 'Solicitações & Justificativas';
      case 'conta':
        return 'Perfil & Vínculo Empregatício';
      case 'gestor':
        return 'Painel de Homologação de Equipe';
      default:
        return 'Pontoazul';
    }
  };

  return (
    <div className="responsive-app-shell">
      {/* SIDEBAR PARA DESKTOP / TABLET (>= 860px) */}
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
          <span className="brand-compliance-tag">PORTARIA 671 MTE</span>
        </div>

        {/* Card do Usuário Logado */}
        <div className="sidebar-user-card" onClick={() => onNavigate('conta')} title="Ver meu perfil">
          <div className="user-avatar-badge">{userInitial}</div>
          <div className="sidebar-user-info">
            <strong className="sidebar-user-name">{user?.nome || 'Marina Silva'}</strong>
            <span className="sidebar-user-role">{userCargo}</span>
            <span className="sidebar-user-company">
              <MapPin size={11} style={{ display: 'inline-block', marginRight: 4, verticalAlign: 'middle' }} />
              {empresaNome}
            </span>
          </div>
        </div>

        {/* Menu de Navegação Interno do Site */}
        <nav className="sidebar-nav-menu" aria-label="Navegação Principal">
          <div className="sidebar-menu-heading">MENU PRINCIPAL</div>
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
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
          <div className="header-brand-wrap">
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

          <div className="header-screen-title-wrap">
            <h1 className="header-screen-title">{getScreenTitle()}</h1>
            <span className="header-context-tag">Sessão Segura · {userFirstName} ({empresaNome})</span>
          </div>

          <div className="header-right-actions">
            <button
              type="button"
              className="header-user-btn"
              onClick={() => onNavigate('conta')}
              title="Meu Perfil"
            >
              <span className="user-initial-square">{userInitial}</span>
              <span className="user-label-name">{userFirstName}</span>
            </button>
            <button
              type="button"
              className="header-logout-btn"
              onClick={onLogout}
              title="Encerrar Sessão"
            >
              <LogOut size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />
              <span>Sair</span>
            </button>
          </div>
        </header>

        {/* CONTEÚDO DA TELA ATIVA */}
        <main className="app-screen-body-container">
          {children}
        </main>

        {/* NAVEGAÇÃO INFERIOR PARA MOBILE (< 860px) */}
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
                <span className="mobile-tab-label">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
