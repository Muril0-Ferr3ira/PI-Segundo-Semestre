import React, { useState, useEffect } from 'react';
import { authService } from './services/api';
import IPhoneFrame from './components/IPhoneFrame';
import LoginView from './pages/LoginView';
import HomePontoView from './pages/HomePontoView';
import HistoricoView from './pages/HistoricoView';
import GestorDashboardView from './pages/GestorDashboardView';
import MinhaContaView from './pages/MinhaContaView';

export default function App() {
  const [user, setUser] = useState(null);
  const [currentScreen, setCurrentScreen] = useState('home'); // 'login' | 'home' | 'historico' | 'justificativas' | 'conta' | 'gestor'
  const [viewMode, setViewMode] = useState('phone'); // 'phone' | 'gallery'
  const [apiOnline, setApiOnline] = useState(true);

  // Auto-login com usuário inicial de teste ou restauração do localStorage
  useEffect(() => {
    const savedUser = authService.getCurrentUser();
    if (savedUser) {
      setUser(savedUser);
      if (savedUser.role === 'gestor') {
        setCurrentScreen('gestor');
      } else {
        setCurrentScreen('home');
      }
    } else {
      // Login inicial automático como Marina para experiência imediata
      authService.login('marina@acme.com.br', '123456')
        .then((data) => {
          setUser(data.user);
          setCurrentScreen('home');
        })
        .catch(() => {
          setApiOnline(false);
          // Fallback mock user para visualização imediata mesmo se API estiver desligada
          const mockUser = {
            id: 1,
            nome: 'Marina Silva',
            email: 'marina@acme.com.br',
            role: 'funcionario',
            empresa: { nome: 'ACME Matriz', local_trabalho: 'Sede Central', raio_permitido: 150 },
            funcionario: { cargo: 'Analista de Produto Pleno', carga_horaria_diaria: 480 },
          };
          setUser(mockUser);
        });
    }
  }, []);

  const handleLoginSuccess = (loggedUser) => {
    setUser(loggedUser);
    if (loggedUser.role === 'gestor') {
      setCurrentScreen('gestor');
    } else {
      setCurrentScreen('home');
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    setUser(null);
    setCurrentScreen('login');
  };

  const switchUser = async (email, password, screen) => {
    try {
      const data = await authService.login(email, password);
      setUser(data.user);
      setCurrentScreen(screen);
    } catch {
      // Fallback
      if (email.includes('rh')) {
        setUser({
          id: 2,
          nome: 'Carlos Eduardo Gestor',
          email: 'rh@acme.com.br',
          role: 'gestor',
        });
        setCurrentScreen('gestor');
      } else {
        setUser({
          id: 1,
          nome: 'Marina Silva',
          email: 'marina@acme.com.br',
          role: 'funcionario',
        });
        setCurrentScreen('home');
      }
    }
  };

  return (
    <div className="app-container">
      {/* Barra de Controle Superior para o Usuário e Avaliadores do PI */}
      <header className="app-top-control-bar">
        <div className="top-brand">
          <div className="brand-icon-box" style={{ width: 28, height: 28 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
          </div>
          <strong>Ponto<span style={{ color: '#0ea5e9' }}>azul</span></strong>
          <span className="badge-laravel">PHP Laravel API</span>
          <span className="badge-react">React.js</span>
          <span className="badge-laravel" style={{ background: '#ecfdf5', color: '#059669', borderColor: '#a7f3d0' }}>
            🐳 Docker Ready
          </span>
        </div>

        <div className="top-actions">
          {/* Alternador de Modo de Visualização */}
          <button
            className={`btn-mode-toggle ${viewMode === 'phone' ? 'active' : ''}`}
            onClick={() => setViewMode('phone')}
          >
            📱 App Interativo
          </button>
          <button
            className={`btn-mode-toggle ${viewMode === 'gallery' ? 'active' : ''}`}
            onClick={() => setViewMode('gallery')}
          >
            🖼️ Galeria do PI (Telas 1 a 9)
          </button>

          {/* Troca Rápida de Usuário */}
          <div className="user-quick-switch">
            <button
              className={`btn-user-pill ${user?.role === 'funcionario' && currentScreen !== 'login' ? 'active' : ''}`}
              onClick={() => switchUser('marina@acme.com.br', '123456', 'home')}
              title="Acessar como Funcionária Marina"
            >
              Marina (Func)
            </button>
            <button
              className={`btn-user-pill ${user?.role === 'gestor' ? 'active' : ''}`}
              onClick={() => switchUser('rh@acme.com.br', '123456', 'gestor')}
              title="Acessar como Gestor de RH Carlos"
            >
              Carlos (Gestor)
            </button>
            {user ? (
              <button className="btn-user-pill" onClick={handleLogout} style={{ color: '#dc2626' }}>
                Sair
              </button>
            ) : (
              <button className="btn-user-pill active" onClick={() => setCurrentScreen('login')}>
                Entrar
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="main-viewport">
        {viewMode === 'phone' ? (
          /* MODO CELULAR INTERATIVO */
          <div className="phone-view-container">
            <IPhoneFrame time="15:10">
              {!user || currentScreen === 'login' ? (
                <LoginView onLoginSuccess={handleLoginSuccess} />
              ) : currentScreen === 'gestor' || user?.role === 'gestor' ? (
                <GestorDashboardView user={user} onLogout={handleLogout} />
              ) : currentScreen === 'historico' ? (
                <HistoricoView onNavigate={setCurrentScreen} />
              ) : currentScreen === 'conta' ? (
                <MinhaContaView user={user} onLogout={handleLogout} onNavigate={setCurrentScreen} />
              ) : (
                <HomePontoView user={user} onNavigate={setCurrentScreen} />
              )}
            </IPhoneFrame>
          </div>
        ) : (
          /* MODO GALERIA PI (Exibe todas as telas do projeto para prints e documentação) */
          <div className="gallery-view-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '32px', width: '100%', maxWidth: '1400px' }}>
            
            {/* Tela 1: Login Funcionário */}
            <div className="gallery-item">
              <h4 style={{ marginBottom: 8, color: '#334155' }}>1. Login — Funcionário</h4>
              <IPhoneFrame time="08:00">
                <LoginView onLoginSuccess={handleLoginSuccess} />
              </IPhoneFrame>
            </div>

            {/* Tela 2: Ponto no Raio */}
            <div className="gallery-item">
              <h4 style={{ marginBottom: 8, color: '#334155' }}>2. Início — No Raio da Empresa (120m)</h4>
              <IPhoneFrame time="15:10">
                <HomePontoView user={{ nome: 'Marina Silva' }} onNavigate={() => {}} />
              </IPhoneFrame>
            </div>

            {/* Tela 3: Histórico e Banco de Horas */}
            <div className="gallery-item">
              <h4 style={{ marginBottom: 8, color: '#334155' }}>3. Espelho de Ponto & Saldo</h4>
              <IPhoneFrame time="15:12">
                <HistoricoView onNavigate={() => {}} />
              </IPhoneFrame>
            </div>

            {/* Tela 4: Painel do Gestor */}
            <div className="gallery-item">
              <h4 style={{ marginBottom: 8, color: '#334155' }}>4. Gestão de Equipe & Aprovações RH</h4>
              <IPhoneFrame time="15:15">
                <GestorDashboardView user={{ nome: 'Carlos Eduardo' }} onLogout={() => {}} />
              </IPhoneFrame>
            </div>

          </div>
        )}
      </main>
    </div>
  );
}
