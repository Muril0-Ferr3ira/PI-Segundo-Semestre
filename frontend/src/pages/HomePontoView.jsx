import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  MapPin,
  FileText,
  Calendar,
  ShieldCheck,
  Check,
  ArrowRight,
  Navigation,
  Receipt,
} from 'lucide-react';
import { pontoService, justificativaService } from '../services/api';
import FacialScannerModal from '../components/FacialScannerModal';
import JustificativaModal from '../components/JustificativaModal';
import ComprovanteModal from '../components/ComprovanteModal';

function calcularHaversineMetros(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function formatarCargaMinutos(minutos) {
  const total = Number(minutos || 480);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}min`;
}

export default function HomePontoView({ user, onNavigate }) {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pontoData, setPontoData] = useState(null);
  const [currentTime, setCurrentTime] = useState('');
  const [currentDate, setCurrentDate] = useState('');

  const [gpsMode, setGpsMode] = useState('simulado_dentro'); // 'simulado_dentro' | 'simulado_fora' | 'real'
  const [realCoords, setRealCoords] = useState(null);
  const [gpsStatusMsg, setGpsStatusMsg] = useState('');

  const [showScanner, setShowScanner] = useState(false);
  const [showJustificativa, setShowJustificativa] = useState(false);
  const [comprovantePontoId, setComprovantePontoId] = useState(null);
  const [pontoRecente, setPontoRecente] = useState(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState('');
  const [feedbackError, setFeedbackError] = useState('');

  const reloadDadosPonto = useCallback(async () => {
    const data = await pontoService.getHoje();
    setPontoData(data);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const data = await pontoService.getHoje();
        if (!cancelled) {
          setPontoData(data);
        }
      } catch (err) {
        if (!cancelled) {
          setFeedbackError(err.response?.data?.detail || 'Erro ao carregar dados do ponto.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    init();

    const updateClock = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setCurrentDate(now.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }));
    };

    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const empresa = pontoData?.empresa || {
    nome: 'ACME Matriz',
    local_trabalho: 'Sede Central',
    latitude: -23.55052,
    longitude: -46.633308,
    raio_permitido: 150,
  };
  const jornada = pontoData?.jornada || {};
  const timeline = jornada?.timeline || {};
  const cargaDiaria = pontoData?.funcionario?.carga_horaria_diaria || user?.funcionario?.carga_horaria_diaria || 480;

  const distanciaReal =
    gpsMode === 'real' && realCoords
      ? calcularHaversineMetros(realCoords.latitude, realCoords.longitude, empresa.latitude, empresa.longitude)
      : null;

  const isInRange =
    gpsMode === 'simulado_dentro'
      ? true
      : gpsMode === 'simulado_fora'
        ? false
        : distanciaReal !== null
          ? distanciaReal <= empresa.raio_permitido
          : true;

  const handleSelectRealGps = () => {
    setFeedbackError('');
    setGpsMode('real');
    if (!navigator.geolocation) {
      setGpsStatusMsg('Geolocalização não suportada neste navegador.');
      return;
    }
    setGpsStatusMsg('Obtendo posição GPS do dispositivo...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setRealCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        setGpsStatusMsg('');
      },
      () => {
        setRealCoords(null);
        setGpsStatusMsg('Permissão de GPS negada ou indisponível. Usando simulação dentro do raio.');
        setGpsMode('simulado_dentro');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleConfirmarBiometria = async (fotoBase64) => {
    setFeedbackError('');
    setFeedbackSuccess('');

    try {
      setSubmitting(true);
      let coords;
      if (gpsMode === 'real' && realCoords) {
        coords = realCoords;
      } else if (gpsMode === 'simulado_fora') {
        coords = {
          latitude: Number(empresa.latitude) - 0.016,
          longitude: Number(empresa.longitude) - 0.016,
        };
      } else {
        coords = {
          latitude: Number(empresa.latitude),
          longitude: Number(empresa.longitude),
        };
      }

      const res = await pontoService.registrar({
        latitude: coords.latitude,
        longitude: coords.longitude,
        foto_base64: fotoBase64 || undefined,
        face_descriptor: Array(16).fill(0.05),
      });

      setShowScanner(false);
      setPontoRecente(res.ponto);
      setFeedbackSuccess(res.message || 'Ponto registrado com sucesso!');
      await reloadDadosPonto();
    } catch (err) {
      setShowScanner(false);
      const data = err.response?.data;
      if (data?.status === 'fora_do_raio') {
        setGpsMode('simulado_fora');
        setPontoRecente(data.ponto);
        setFeedbackError(data.message || 'Ponto registrado fora do raio permitido. Envie uma justificativa.');
        await reloadDadosPonto();
      } else {
        setFeedbackError(data?.detail || data?.message || 'Não foi possível registrar o ponto.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleEnviarJustificativa = async (dados) => {
    try {
      setSubmitting(true);
      setFeedbackError('');
      await justificativaService.enviar(dados);
      setShowJustificativa(false);
      setFeedbackSuccess('Justificativa enviada ao gestor com sucesso!');
      await reloadDadosPonto();
    } catch (err) {
      setFeedbackError(err.response?.data?.detail || err.message || 'Erro ao enviar justificativa.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="home-ponto-layout">
      {feedbackSuccess && (
        <div className="alert-success-banner">
          <CheckCircle2 size={16} />
          <span>{feedbackSuccess}</span>
          {pontoRecente?.id && (
            <button
              type="button"
              className="btn-banner-comprovante"
              onClick={() => setComprovantePontoId(pontoRecente.id)}
            >
              <Receipt size={13} />
              <span>Ver Comprovante (NSR)</span>
            </button>
          )}
          <button
            type="button"
            className="btn-banner-close"
            onClick={() => setFeedbackSuccess('')}
          >
            Fechar
          </button>
        </div>
      )}

      {feedbackError && (
        <div className="alert-error-box" style={{ marginBottom: 16, justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={16} style={{ flexShrink: 0 }} />
            <span>{feedbackError}</span>
          </div>
          <button type="button" className="btn-banner-close" onClick={() => setFeedbackError('')}>
            Fechar
          </button>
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
                {gpsMode === 'real' && realCoords
                  ? `GPS real: ${distanciaReal}m da sede (Raio ${empresa.raio_permitido}m)`
                  : isInRange
                    ? `${empresa.local_trabalho || 'Sede Central'} (Raio ${empresa.raio_permitido}m)`
                    : 'Distância simulada: ~2,4 km da sede cadastrada.'}
              </span>
            </div>
            <span className={`location-tag ${isInRange ? 'tag-in' : 'tag-out'}`}>
              {isInRange ? '● No Raio' : '● Fora'}
            </span>
          </div>

          <div className="gps-simulation-toggle">
            <span className="simulation-label">ORIGEM DA LOCALIZAÇÃO (GPS):</span>
            <div className="simulation-btn-group">
              <button
                type="button"
                className={`gps-btn ${gpsMode === 'simulado_dentro' ? 'active' : ''}`}
                onClick={() => { setGpsMode('simulado_dentro'); setGpsStatusMsg(''); }}
              >
                <MapPin size={13} style={{ marginRight: 4 }} />
                <span>Na Empresa</span>
              </button>
              <button
                type="button"
                className={`gps-btn alert ${gpsMode === 'simulado_fora' ? 'active' : ''}`}
                onClick={() => { setGpsMode('simulado_fora'); setGpsStatusMsg(''); }}
              >
                <AlertTriangle size={13} style={{ marginRight: 4 }} />
                <span>Fora da Empresa</span>
              </button>
              <button
                type="button"
                className={`gps-btn ${gpsMode === 'real' ? 'active' : ''}`}
                onClick={handleSelectRealGps}
              >
                <Navigation size={13} style={{ marginRight: 4 }} />
                <span>GPS Real</span>
              </button>
            </div>
            {gpsStatusMsg && <span className="gps-status-hint">{gpsStatusMsg}</span>}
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
                onClick={() => setShowScanner(true)}
                disabled={loading || submitting || jornada?.completa}
                title={jornada?.completa ? 'Todas as 4 batidas do dia já foram registradas' : 'Toque para validar seu rosto e registrar o ponto'}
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
                    {jornada?.completa
                      ? 'Jornada Completa'
                      : `Registrar ${jornada?.proxima_etapa?.replace('_', ' ')?.toUpperCase() || 'PONTO'}`}
                  </span>
                  <span className="btn-label-sub">
                    {jornada?.completa ? '4 de 4 batidas concluídas' : 'Validação Facial Segura'}
                  </span>
                </div>
              </button>
            </div>
            <p className="biometric-helper-text">
              {jornada?.completa
                ? 'Jornada de hoje encerrada. Consulte seus comprovantes no Histórico.'
                : isInRange
                  ? 'Toque no leitor acima para capturar sua biometria facial'
                  : 'Fora do raio permitido. Será solicitada justificativa.'}
            </p>
          </div>
        </section>

        <section className="home-col-card home-col-journey">
          <div className="journey-card">
            <div className="journey-card-header">
              <div>
                <span className="journey-date-tag">HOJE · JORNADA PREVISTA {formatarCargaMinutos(cargaDiaria).toUpperCase()}</span>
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
                      ? new Date(timeline.entrada.data_hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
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
                      ? new Date(timeline.inicio_intervalo.data_hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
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
                      ? new Date(timeline.fim_intervalo.data_hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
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
                      ? new Date(timeline.saida.data_hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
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
                <strong className="stat-value">{formatarCargaMinutos(cargaDiaria)}</strong>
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
          loading={submitting}
          onConfirm={handleConfirmarBiometria}
          onCancel={() => setShowScanner(false)}
        />
      )}

      {showJustificativa && (
        <JustificativaModal
          pontoId={pontoRecente?.id}
          loading={submitting}
          onClose={() => setShowJustificativa(false)}
          onSubmit={handleEnviarJustificativa}
        />
      )}

      {comprovantePontoId && (
        <ComprovanteModal
          pontoId={comprovantePontoId}
          onClose={() => setComprovantePontoId(null)}
        />
      )}
    </div>
  );
}
