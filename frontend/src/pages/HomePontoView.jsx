import React, { useState, useEffect } from 'react';
import { pontoService, justificativaService } from '../services/api';
import FacialScannerModal from '../components/FacialScannerModal';
import JustificativaModal from '../components/JustificativaModal';

export default function HomePontoView({ user, onNavigate }) {
  const [loading, setLoading] = useState(true);
  const [pontoData, setPontoData] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
  const [currentDate, setCurrentDate] = useState(new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }));
  
  // Controle de simulação de geolocalização (No Raio vs Fora do Raio)
  const [isInRange, setIsInRange] = useState(true);
  
  // Modais
  const [showScanner, setShowScanner] = useState(false);
  const [showJustificativa, setShowJustificativa] = useState(false);
  const [pontoRecente, setPontoRecente] = useState(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState(null);

  const fetchDadosPonto = async () => {
    try {
      setLoading(true);
      const data = await pontoService.getHoje();
      setPontoData(data);
    } catch (err) {
      console.error('Erro ao buscar dados do ponto:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDadosPonto();

    const interval = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleBaterPonto = () => {
    setShowScanner(true);
  };

  const handleConfirmarBiometria = async () => {
    try {
      setLoading(true);
      // Coordenadas simuladas com base no estado selecionado
      const coords = isInRange
        ? { latitude: -23.550520, longitude: -46.633308 } // Matriz
        : { latitude: -23.650000, longitude: -46.750000 }; // 1.8km fora

      const res = await pontoService.registrar({
        latitude: coords.latitude,
        longitude: coords.longitude,
        foto_base64: 'foto_capturada_webcam',
        face_descriptor: Array(16).fill(0.05),
      });

      setShowScanner(false);
      setPontoRecente(res.ponto);
      setFeedbackSuccess(res.message);
      await fetchDadosPonto();
    } catch (err) {
      setShowScanner(false);
      if (err.response?.data?.status === 'fora_do_raio') {
        setIsInRange(false);
        setPontoRecente(err.response.data.ponto);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEnviarJustificativa = async (dados) => {
    try {
      setLoading(true);
      await justificativaService.enviar(dados);
      setShowJustificativa(false);
      setFeedbackSuccess('Justificativa enviada ao gestor com sucesso!');
      await fetchDadosPonto();
    } catch (err) {
      alert('Erro ao enviar justificativa: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const empresa = pontoData?.empresa || { nome: 'ACME Matriz', raio_permitido: 150 };
  const jornada = pontoData?.jornada || {};
  const timeline = jornada?.timeline || {};

  return (
    <div className="home-ponto-layout">
      {/* Top Header */}
      <header className="mobile-header">
        <div className="user-greeting">
          <span className="greeting-sub">Olá, {user?.nome?.split(' ')[0] || 'Marina'}</span>
          <h2 className="company-title">{empresa.nome}</h2>
        </div>
        <div className="user-avatar-badge">
          {user?.nome?.charAt(0) || 'M'}
        </div>
      </header>

      {/* Relógio Principal */}
      <div className="clock-banner">
        <span className="live-clock-time">{currentTime}</span>
        <span className="live-clock-date">{currentDate}</span>
      </div>

      {/* Seletor de Simulação GPS para Apresentação */}
      <div className="gps-simulation-toggle">
        <button
          className={`gps-btn ${isInRange ? 'active' : ''}`}
          onClick={() => setIsInRange(true)}
        >
          📍 No Raio (120m)
        </button>
        <button
          className={`gps-btn alert ${!isInRange ? 'active' : ''}`}
          onClick={() => setIsInRange(false)}
        >
          ⚠️ Fora do Raio (1.8 km)
        </button>
      </div>

      {/* Card de Localização */}
      <div className={`location-status-card ${isInRange ? 'in-range' : 'out-range'}`}>
        <div className="location-icon">
          {isInRange ? '📍' : '⚠️'}
        </div>
        <div className="location-info">
          <strong>{isInRange ? 'Local de Trabalho Validado' : 'Atenção: Fora do Perímetro'}</strong>
          <span>
            {isInRange
              ? `${empresa.local_trabalho || 'Sede Central'} (Raio ${empresa.raio_permitido}m)`
              : 'Você está a ~1,8 km de distância da sua sede cadastrada.'}
          </span>
        </div>
      </div>

      {/* Alerta Fora do Raio */}
      {!isInRange && (
        <div className="out-of-range-banner">
          <p>Seus registros externos necessitam de aprovação da liderança.</p>
          <button
            className="btn-open-justificativa"
            onClick={() => setShowJustificativa(true)}
          >
            Justificar ponto fora da localização
          </button>
        </div>
      )}

      {/* Mensagem Temporária de Sucesso */}
      {feedbackSuccess && (
        <div className="alert-success-banner" onClick={() => setFeedbackSuccess(null)}>
          ✓ {feedbackSuccess} (toque para fechar)
        </div>
      )}

      {/* Botão Central de Biometria */}
      <div className="central-action-container">
        <div className="biometric-radar-ring">
          <button
            className={`btn-biometric-main ${!isInRange ? 'btn-alert-mode' : ''}`}
            onClick={handleBaterPonto}
            disabled={loading}
          >
            <div className="btn-inner-graphics">
              <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 3H5a2 2 0 0 0-2 2v4m0 6v4a2 2 0 0 0 2 2h4m6 0h4a2 2 0 0 0 2-2v-4m0-6V5a2 2 0 0 0-2-2h-4" />
                <circle cx="12" cy="12" r="3" />
                <path d="M12 9v1m0 4v1" />
              </svg>
              <span className="btn-label-title">
                {jornada?.completa ? 'Jornada Completa' : `Registrar ${jornada?.proxima_etapa?.replace('_', ' ')?.toUpperCase() || 'PONTO'}`}
              </span>
              <span className="btn-label-sub">Reconhecimento Facial</span>
            </div>
          </button>
        </div>
      </div>

      {/* Stepper de Jornada Diária */}
      <div className="journey-card">
        <div className="journey-card-header">
          <h3>Jornada de Hoje</h3>
          <span className="hours-badge">{jornada?.total_horas_formatado || '00h 00min'}</span>
        </div>

        <div className="journey-steps-list">
          {/* Step 1: Entrada */}
          <div className={`step-item ${timeline?.entrada ? 'done' : 'current'}`}>
            <div className="step-bullet">{timeline?.entrada ? '✓' : '1'}</div>
            <div className="step-content">
              <strong>Entrada</strong>
              <span>{timeline?.entrada ? new Date(timeline.entrada.data_hora).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Pendente'}</span>
            </div>
            {timeline?.entrada && <span className="step-tag success">Confirmado</span>}
          </div>

          {/* Step 2: Início Intervalo */}
          <div className={`step-item ${timeline?.inicio_intervalo ? 'done' : (!timeline?.entrada ? 'disabled' : 'current')}`}>
            <div className="step-bullet">{timeline?.inicio_intervalo ? '✓' : '2'}</div>
            <div className="step-content">
              <strong>Saída Almoço</strong>
              <span>{timeline?.inicio_intervalo ? new Date(timeline.inicio_intervalo.data_hora).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Pendente'}</span>
            </div>
            {timeline?.inicio_intervalo && <span className="step-tag success">Confirmado</span>}
          </div>

          {/* Step 3: Fim Intervalo */}
          <div className={`step-item ${timeline?.fim_intervalo ? 'done' : (!timeline?.inicio_intervalo ? 'disabled' : 'current')}`}>
            <div className="step-bullet">{timeline?.fim_intervalo ? '✓' : '3'}</div>
            <div className="step-content">
              <strong>Retorno Almoço</strong>
              <span>{timeline?.fim_intervalo ? new Date(timeline.fim_intervalo.data_hora).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Pendente'}</span>
            </div>
            {timeline?.fim_intervalo && <span className="step-tag success">Confirmado</span>}
          </div>

          {/* Step 4: Saída */}
          <div className={`step-item ${timeline?.saida ? 'done' : (!timeline?.fim_intervalo ? 'disabled' : 'current')}`}>
            <div className="step-bullet">{timeline?.saida ? '✓' : '4'}</div>
            <div className="step-content">
              <strong>Fim de Expediente</strong>
              <span>{timeline?.saida ? new Date(timeline.saida.data_hora).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Pendente'}</span>
            </div>
            {timeline?.saida && <span className="step-tag success">Concluído</span>}
          </div>
        </div>
      </div>

      {/* Barra de Navegação Inferior (iOS Tab Bar) */}
      <nav className="bottom-nav-bar">
        <button className="nav-item active" onClick={() => onNavigate('home')}>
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
        <button className="nav-item" onClick={() => onNavigate('conta')}>
          <span className="icon">👤</span>
          <span className="label">Conta</span>
        </button>
      </nav>

      {/* Modal Scanner Facial */}
      {showScanner && (
        <FacialScannerModal
          loading={loading}
          onConfirm={handleConfirmarBiometria}
          onCancel={() => setShowScanner(false)}
        />
      )}

      {/* Modal Justificativa */}
      {showJustificativa && (
        <JustificativaModal
          pontoId={pontoRecente?.id}
          loading={loading}
          onClose={() => setShowJustificativa(false)}
          onSubmit={handleEnviarJustificativa}
        />
      )}
    </div>
  );
}
