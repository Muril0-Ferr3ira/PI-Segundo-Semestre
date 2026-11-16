import React, { useState, useEffect } from 'react';
import { authService } from './services/api';
import ResponsiveAppLayout from './components/ResponsiveAppLayout';
import LoginView from './pages/LoginView';
import HomePontoView from './pages/HomePontoView';
import HistoricoView from './pages/HistoricoView';
import JustificativasView from './pages/JustificativasView';
import GestorDashboardView from './pages/GestorDashboardView';
import MinhaContaView from './pages/MinhaContaView';

const DEMO_USER = {
  id: 1,
  nome: 'Marina Silva',
  email: 'marina@acme.com.br',
  role: 'funcionario',
  empresa: { nome: 'ACME Matriz', local_trabalho: 'Sede Central', raio_permitido: 150 },
  funcionario: { cargo: 'Analista de Produto Pleno', carga_horaria_diaria: 480 },
};

export default function App() {
  const [user, setUser] = useState(null);
  const [currentScreen, setCurrentScreen] = useState('home');

  useEffect(() => {
    const savedUser = authService.getCurrentUser();
    if (savedUser) {
      setUser(savedUser);
      setCurrentScreen(savedUser.role === 'gestor' ? 'gestor' : 'home');
      return;
    }

    authService.login('marina@acme.com.br', '123456')
      .then((data) => {
        setUser(data.user);
        setCurrentScreen('home');
      })
      .catch(() => {
        setUser(DEMO_USER);
        setCurrentScreen('home');
      });
  }, []);

  const handleLoginSuccess = (loggedUser) => {
    setUser(loggedUser);
    setCurrentScreen(loggedUser.role === 'gestor' ? 'gestor' : 'home');
  };

  const handleLogout = async () => {
    await authService.logout();
    setUser(null);
    setCurrentScreen('login');
  };

  if (!user || currentScreen === 'login') {
    return (
      <div className="auth-fullscreen-container">
        <LoginView onLoginSuccess={handleLoginSuccess} />
      </div>
    );
  }

  const renderActiveScreen = () => {
    switch (currentScreen) {
      case 'gestor':
        return <GestorDashboardView user={user} onLogout={handleLogout} />;
      case 'historico':
        return <HistoricoView onNavigate={setCurrentScreen} />;
      case 'justificativas':
        return <JustificativasView onNavigate={setCurrentScreen} />;
      case 'conta':
        return <MinhaContaView user={user} onLogout={handleLogout} onNavigate={setCurrentScreen} />;
      case 'home':
      default:
        return user.role === 'gestor'
          ? <GestorDashboardView user={user} onLogout={handleLogout} />
          : <HomePontoView user={user} onNavigate={setCurrentScreen} />;
    }
  };

  return (
    <ResponsiveAppLayout
      user={user}
      currentScreen={currentScreen}
      onNavigate={setCurrentScreen}
      onLogout={handleLogout}
    >
      {renderActiveScreen()}
    </ResponsiveAppLayout>
  );
}
