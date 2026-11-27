import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Check,
  Edit3,
  Hourglass,
  Calendar,
  X,
  Download,
  Printer,
  Receipt,
  ArrowRight,
} from 'lucide-react';
import { pontoService, ajusteService } from '../services/api';
import ComprovanteModal from '../components/ComprovanteModal';

function getCurrentMonthValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getMonthBounds(mesStr) {
  const [year, month] = mesStr.split('-').map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  return {
    data_inicio: `${mesStr}-01`,
    data_fim: `${mesStr}-${String(lastDay).padStart(2, '0')}`,
  };
}

function formatCompetenciaLabel(mesStr) {
  const [year, month] = mesStr.split('-').map(Number);
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
}

export default function HistoricoView({ onNavigate }) {
  const [mesSelecionado, setMesSelecionado] = useState(getCurrentMonthValue);
  const [bancoData, setBancoData] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [ajustes, setAjustes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [selectedPonto, setSelectedPonto] = useState(null);
  const [showAjusteModal, setShowAjusteModal] = useState(false);
  const [comprovantePontoId, setComprovantePontoId] = useState(null);
  const [novoHorario, setNovoHorario] = useState('');
  const [motivoAjuste, setMotivoAjuste] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState('');
  const [feedbackError, setFeedbackError] = useState('');

  const fetchMesData = useCallback(async (mes) => {
    const bounds = getMonthBounds(mes);
    const [bancoRes, histRes, ajustesRes] = await Promise.all([
      pontoService.getBancoHoras(mes),
      pontoService.getHistorico({ ...bounds, per_page: 50 }),
      ajusteService.listar(),
    ]);
    setBancoData(bancoRes);
    setHistorico(histRes.data || []);
    setAjustes(ajustesRes.data || []);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const bounds = getMonthBounds(mesSelecionado);
        const [bancoRes, histRes, ajustesRes] = await Promise.all([
          pontoService.getBancoHoras(mesSelecionado),
          pontoService.getHistorico({ ...bounds, per_page: 50 }),
          ajusteService.listar(),
        ]);
        if (!cancelled) {
          setBancoData(bancoRes);
          setHistorico(histRes.data || []);
          setAjustes(ajustesRes.data || []);
        }
      } catch (err) {
        if (!cancelled) {
          setFeedbackError(err.response?.data?.detail || 'Erro ao carregar histórico do período.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [mesSelecionado]);

  const handleOpenAjusteModal = (item) => {
    const dt = new Date(item.data_hora);
    const hh = String(dt.getHours()).padStart(2, '0');
    const mm = String(dt.getMinutes()).padStart(2, '0');
    setSelectedPonto(item);
    setNovoHorario(`${hh}:${mm}`);
    setMotivoAjuste('');
    setFeedbackError('');
    setShowAjusteModal(true);
  };

  const handleSolicitarAjuste = async (e) => {
    e.preventDefault();
    if (!selectedPonto || !novoHorario || !motivoAjuste) return;

    try {
      setSubmitting(true);
      setFeedbackError('');
      const dt = new Date(selectedPonto.data_hora);
      const dataBase = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      await ajusteService.solicitar({
        ponto_id: selectedPonto.id,
        novo_horario: `${dataBase} ${novoHorario}:00`,
        motivo: motivoAjuste.trim(),
      });
      setFeedbackSuccess('Solicitação de ajuste enviada ao gestor com sucesso!');
      setShowAjusteModal(false);
      setNovoHorario('');
      setMotivoAjuste('');
      await fetchMesData(mesSelecionado);
    } catch (err) {
      setFeedbackError(err.response?.data?.detail || err.message || 'Erro ao solicitar ajuste.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportarCsv = async () => {
    try {
      setFeedbackError('');
      const blob = await pontoService.exportarEspelhoCsv(mesSelecionado);
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `espelho-ponto-${mesSelecionado}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setFeedbackError(err.response?.data?.detail || 'Não foi possível exportar o espelho CSV.');
    }
  };

  const banco = bancoData?.banco_horas || {};

  return (
    <div className="historico-layout">
      <header className="view-sub-header">
        <button type="button" className="btn-back-nav" onClick={() => onNavigate('home')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <ArrowLeft size={14} />
          <span>Voltar para Início</span>
        </button>
        <div className="sub-header-titles-row">
          <div className="sub-header-titles">
            <span className="section-category-tag">FOLHA & FREQUÊNCIA</span>
            <h2>Espelho de Ponto & Banco de Horas</h2>
            <span className="competencia-tag" style={{ textTransform: 'capitalize' }}>
              Competência: {formatCompetenciaLabel(mesSelecionado)}
            </span>
          </div>

          <div className="historico-toolbar">
            <input
              type="month"
              aria-label="Mês de competência"
              className="month-picker-input"
              value={mesSelecionado}
              onChange={(e) => {
                if (e.target.value) {
                  setLoading(true);
                  setMesSelecionado(e.target.value);
                }
              }}
            />
            <button type="button" className="btn-toolbar-outline" onClick={handleExportarCsv}>
              <Download size={14} />
              <span>Exportar CSV</span>
            </button>
            <button type="button" className="btn-toolbar-outline" onClick={() => window.print()}>
              <Printer size={14} />
              <span>Imprimir</span>
            </button>
          </div>
        </div>
      </header>

      {feedbackSuccess && (
        <div className="alert-success-banner">
          <CheckCircle2 size={16} />
          <span>{feedbackSuccess}</span>
          <button type="button" className="btn-banner-close" onClick={() => setFeedbackSuccess('')}>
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

      <div className="banco-metric-grid">
        <div className="banco-metric-box highlight">
          <span className="metric-box-label">Saldo do Banco de Horas</span>
          <div className={`metric-box-value ${(banco.saldo_minutos ?? 0) >= 0 ? 'text-positive' : 'text-negative'}`}>
            {banco.saldo_formatado || '+00h 00min'}
          </div>
          <span className="metric-box-sub" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            {(banco.saldo_minutos ?? 0) >= 0 ? (
              <>
                <CheckCircle2 size={12} color="#059669" />
                <span>Saldo Positivo Acumulado</span>
              </>
            ) : (
              <>
                <AlertTriangle size={12} color="#dc2626" />
                <span>Débito a Compensar</span>
              </>
            )}
          </span>
        </div>

        <div className="banco-metric-box">
          <span className="metric-box-label">Horas Trabalhadas</span>
          <div className="metric-box-value">
            {Math.floor((banco.minutos_trabalhados || 0) / 60)}h {(banco.minutos_trabalhados || 0) % 60}m
          </div>
          <span className="metric-box-sub">Total computado no período</span>
        </div>

        <div className="banco-metric-box">
          <span className="metric-box-label">Horas Extras</span>
          <div className="metric-box-value text-positive">
            +{Math.floor((banco.minutos_extras || 0) / 60)}h {(banco.minutos_extras || 0) % 60}m
          </div>
          <span className="metric-box-sub">Crédito de horas</span>
        </div>

        <div className="banco-metric-box">
          <span className="metric-box-label">Horas Devidas</span>
          <div className="metric-box-value text-alert">
            -{Math.floor((banco.minutos_devidos || 0) / 60)}h {(banco.minutos_devidos || 0) % 60}m
          </div>
          <span className="metric-box-sub">Atrasos ou jornadas incompletas</span>
        </div>
      </div>

      <section className="historico-records-card">
        <div className="records-card-header">
          <div>
            <h3>Registros do Mês</h3>
            <p className="records-card-sub">Histórico completo de batidas validadas por geolocalização e biometria.</p>
          </div>
        </div>

        {loading ? (
          <div className="loading-state-box">
            <p>Carregando espelho de ponto eletrônico...</p>
          </div>
        ) : historico.length === 0 ? (
          <div className="empty-state-box">
            <p>Nenhum registro encontrado no período selecionado.</p>
          </div>
        ) : (
          <div className="ponto-records-container">
            <div className="records-desktop-table-wrap">
              <table className="records-table">
                <thead>
                  <tr>
                    <th>Data & Hora</th>
                    <th>Tipo de Registro</th>
                    <th>Localização / Distância</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {historico.map((item) => (
                    <tr key={item.id}>
                      <td className="cell-datetime">
                        <strong>
                          {new Date(item.data_hora).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                        </strong>
                        <span className="cell-time">
                          {new Date(item.data_hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </td>
                      <td className="cell-tipo">
                        <span className="tipo-badge">{item.tipo?.replace('_', ' ')?.toUpperCase()}</span>
                      </td>
                      <td className="cell-location">
                        {item.status === 'fora_do_raio' ? (
                          <span className="text-alert" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <AlertTriangle size={12} />
                            <span>
                              Fora do Perímetro ({item.distancia_calculada != null ? `${item.distancia_calculada}m` : 'além do raio'})
                            </span>
                          </span>
                        ) : (
                          <span className="text-positive" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <MapPin size={12} />
                            <span>
                              {item.distancia_calculada != null ? `${item.distancia_calculada}m da sede` : 'Validado'}
                            </span>
                          </span>
                        )}
                      </td>
                      <td className="cell-status">
                        <span className={`status-tag ${item.status}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          {item.status === 'valido' && <><Check size={11} strokeWidth={3} /> Válido</>}
                          {item.status === 'fora_do_raio' && <><AlertTriangle size={11} /> Fora do Raio</>}
                          {item.status === 'biometria_invalida' && <><AlertTriangle size={11} /> Biometria</>}
                          {item.status === 'ajustado' && <><Edit3 size={11} /> Ajustado</>}
                          {item.status === 'pendente' && <><Hourglass size={11} /> Em Análise</>}
                        </span>
                      </td>
                      <td className="cell-action" style={{ textAlign: 'right' }}>
                        <div className="record-row-actions">
                          <button
                            type="button"
                            className="btn-action-comprovante"
                            onClick={() => setComprovantePontoId(item.id)}
                            title="Comprovante Portaria 671"
                          >
                            <Receipt size={12} />
                            <span>Comprovante</span>
                          </button>
                          <button
                            type="button"
                            className="btn-action-ajustar"
                            onClick={() => handleOpenAjusteModal(item)}
                          >
                            Solicitar Ajuste
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="records-mobile-cards-list">
              {historico.map((item) => (
                <div key={item.id} className="ponto-record-mobile-card">
                  <div className="record-card-top">
                    <span className="record-tipo">{item.tipo?.replace('_', ' ')?.toUpperCase()}</span>
                    <span className={`status-tag ${item.status}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      {item.status === 'valido' && <><Check size={11} strokeWidth={3} /> Válido</>}
                      {item.status === 'fora_do_raio' && <><AlertTriangle size={11} /> Fora do Raio</>}
                      {item.status === 'biometria_invalida' && <><AlertTriangle size={11} /> Biometria</>}
                      {item.status === 'ajustado' && <><Edit3 size={11} /> Ajustado</>}
                      {item.status === 'pendente' && <><Hourglass size={11} /> Pendente</>}
                    </span>
                  </div>
                  <div className="record-card-mid">
                    <span className="record-data-hora" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Calendar size={12} />
                      <span>
                        {new Date(item.data_hora).toLocaleDateString('pt-BR')} às{' '}
                        {new Date(item.data_hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </span>
                  </div>
                  <div className="record-card-bottom" style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn-action-comprovante"
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => setComprovantePontoId(item.id)}
                    >
                      <Receipt size={12} />
                      <span>Comprovante</span>
                    </button>
                    <button
                      type="button"
                      className="btn-action-ajustar"
                      style={{ flex: 1 }}
                      onClick={() => handleOpenAjusteModal(item)}
                    >
                      Solicitar Ajuste
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {ajustes.length > 0 && (
        <section className="historico-records-card" style={{ marginTop: 20 }}>
          <div className="records-card-header">
            <div>
              <h3>Minhas Solicitações de Ajuste</h3>
              <p className="records-card-sub">Acompanhe o andamento das correções de horário enviadas ao gestor.</p>
            </div>
          </div>
          <div className="ajustes-list-grid">
            {ajustes.map((a) => (
              <div key={a.id} className="ajuste-status-card">
                <div className="ajuste-status-top">
                  <strong>{a.ponto?.tipo?.replace('_', ' ')?.toUpperCase() || 'BATIDA'}</strong>
                  <span className={`status-tag ${a.status}`}>{a.status}</span>
                </div>
                <div className="time-comparison-box">
                  <span className="time-old">
                    {new Date(a.horario_anterior).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                  </span>
                  <ArrowRight size={13} />
                  <span className="time-new">
                    {new Date(a.novo_horario).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="ajuste-motivo-text">"{a.motivo}"</p>
                {a.observacao_decisao && (
                  <p className="ajuste-decisao-obs">Retorno do gestor: {a.observacao_decisao}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {showAjusteModal && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <h3>Solicitar Ajuste de Ponto</h3>
              <button type="button" className="btn-close" onClick={() => setShowAjusteModal(false)}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSolicitarAjuste} className="modal-body-form">
              <div className="registro-alvo-box">
                <span className="label-alvo">Registro Selecionado:</span>
                <strong>
                  {selectedPonto?.tipo?.replace('_', ' ')?.toUpperCase()} em{' '}
                  {new Date(selectedPonto?.data_hora).toLocaleDateString('pt-BR')} às{' '}
                  {new Date(selectedPonto?.data_hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </strong>
              </div>
              <div className="form-group">
                <label>Horário Correto Desejado</label>
                <input
                  type="time"
                  value={novoHorario}
                  onChange={(e) => setNovoHorario(e.target.value)}
                  className="form-input"
                  required
                />
              </div>
              <div className="form-group">
                <label>Justificativa do Ajuste</label>
                <textarea
                  rows={3}
                  value={motivoAjuste}
                  onChange={(e) => setMotivoAjuste(e.target.value)}
                  placeholder="Ex: Esqueci de bater ao sair para o almoço (mínimo 5 caracteres)..."
                  className="form-textarea"
                  minLength={5}
                  required
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowAjusteModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Enviando...' : 'Enviar Solicitação ao Gestor'}
                </button>
              </div>
            </form>
          </div>
        </div>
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
