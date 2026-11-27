import React, { useState, useEffect } from 'react';
import { authService } from './services/api';
import ResponsiveAppLayout from './components/ResponsiveAppLayout';
import LoginView from './pages/LoginView';
import HomePontoView from './pages/HomePontoView';
import HistoricoView from './pages/HistoricoView';
import JustificativasView from './pages/JustificativasView';
import GestorDashboardView from './pages/GestorDashboardView';
import MinhaContaView from './pages/MinhaContaView';

const getInitialScreen = (user) => {
  if (!user) return 'login';
  return user.role === 'gestor' || user.role === 'admin' ? 'gestor' : 'home';
};

export default function App() {
  const [user, setUser] = useState(() => authService.getCurrentUser());
  const [currentScreen, setCurrentScreen] = useState(() => getInitialScreen(authService.getCurrentUser()));

  useEffect(() => {
    let cancelled = false;
    const token = localStorage.getItem('pontoazul_token');

    if (token) {
      authService.me()
        .then((data) => {
          if (!cancelled && data?.user) {
            setUser(data.user);
          }
        })
        .catch(() => {
          // O interceptor 401 dispara o evento pontoazul:unauthorized
        });
    }

    const handleUnauthorized = () => {
      setUser(null);
      setCurrentScreen('login');
    };

    window.addEventListener('pontoazul:unauthorized', handleUnauthorized);
    return () => {
      cancelled = true;
      window.removeEventListener('pontoazul:unauthorized', handleUnauthorized);
    };
  }, []);

  const handleLoginSuccess = (loggedUser) => {
    setUser(loggedUser);
    setCurrentScreen(getInitialScreen(loggedUser));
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

  const isGestorOrAdmin = user.role === 'gestor' || user.role === 'admin';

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
        return isGestorOrAdmin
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
