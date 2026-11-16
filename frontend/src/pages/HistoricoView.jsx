import React, { useState, useEffect } from 'react';
import { ArrowLeft, CheckCircle2, AlertTriangle, MapPin, Check, Edit3, Hourglass, Calendar, X } from 'lucide-react';
import { pontoService, ajusteService } from '../services/api';

export default function HistoricoView({ onNavigate }) {
  const [bancoData, setBancoData] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPonto, setSelectedPonto] = useState(null);
  const [showAjusteModal, setShowAjusteModal] = useState(false);
  const [novoHorario, setNovoHorario] = useState('');
  const [motivoAjuste, setMotivoAjuste] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [bancoRes, histRes] = await Promise.all([
          pontoService.getBancoHoras(),
          pontoService.getHistorico(),
        ]);
        setBancoData(bancoRes);
        setHistorico(histRes.data || []);
      } catch (err) {
        console.error('Erro ao carregar histórico:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSolicitarAjuste = async (e) => {
    e.preventDefault();
    if (!selectedPonto || !novoHorario || !motivoAjuste) return;

    try {
      setLoading(true);
      await ajusteService.solicitar({
        ponto_id: selectedPonto.id,
        novo_horario: novoHorario,
        motivo: motivoAjuste,
      });
      alert('Solicitação de ajuste enviada ao gestor com sucesso!');
      setShowAjusteModal(false);
      setNovoHorario('');
      setMotivoAjuste('');
    } catch (err) {
      alert('Erro: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const banco = bancoData?.banco_horas || {};

  return (
    <div className="historico-layout">
      {/* Top Header interno da página */}
      <header className="view-sub-header">
        <button type="button" className="btn-back-nav" onClick={() => onNavigate('home')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <ArrowLeft size={14} />
          <span>Voltar para Início</span>
        </button>
        <div className="sub-header-titles">
          <span className="section-category-tag">FOLHA & FREQUÊNCIA</span>
          <h2>Espelho de Ponto & Banco de Horas</h2>
          <span className="competencia-tag">Competência: Junho / 2026</span>
        </div>
      </header>

      {/* Grid de Métricas do Banco de Horas (Responsivo: 4 colunas em PC, 2x2 em mobile) */}
      <div className="banco-metric-grid">
        <div className="banco-metric-box highlight">
          <span className="metric-box-label">Saldo do Banco de Horas</span>
          <div className={`metric-box-value ${banco.saldo_minutos >= 0 ? 'text-positive' : 'text-negative'}`}>
            {banco.saldo_formatado || '+00h 00min'}
          </div>
          <span className="metric-box-sub" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            {banco.saldo_minutos >= 0 ? (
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
          <span className="metric-box-sub">Crédito de horas a 50%</span>
        </div>

        <div className="banco-metric-box">
          <span className="metric-box-label">Horas Devidas</span>
          <div className="metric-box-value text-alert">
            -{Math.floor((banco.minutos_devidos || 0) / 60)}h {(banco.minutos_devidos || 0) % 60}m
          </div>
          <span className="metric-box-sub">Atrasos ou saídas antecipadas</span>
        </div>
      </div>

      {/* Seção com a Lista / Tabela de Registros de Batida */}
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
            {/* Tabela Responsiva para Desktop */}
            <div className="records-desktop-table-wrap">
              <table className="records-table">
                <thead>
                  <tr>
                    <th>Data & Hora</th>
                    <th>Tipo de Registro</th>
                    <th>Localização / Raio</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Ação</th>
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
                            <span>Fora do Perímetro</span>
                          </span>
                        ) : (
                          <span className="text-positive" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <MapPin size={12} />
                            <span>ACME Matriz (Validado)</span>
                          </span>
                        )}
                      </td>
                      <td className="cell-status">
                        <span className={`status-tag ${item.status}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          {item.status === 'valido' && <><Check size={11} strokeWidth={3} /> Válido</>}
                          {item.status === 'fora_do_raio' && <><AlertTriangle size={11} /> Fora do Raio</>}
                          {item.status === 'ajustado' && <><Edit3 size={11} /> Ajustado</>}
                          {item.status === 'pendente' && <><Hourglass size={11} /> Em Análise</>}
                        </span>
                      </td>
                      <td className="cell-action" style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-action-ajustar"
                          onClick={() => {
                            setSelectedPonto(item);
                            setShowAjusteModal(true);
                          }}
                        >
                          Solicitar Ajuste
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Visual em Cards para Mobile */}
            <div className="records-mobile-cards-list">
              {historico.map((item) => (
                <div key={item.id} className="ponto-record-mobile-card">
                  <div className="record-card-top">
                    <span className="record-tipo">{item.tipo?.replace('_', ' ')?.toUpperCase()}</span>
                    <span className={`status-tag ${item.status}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      {item.status === 'valido' && <><Check size={11} strokeWidth={3} /> Válido</>}
                      {item.status === 'fora_do_raio' && <><AlertTriangle size={11} /> Fora do Raio</>}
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
                  <div className="record-card-bottom">
                    <button
                      type="button"
                      className="btn-action-ajustar full"
                      onClick={() => {
                        setSelectedPonto(item);
                        setShowAjusteModal(true);
                      }}
                    >
                      Solicitar Ajuste deste Ponto
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Modal de Solicitação de Ajuste */}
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
                  placeholder="Ex: Esqueci de bater ao sair para o almoço..."
                  className="form-textarea"
                  required
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowAjusteModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Enviando...' : 'Enviar Solicitação ao Gestor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
