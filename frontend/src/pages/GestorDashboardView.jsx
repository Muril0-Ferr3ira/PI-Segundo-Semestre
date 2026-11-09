import React, { useState, useEffect } from 'react';
import { gestorService, authService } from '../services/api';

export default function GestorDashboardView({ user, onLogout }) {
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);
  const [justificativas, setJustificativas] = useState([]);
  const [ajustes, setAjustes] = useState([]);
  const [funcionarios, setFuncionarios] = useState([]);
  const [activeTab, setActiveTab] = useState('justificativas'); // 'justificativas' | 'ajustes' | 'equipe'
  const [actionLoading, setActionLoading] = useState(false);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [dashRes, justRes, ajustRes, funcRes] = await Promise.all([
        gestorService.getDashboard(),
        gestorService.getJustificativas('pendente'),
        gestorService.getAjustes('pendente'),
        gestorService.getFuncionarios(),
      ]);
      setDashboard(dashRes);
      setJustificativas(justRes.data || []);
      setAjustes(ajustRes.data || []);
      setFuncionarios(funcRes || []);
    } catch (err) {
      console.error('Erro ao carregar dados do gestor:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleDecidirJustificativa = async (id, status) => {
    try {
      setActionLoading(true);
      await gestorService.decidirJustificativa(id, status, `Decisão do gestor: ${status}`);
      await loadAll();
    } catch (err) {
      alert('Erro ao processar decisão: ' + (err.response?.data?.detail || err.message));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDecidirAjuste = async (id, status) => {
    try {
      setActionLoading(true);
      await gestorService.decidirAjuste(id, status, `Decisão do gestor: ${status}`);
      await loadAll();
    } catch (err) {
      alert('Erro ao processar decisão: ' + (err.response?.data?.detail || err.message));
    } finally {
      setActionLoading(false);
    }
  };

  const resumo = dashboard?.resumo || {};

  return (
    <div className="gestor-dashboard-layout">
      {/* Top Bar Gestor */}
      <header className="gestor-header">
        <div>
          <span className="gestor-badge">Painel de Liderança & RH</span>
          <h2 className="gestor-title">Olá, {user?.nome || 'Carlos Eduardo'}</h2>
          <span className="gestor-dept">{dashboard?.departamento || 'Recursos Humanos'}</span>
        </div>
        <button className="btn-logout-small" onClick={onLogout}>
          Sair
        </button>
      </header>

      {/* Cards de Métricas em Tempo Real */}
      <div className="metrics-grid">
        <div className="metric-card">
          <span className="metric-label">Equipe Total</span>
          <strong className="metric-val">{resumo.total_equipe || 0}</strong>
          <span className="metric-sub">colaboradores</span>
        </div>
        <div className="metric-card success">
          <span className="metric-label">Pontos Hoje</span>
          <strong className="metric-val text-success">{resumo.pontos_hoje || 0}</strong>
          <span className="metric-sub">presentes</span>
        </div>
        <div className="metric-card warning">
          <span className="metric-label">Justificativas</span>
          <strong className="metric-val text-warning">{resumo.justificativas_pendentes || 0}</strong>
          <span className="metric-sub">aguardando</span>
        </div>
        <div className="metric-card alert">
          <span className="metric-label">Ajustes</span>
          <strong className="metric-val text-alert">{resumo.ajustes_pendentes || 0}</strong>
          <span className="metric-sub">pendentes</span>
        </div>
      </div>

      {/* Navegação de Abas do Gestor */}
      <div className="gestor-tabs">
        <button
          className={`g-tab-btn ${activeTab === 'justificativas' ? 'active' : ''}`}
          onClick={() => setActiveTab('justificativas')}
        >
          Justificativas ({justificativas.length})
        </button>
        <button
          className={`g-tab-btn ${activeTab === 'ajustes' ? 'active' : ''}`}
          onClick={() => setActiveTab('ajustes')}
        >
          Ajustes ({ajustes.length})
        </button>
        <button
          className={`g-tab-btn ${activeTab === 'equipe' ? 'active' : ''}`}
          onClick={() => setActiveTab('equipe')}
        >
          Equipe ({funcionarios.length})
        </button>
      </div>

      {/* Conteúdo da Aba */}
      <div className="gestor-tab-content">
        {loading ? (
          <p className="loading-text">Carregando dados da equipe...</p>
        ) : (
          <>
            {/* Aba 1: Justificativas Pendentes */}
            {activeTab === 'justificativas' && (
              <div className="pending-cards-list">
                {justificativas.length === 0 ? (
                  <div className="empty-box">
                    <p>🎉 Nenhuma justificativa pendente no momento!</p>
                  </div>
                ) : (
                  justificativas.map((j) => (
                    <div key={j.id} className="pending-review-card">
                      <div className="card-top">
                        <div className="colaborador-info">
                          <strong>{j.funcionario?.user?.name || 'Marina Silva'}</strong>
                          <span>{j.tipo}</span>
                        </div>
                        <span className="date-tag">
                          {new Date(j.data_envio).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <p className="justificativa-text">"{j.descricao}"</p>
                      {j.anexo && (
                        <div className="anexo-pill">
                          📎 Comprovante: {j.anexo}
                        </div>
                      )}
                      <div className="card-actions">
                        <button
                          className="btn-reject"
                          disabled={actionLoading}
                          onClick={() => handleDecidirJustificativa(j.id, 'rejeitada')}
                        >
                          ✕ Recusar
                        </button>
                        <button
                          className="btn-approve"
                          disabled={actionLoading}
                          onClick={() => handleDecidirJustificativa(j.id, 'aprovada')}
                        >
                          ✓ Aprovar Batida
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Aba 2: Solicitações de Ajuste */}
            {activeTab === 'ajustes' && (
              <div className="pending-cards-list">
                {ajustes.length === 0 ? (
                  <div className="empty-box">
                    <p>✓ Não há solicitações de alteração de horário pendentes.</p>
                  </div>
                ) : (
                  ajustes.map((a) => (
                    <div key={a.id} className="pending-review-card">
                      <div className="card-top">
                        <div className="colaborador-info">
                          <strong>{a.solicitante?.user?.name || 'Colaborador'}</strong>
                          <span>Ajuste de Horário</span>
                        </div>
                        <span className="date-tag">
                          {new Date(a.data_solicitacao).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <div className="time-comparison">
                        <span className="time-old">Anterior: {new Date(a.horario_anterior).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        <span className="arrow-right">→</span>
                        <span className="time-new">Novo: {new Date(a.novo_horario).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p className="justificativa-text">Motivo: "{a.motivo}"</p>
                      <div className="card-actions">
                        <button
                          className="btn-reject"
                          disabled={actionLoading}
                          onClick={() => handleDecidirAjuste(a.id, 'rejeitada')}
                        >
                          ✕ Recusar
                        </button>
                        <button
                          className="btn-approve"
                          disabled={actionLoading}
                          onClick={() => handleDecidirAjuste(a.id, 'aprovada')}
                        >
                          ✓ Homologar Ajuste
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Aba 3: Lista da Equipe */}
            {activeTab === 'equipe' && (
              <div className="team-list">
                {funcionarios.map((f) => (
                  <div key={f.id} className="team-member-item">
                    <div className="member-avatar">
                      {f.user?.name?.charAt(0) || 'F'}
                    </div>
                    <div className="member-meta">
                      <strong>{f.user?.name}</strong>
                      <span>{f.cargo} • Admissão: {f.data_admissao}</span>
                    </div>
                    <div className="member-status">
                      <span className="badge-active">Ativo</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
