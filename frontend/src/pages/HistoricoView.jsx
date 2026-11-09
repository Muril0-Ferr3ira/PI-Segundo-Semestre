import React, { useState, useEffect } from 'react';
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
      {/* Header */}
      <header className="page-header">
        <button className="btn-back" onClick={() => onNavigate('home')}>← Voltar</button>
        <h2>Histórico & Espelho</h2>
      </header>

      {/* Card Banco de Horas */}
      <div className="banco-horas-card">
        <span className="card-tag">Banco de Horas Mensal</span>
        <div className="banco-balance">
          <span className={`balance-number ${banco.saldo_minutos >= 0 ? 'positive' : 'negative'}`}>
            {banco.saldo_formatado || '+00h 00min'}
          </span>
          <span className="balance-status">
            {banco.saldo_minutos >= 0 ? 'Saldo Positivo' : 'Horas Devidas'}
          </span>
        </div>
        <div className="banco-details-grid">
          <div className="banco-detail-col">
            <span className="detail-label">Trabalhadas</span>
            <strong>{Math.floor((banco.minutos_trabalhados || 0) / 60)}h {(banco.minutos_trabalhados || 0) % 60}m</strong>
          </div>
          <div className="banco-detail-col">
            <span className="detail-label">Horas Extras</span>
            <strong className="text-success">{Math.floor((banco.minutos_extras || 0) / 60)}h {(banco.minutos_extras || 0) % 60}m</strong>
          </div>
          <div className="banco-detail-col">
            <span className="detail-label">Em Débito</span>
            <strong className="text-danger">{Math.floor((banco.minutos_devidos || 0) / 60)}h {(banco.minutos_devidos || 0) % 60}m</strong>
          </div>
        </div>
      </div>

      {/* Lista de Registros */}
      <div className="timeline-section">
        <h3>Registros de Batida</h3>

        {loading ? (
          <p className="loading-text">Carregando espelho de ponto...</p>
        ) : historico.length === 0 ? (
          <p className="empty-text">Nenhum registro encontrado no período.</p>
        ) : (
          <div className="ponto-records-list">
            {historico.map((item) => (
              <div key={item.id} className="ponto-record-item">
                <div className="record-left">
                  <span className="record-tipo">{item.tipo.replace('_', ' ').toUpperCase()}</span>
                  <span className="record-data">
                    {new Date(item.data_hora).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às{' '}
                    {new Date(item.data_hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className="record-right">
                  <span className={`status-pill ${item.status}`}>
                    {item.status === 'valido' && '✓ Válido'}
                    {item.status === 'fora_do_raio' && '⚠️ Fora do Raio'}
                    {item.status === 'ajustado' && '✏️ Ajustado'}
                    {item.status === 'pendente' && '⏳ Pendente'}
                  </span>
                  <button
                    className="btn-link-ajuste"
                    onClick={() => {
                      setSelectedPonto(item);
                      setShowAjusteModal(true);
                    }}
                  >
                    Ajustar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal de Solicitação de Ajuste */}
      {showAjusteModal && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <h3>Solicitar Ajuste de Ponto</h3>
              <button className="btn-close" onClick={() => setShowAjusteModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSolicitarAjuste} className="ajuste-form">
              <p className="form-info-text">
                Registro selecionado: <strong>{selectedPonto?.tipo}</strong> ({new Date(selectedPonto?.data_hora).toLocaleString()})
              </p>
              <div className="form-group">
                <label>Novo Horário Correto</label>
                <input
                  type="datetime-local"
                  value={novoHorario}
                  onChange={(e) => setNovoHorario(e.target.value)}
                  className="form-input"
                  required
                />
              </div>
              <div className="form-group">
                <label>Motivo do Ajuste</label>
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
                  {loading ? 'Enviando...' : 'Solicitar Ajuste'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Barra de Navegação Inferior */}
      <nav className="bottom-nav-bar">
        <button className="nav-item" onClick={() => onNavigate('home')}>
          <span className="icon">🏠</span>
          <span className="label">Início</span>
        </button>
        <button className="nav-item active" onClick={() => onNavigate('historico')}>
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
    </div>
  );
}
