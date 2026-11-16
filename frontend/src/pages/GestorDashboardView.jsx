import React, { useState, useEffect } from 'react';
import { FileText, Clock, Users, CheckCircle2, MapPin, Paperclip, X, Check, ArrowRight, LogOut } from 'lucide-react';
import { gestorService } from '../services/api';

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
      {/* Top Header interno da página */}
      <header className="view-sub-header">
        <div className="sub-header-titles-row">
          <div>
            <span className="section-category-tag">PORTAL DO GESTOR & RH</span>
            <h2>Olá, {user?.nome || 'Carlos Eduardo'}</h2>
            <span className="competencia-tag">
              Departamento: {dashboard?.departamento || 'Recursos Humanos'} · ACME Matriz
            </span>
          </div>
          <button
            type="button"
            className="sidebar-logout-btn"
            style={{ width: 'auto', padding: '6px 14px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onClick={onLogout}
          >
            <LogOut size={13} />
            <span>Sair</span>
          </button>
        </div>
      </header>

      {/* Cards de Métricas em Tempo Real (4 colunas em PC, 2x2 em mobile) */}
      <div className="metrics-grid">
        <div className="metric-card">
          <span className="metric-label">Equipe Total</span>
          <strong className="metric-val">{resumo.total_equipe || 24}</strong>
          <span className="metric-sub">colaboradores sob gestão</span>
        </div>
        <div className="metric-card success">
          <span className="metric-label">Pontos Hoje</span>
          <strong className="metric-val text-success">{resumo.pontos_hoje || 22}</strong>
          <span className="metric-sub">presentes na jornada</span>
        </div>
        <div className="metric-card warning">
          <span className="metric-label">Justificativas Pendentes</span>
          <strong className="metric-val text-warning">{justificativas.length}</strong>
          <span className="metric-sub">aguardando homologação</span>
        </div>
        <div className="metric-card alert">
          <span className="metric-label">Ajustes Pendentes</span>
          <strong className="metric-val text-alert">{ajustes.length}</strong>
          <span className="metric-sub">alterações requeridas</span>
        </div>
      </div>

      {/* Navegação de Abas Internas do Gestor */}
      <div className="gestor-tabs-bar">
        <button
          type="button"
          className={`gestor-tab-btn ${activeTab === 'justificativas' ? 'active' : ''}`}
          onClick={() => setActiveTab('justificativas')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <FileText size={14} />
          <span>Justificativas Pendentes ({justificativas.length})</span>
        </button>
        <button
          type="button"
          className={`gestor-tab-btn ${activeTab === 'ajustes' ? 'active' : ''}`}
          onClick={() => setActiveTab('ajustes')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <Clock size={14} />
          <span>Ajustes de Ponto ({ajustes.length})</span>
        </button>
        <button
          type="button"
          className={`gestor-tab-btn ${activeTab === 'equipe' ? 'active' : ''}`}
          onClick={() => setActiveTab('equipe')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <Users size={14} />
          <span>Colaboradores da Equipe ({funcionarios.length || 24})</span>
        </button>
      </div>

      {/* Conteúdo da Aba */}
      <div className="gestor-tab-content-area">
        {loading ? (
          <div className="loading-state-box">
            <p>Carregando registros da equipe...</p>
          </div>
        ) : (
          <>
            {/* Aba 1: Justificativas Pendentes */}
            {activeTab === 'justificativas' && (
              <div className="pending-cards-grid">
                {justificativas.length === 0 ? (
                  <div className="empty-state-box full-width" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                    <CheckCircle2 size={18} color="#059669" />
                    <p style={{ margin: 0 }}>Nenhuma justificativa externa pendente de análise no momento!</p>
                  </div>
                ) : (
                  justificativas.map((j) => (
                    <div key={j.id} className="pending-review-card">
                      <div className="review-card-top">
                        <div className="colaborador-info">
                          <strong>{j.funcionario?.user?.name || 'Marina Silva'}</strong>
                          <span className="justificativa-type-tag" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <MapPin size={11} />
                            <span>{j.tipo}</span>
                          </span>
                        </div>
                        <span className="review-date-tag">
                          {new Date(j.data_envio).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <p className="justificativa-quote">"{j.descricao}"</p>
                      {j.anexo && (
                        <div className="anexo-box" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Paperclip size={11} />
                          <span>Comprovante: {j.anexo}</span>
                        </div>
                      )}
                      <div className="review-actions-bar">
                        <button
                          type="button"
                          className="btn-reject"
                          disabled={actionLoading}
                          onClick={() => handleDecidirJustificativa(j.id, 'rejeitada')}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <X size={12} />
                          <span>Recusar</span>
                        </button>
                        <button
                          type="button"
                          className="btn-approve"
                          disabled={actionLoading}
                          onClick={() => handleDecidirJustificativa(j.id, 'aprovada')}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <Check size={12} strokeWidth={3} />
                          <span>Aprovar Registro</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Aba 2: Solicitações de Ajuste */}
            {activeTab === 'ajustes' && (
              <div className="pending-cards-grid">
                {ajustes.length === 0 ? (
                  <div className="empty-state-box full-width" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                    <CheckCircle2 size={18} color="#059669" />
                    <p style={{ margin: 0 }}>Não há solicitações de alteração de horário pendentes.</p>
                  </div>
                ) : (
                  ajustes.map((a) => (
                    <div key={a.id} className="pending-review-card">
                      <div className="review-card-top">
                        <div className="colaborador-info">
                          <strong>{a.solicitante?.user?.name || 'Colaborador'}</strong>
                          <span className="justificativa-type-tag">Ajuste de Horário</span>
                        </div>
                        <span className="review-date-tag">
                          {new Date(a.data_solicitacao).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <div className="time-comparison-box">
                        <span className="time-old">
                          Anterior: {new Date(a.horario_anterior).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <ArrowRight size={13} className="arrow-right" />
                        <span className="time-new">
                          Solicitado: {new Date(a.novo_horario).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="justificativa-quote">Motivo: "{a.motivo}"</p>
                      <div className="review-actions-bar">
                        <button
                          type="button"
                          className="btn-reject"
                          disabled={actionLoading}
                          onClick={() => handleDecidirAjuste(a.id, 'rejeitada')}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <X size={12} />
                          <span>Recusar</span>
                        </button>
                        <button
                          type="button"
                          className="btn-approve"
                          disabled={actionLoading}
                          onClick={() => handleDecidirAjuste(a.id, 'aprovada')}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <Check size={12} strokeWidth={3} />
                          <span>Homologar Ajuste</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Aba 3: Lista da Equipe */}
            {activeTab === 'equipe' && (
              <div className="team-members-grid">
                {funcionarios.length === 0 ? (
                  <div className="empty-state-box full-width">
                    <p>Nenhum colaborador retornado pela API.</p>
                  </div>
                ) : (
                  funcionarios.map((f) => (
                    <div key={f.id} className="team-member-card">
                      <div className="member-avatar">
                        {f.user?.name?.charAt(0) || 'F'}
                      </div>
                      <div className="member-meta">
                        <strong>{f.user?.name}</strong>
                        <span>{f.cargo || 'Colaborador'}</span>
                        <span className="member-company">ACME Matriz · {f.data_admissao || '2025'}</span>
                      </div>
                      <div className="member-status">
                        <span className="badge-active">● Ativo</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
