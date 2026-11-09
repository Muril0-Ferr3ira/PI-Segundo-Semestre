import React, { useState, useEffect } from 'react';
import { authService } from './services/api';
import IPhoneFrame from './components/IPhoneFrame';
import LoginView from './pages/LoginView';
import HomePontoView from './pages/HomePontoView';
import HistoricoView from './pages/HistoricoView';
import JustificativasView from './pages/JustificativasView';
import GestorDashboardView from './pages/GestorDashboardView';
import MinhaContaView from './pages/MinhaContaView';

export default function App() {
  const [user, setUser] = useState(null);
  const [currentScreen, setCurrentScreen] = useState('home');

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
      // Login inicial automático como Marina para demonstração fluida
      authService.login('marina@acme.com.br', '123456')
        .then((data) => {
          setUser(data.user);
          setCurrentScreen('home');
        })
        .catch(() => {
          // Fallback para usuário de demonstração se a API ainda não estiver conectada
          const mockUser = {
            id: 1,
            nome: 'Marina Silva',
            email: 'marina@acme.com.br',
            role: 'funcionario',
            empresa: { nome: 'ACME Matriz', local_trabalho: 'Sede Central', raio_permitido: 150 },
            funcionario: { cargo: 'Analista de Produto Pleno', carga_horaria_diaria: 480 },
          };
          setUser(mockUser);
          setCurrentScreen('home');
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

  return (
    <div className="app-container">
      <main className="main-viewport">
        <div className="phone-view-container">
          <IPhoneFrame time="15:10">
            {!user || currentScreen === 'login' ? (
              <LoginView onLoginSuccess={handleLoginSuccess} />
            ) : currentScreen === 'gestor' || user?.role === 'gestor' ? (
              <GestorDashboardView user={user} onLogout={handleLogout} />
            ) : currentScreen === 'historico' ? (
              <HistoricoView onNavigate={setCurrentScreen} />
            ) : currentScreen === 'justificativas' ? (
              <JustificativasView onNavigate={setCurrentScreen} />
            ) : currentScreen === 'conta' ? (
              <MinhaContaView user={user} onLogout={handleLogout} onNavigate={setCurrentScreen} />
            ) : (
              <HomePontoView user={user} onNavigate={setCurrentScreen} />
            )}
          </IPhoneFrame>
        </div>
      </main>
    </div>
  );
}
