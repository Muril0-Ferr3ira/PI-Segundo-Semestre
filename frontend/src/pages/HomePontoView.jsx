import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, MapPin, FileText, Calendar, ShieldCheck, Check, ArrowRight } from 'lucide-react';
import { pontoService, justificativaService } from '../services/api';
import FacialScannerModal from '../components/FacialScannerModal';
import JustificativaModal from '../components/JustificativaModal';

export default function HomePontoView({ user, onNavigate }) {
  const [loading, setLoading] = useState(true);
  const [pontoData, setPontoData] = useState(null);
  const [currentTime, setCurrentTime] = useState('');
  const [currentDate, setCurrentDate] = useState('');
  const [isInRange, setIsInRange] = useState(true);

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

    const updateClock = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setCurrentDate(now.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }));
    };

    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleBaterPonto = () => {
    setShowScanner(true);
  };

  const handleConfirmarBiometria = async () => {
    try {
      setLoading(true);
      const coords = isInRange
        ? { latitude: -23.550520, longitude: -46.633308 }
        : { latitude: -23.650000, longitude: -46.750000 };

      const res = await pontoService.registrar({
        latitude: coords.latitude,
        longitude: coords.longitude,
        foto_base64: 'foto_capturada_webcam',
        face_descriptor: Array(16).fill(0.05),
      });

      setShowScanner(false);
      setPontoRecente(res.ponto);
      setFeedbackSuccess(res.message || 'Ponto registrado com sucesso!');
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
      {feedbackSuccess && (
        <div className="alert-success-banner" onClick={() => setFeedbackSuccess(null)}>
          <CheckCircle2 size={16} />
          <span>{feedbackSuccess}</span>
          <span style={{ fontSize: '11px', opacity: 0.8, marginLeft: 'auto' }}>(clique para fechar)</span>
        </div>
      )}

      <div className="home-dashboard-grid">
        <section className="home-col-card home-col-punch">
          <div className="clock-banner">
            <span className="live-clock-badge">
              HORÁRIO DE BRASÍLIA · OLÁ, {user?.nome ? user.nome.split(' ')[0].toUpperCase() : 'COLABORADOR'}
            </span>
            <div className="live-clock-time">{currentTime || '--:--:--'}</div>
            <div className="live-clock-date">{currentDate || 'Carregando data...'}</div>
          </div>

          <div className={`location-status-card ${isInRange ? 'in-range' : 'out-range'}`}>
            <div className="location-icon">
              {isInRange ? <MapPin size={22} color="#059669" /> : <AlertTriangle size={22} color="#dc2626" />}
            </div>
            <div className="location-info">
              <strong>{isInRange ? 'Local de Trabalho Validado' : 'Atenção: Fora do Perímetro'}</strong>
              <span>
                {isInRange
                  ? `${empresa.local_trabalho || 'Sede Central'} (Raio ${empresa.raio_permitido}m)`
                  : 'Distância detectada: ~1,8 km da sede cadastrada.'}
              </span>
            </div>
            <span className={`location-tag ${isInRange ? 'tag-in' : 'tag-out'}`}>
              {isInRange ? '● No Raio' : '● Fora'}
            </span>
          </div>

          <div className="gps-simulation-toggle">
            <span className="simulation-label">SIMULAÇÃO DE GPS:</span>
            <div className="simulation-btn-group">
              <button
                type="button"
                className={`gps-btn ${isInRange ? 'active' : ''}`}
                onClick={() => setIsInRange(true)}
              >
                <MapPin size={13} style={{ marginRight: 4 }} />
                <span>Na Empresa (120m)</span>
              </button>
              <button
                type="button"
                className={`gps-btn alert ${!isInRange ? 'active' : ''}`}
                onClick={() => setIsInRange(false)}
              >
                <AlertTriangle size={13} style={{ marginRight: 4 }} />
                <span>Fora da Empresa (1.8km)</span>
              </button>
            </div>
          </div>

          {!isInRange && (
            <div className="out-of-range-banner">
              <p>Batidas fora do perímetro requerem justificativa e homologação do gestor.</p>
              <button
                type="button"
                className="btn-open-justificativa"
                onClick={() => setShowJustificativa(true)}
              >
                <FileText size={14} style={{ marginRight: 6 }} />
                <span>Justificar Ponto Fora da Localização</span>
              </button>
            </div>
          )}

          <div className="central-action-container">
            <div className={`biometric-radar-ring ${!isInRange ? 'alert-mode' : ''}`}>
              <button
                type="button"
                className={`btn-biometric-main ${!isInRange ? 'btn-alert-mode' : ''}`}
                onClick={handleBaterPonto}
                disabled={loading}
                title="Toque para validar seu rosto e registrar o ponto"
              >
                <div className="btn-inner-graphics">
                  <div className="biometric-icon-svg">
                    <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                      <path d="M4 8V6a2 2 0 0 1 2-2h2" />
                      <path d="M4 16v2a2 2 0 0 0 2 2h2" />
                      <path d="M16 4h2a2 2 0 0 1 2 2v2" />
                      <path d="M16 20h2a2 2 0 0 0 2-2v-2" />
                      <circle cx="9" cy="10" r="1" fill="currentColor" />
                      <circle cx="15" cy="10" r="1" fill="currentColor" />
                      <path d="M9.5 15c1 1 4 1 5 0" />
                    </svg>
                  </div>
                  <span className="btn-label-title">
                    {jornada?.completa ? 'Jornada Completa' : `Registrar ${jornada?.proxima_etapa?.replace('_', ' ')?.toUpperCase() || 'PONTO'}`}
                  </span>
                  <span className="btn-label-sub">Validação Facial Segura</span>
                </div>
              </button>
            </div>
            <p className="biometric-helper-text">
              {isInRange
                ? 'Toque no leitor acima para capturar sua biometria facial'
                : 'Fora do raio permitido. Será solicitada justificativa.'}
            </p>
          </div>
        </section>

        <section className="home-col-card home-col-journey">
          <div className="journey-card">
            <div className="journey-card-header">
              <div>
                <span className="journey-date-tag">HOJE · JORNADA PREVISTA 8H</span>
                <h3 className="journey-title">Progresso Diário</h3>
              </div>
              <span className={`status-badge-tag ${jornada?.completa ? 'completed' : 'ongoing'}`}>
                {jornada?.completa ? '● Jornada Completa' : '● Em Andamento'}
              </span>
            </div>

            <div className="journey-steps-list">
              <div className={`step-item ${timeline?.entrada ? 'done' : 'current'}`}>
                <div className="step-bullet">{timeline?.entrada ? <Check size={13} strokeWidth={3} /> : '1'}</div>
                <div className="step-content">
                  <strong>1ª Batida — Entrada</strong>
                  <span className="step-time-val">
                    {timeline?.entrada
                      ? new Date(timeline.entrada.data_hora).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : 'Aguardando registro'}
                  </span>
                </div>
                <span className={`step-tag ${timeline?.entrada ? 'success' : 'pending'}`}>
                  {timeline?.entrada ? 'Confirmado' : 'Aguardando'}
                </span>
              </div>

              <div className={`step-item ${timeline?.inicio_intervalo ? 'done' : (!timeline?.entrada ? 'disabled' : 'current')}`}>
                <div className="step-bullet">{timeline?.inicio_intervalo ? <Check size={13} strokeWidth={3} /> : '2'}</div>
                <div className="step-content">
                  <strong>2ª Batida — Saída Almoço</strong>
                  <span className="step-time-val">
                    {timeline?.inicio_intervalo
                      ? new Date(timeline.inicio_intervalo.data_hora).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : 'Pendente'}
                  </span>
                </div>
                <span className={`step-tag ${timeline?.inicio_intervalo ? 'success' : 'pending'}`}>
                  {timeline?.inicio_intervalo ? 'Confirmado' : 'Previsto 12:00'}
                </span>
              </div>

              <div className={`step-item ${timeline?.fim_intervalo ? 'done' : (!timeline?.inicio_intervalo ? 'disabled' : 'current')}`}>
                <div className="step-bullet">{timeline?.fim_intervalo ? <Check size={13} strokeWidth={3} /> : '3'}</div>
                <div className="step-content">
                  <strong>3ª Batida — Retorno Almoço</strong>
                  <span className="step-time-val">
                    {timeline?.fim_intervalo
                      ? new Date(timeline.fim_intervalo.data_hora).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : 'Pendente'}
                  </span>
                </div>
                <span className={`step-tag ${timeline?.fim_intervalo ? 'success' : 'pending'}`}>
                  {timeline?.fim_intervalo ? 'Confirmado' : 'Previsto 13:00'}
                </span>
              </div>

              <div className={`step-item ${timeline?.saida ? 'done' : (!timeline?.fim_intervalo ? 'disabled' : 'current')}`}>
                <div className="step-bullet">{timeline?.saida ? <Check size={13} strokeWidth={3} /> : '4'}</div>
                <div className="step-content">
                  <strong>4ª Batida — Fim de Expediente</strong>
                  <span className="step-time-val">
                    {timeline?.saida
                      ? new Date(timeline.saida.data_hora).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : 'Pendente'}
                  </span>
                </div>
                <span className={`step-tag ${timeline?.saida ? 'success' : 'pending'}`}>
                  {timeline?.saida ? 'Concluído' : 'Previsto 17:00'}
                </span>
              </div>
            </div>

            <div className="journey-summary-footer">
              <div className="summary-stat-box">
                <span className="stat-label">Total Trabalhado Hoje</span>
                <strong className="stat-value">{jornada?.total_horas_formatado || '00h 00min'}</strong>
              </div>
              <div className="summary-stat-box">
                <span className="stat-label">Carga Diária</span>
                <strong className="stat-value">08h 00min</strong>
              </div>
            </div>
          </div>

          <div className="quick-actions-card">
            <h4 className="quick-card-title">Ações Rápidas & Extrato</h4>
            <div className="quick-buttons-row">
              <button
                type="button"
                className="btn-quick-action"
                onClick={() => onNavigate('historico')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={14} />
                  <span>Ver Espelho de Ponto</span>
                </span>
                <ArrowRight size={14} className="arrow" />
              </button>
              <button
                type="button"
                className="btn-quick-action"
                onClick={() => onNavigate('justificativas')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <FileText size={14} />
                  <span>Minhas Justificativas</span>
                </span>
                <ArrowRight size={14} className="arrow" />
              </button>
            </div>
            <div className="compliance-note" style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
              <ShieldCheck size={15} style={{ flexShrink: 0, marginTop: 2, color: '#0e656d' }} />
              <span>Sistema homologado conforme os requisitos da Portaria MTE 671/2021. Registros invioláveis com assinatura criptográfica.</span>
            </div>
          </div>
        </section>
      </div>

      {showScanner && (
        <FacialScannerModal
          loading={loading}
          onConfirm={handleConfirmarBiometria}
          onCancel={() => setShowScanner(false)}
        />
      )}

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
