import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Clock,
  Users,
  CheckCircle2,
  MapPin,
  Paperclip,
  X,
  Check,
  ArrowRight,
  LogOut,
  Building2,
  UserPlus,
  Edit3,
  Eye,
  AlertTriangle,
  Navigation,
} from 'lucide-react';
import { gestorService } from '../services/api';

const STATUS_FILTERS = [
  { id: 'pendente', label: 'Pendentes' },
  { id: 'aprovada', label: 'Aprovadas' },
  { id: 'rejeitada', label: 'Rejeitadas' },
  { id: 'todas', label: 'Todas' },
];

export default function GestorDashboardView({ user, onLogout }) {
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);
  const [justificativas, setJustificativas] = useState([]);
  const [ajustes, setAjustes] = useState([]);
  const [funcionarios, setFuncionarios] = useState([]);
  const [statusJustFiltro, setStatusJustFiltro] = useState('pendente');
  const [statusAjustFiltro, setStatusAjustFiltro] = useState('pendente');
  const [observacoes, setObservacoes] = useState({});

  const [activeTab, setActiveTab] = useState('justificativas'); // 'justificativas' | 'ajustes' | 'equipe' | 'empresa'
  const [actionLoading, setActionLoading] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState('');
  const [feedbackError, setFeedbackError] = useState('');

  // Modal Novo Colaborador / Editar Colaborador
  const [showFuncModal, setShowFuncModal] = useState(false);
  const [editingFunc, setEditingFunc] = useState(null);
  const [funcForm, setFuncForm] = useState({
    name: '',
    email: '',
    password: '',
    cargo: '',
    carga_horaria_diaria: 480,
    data_admissao: '',
    ativo: true,
  });

  // Modal Espelho de Colaborador
  const [espelhoModalData, setEspelhoModalData] = useState(null);
  const [espelhoLoading, setEspelhoLoading] = useState(false);

  // Formulário Empresa & Geofencing
  const [empresaForm, setEmpresaForm] = useState({
    nome: '',
    local_trabalho: '',
    latitude: '',
    longitude: '',
    raio_permitido: 150,
  });

  const reloadAll = useCallback(async (justStatus = statusJustFiltro, ajustStatus = statusAjustFiltro) => {
    const [dashRes, justRes, ajustRes, funcRes, empRes] = await Promise.all([
      gestorService.getDashboard(),
      gestorService.getJustificativas(justStatus),
      gestorService.getAjustes(ajustStatus),
      gestorService.getFuncionarios(),
      gestorService.getEmpresa(),
    ]);
    setDashboard(dashRes);
    setJustificativas(justRes.data || []);
    setAjustes(ajustRes.data || []);
    setFuncionarios(funcRes || []);
    if (empRes?.empresa) {
      setEmpresaForm({
        nome: empRes.empresa.nome || '',
        local_trabalho: empRes.empresa.local_trabalho || '',
        latitude: empRes.empresa.latitude ?? '',
        longitude: empRes.empresa.longitude ?? '',
        raio_permitido: empRes.empresa.raio_permitido ?? 150,
      });
    }
  }, [statusJustFiltro, statusAjustFiltro]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [dashRes, justRes, ajustRes, funcRes, empRes] = await Promise.all([
          gestorService.getDashboard(),
          gestorService.getJustificativas(statusJustFiltro),
          gestorService.getAjustes(statusAjustFiltro),
          gestorService.getFuncionarios(),
          gestorService.getEmpresa(),
        ]);
        if (!cancelled) {
          setDashboard(dashRes);
          setJustificativas(justRes.data || []);
          setAjustes(ajustRes.data || []);
          setFuncionarios(funcRes || []);
          if (empRes?.empresa) {
            setEmpresaForm({
              nome: empRes.empresa.nome || '',
              local_trabalho: empRes.empresa.local_trabalho || '',
              latitude: empRes.empresa.latitude ?? '',
              longitude: empRes.empresa.longitude ?? '',
              raio_permitido: empRes.empresa.raio_permitido ?? 150,
            });
          }
        }
      } catch (err) {
        if (!cancelled) {
          setFeedbackError(err.response?.data?.detail || 'Erro ao carregar painel do gestor.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [statusJustFiltro, statusAjustFiltro]);

  const handleDecidirJustificativa = async (id, status) => {
    try {
      setActionLoading(true);
      setFeedbackError('');
      const obs = observacoes[`just_${id}`] || '';
      await gestorService.decidirJustificativa(id, status, obs);
      setFeedbackSuccess(`Justificativa ${status} com sucesso.`);
      await reloadAll();
    } catch (err) {
      setFeedbackError(err.response?.data?.detail || err.message || 'Erro ao processar decisão.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDecidirAjuste = async (id, status) => {
    try {
      setActionLoading(true);
      setFeedbackError('');
      const obs = observacoes[`ajuste_${id}`] || '';
      await gestorService.decidirAjuste(id, status, obs);
      setFeedbackSuccess(`Ajuste ${status} com sucesso.`);
      await reloadAll();
    } catch (err) {
      setFeedbackError(err.response?.data?.detail || err.message || 'Erro ao processar decisão.');
    } finally {
      setActionLoading(false);
    }
  };

  const openNovoColaborador = () => {
    setEditingFunc(null);
    setFuncForm({
      name: '',
      email: '',
      password: '',
      cargo: '',
      carga_horaria_diaria: 480,
      data_admissao: new Date().toISOString().slice(0, 10),
      ativo: true,
    });
    setShowFuncModal(true);
  };

  const openEditarColaborador = (func) => {
    setEditingFunc(func);
    setFuncForm({
      name: func.user?.name || '',
      email: func.user?.email || '',
      password: '',
      cargo: func.cargo || '',
      carga_horaria_diaria: func.carga_horaria_diaria || 480,
      data_admissao: func.data_admissao ? String(func.data_admissao).slice(0, 10) : '',
      ativo: func.user?.ativo ?? true,
    });
    setShowFuncModal(true);
  };

  const handleSalvarColaborador = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      setFeedbackError('');
      if (editingFunc) {
        await gestorService.atualizarFuncionario(editingFunc.id, {
          name: funcForm.name,
          cargo: funcForm.cargo,
          carga_horaria_diaria: Number(funcForm.carga_horaria_diaria),
          ativo: Boolean(funcForm.ativo),
        });
        setFeedbackSuccess('Colaborador atualizado com sucesso.');
      } else {
        await gestorService.criarFuncionario({
          name: funcForm.name,
          email: funcForm.email,
          password: funcForm.password,
          cargo: funcForm.cargo,
          carga_horaria_diaria: Number(funcForm.carga_horaria_diaria),
          data_admissao: funcForm.data_admissao,
        });
        setFeedbackSuccess('Novo colaborador cadastrado com sucesso.');
      }
      setShowFuncModal(false);
      await reloadAll();
    } catch (err) {
      const firstValidation = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat()[0]
        : null;
      setFeedbackError(firstValidation || err.response?.data?.detail || 'Erro ao salvar colaborador.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerEspelho = async (func) => {
    try {
      setEspelhoLoading(true);
      setFeedbackError('');
      const res = await gestorService.getEspelhoFuncionario(func.id);
      setEspelhoModalData(res);
    } catch (err) {
      setFeedbackError(err.response?.data?.detail || 'Erro ao consultar espelho do colaborador.');
    } finally {
      setEspelhoLoading(false);
    }
  };

  const handleSalvarEmpresa = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      setFeedbackError('');
      await gestorService.atualizarEmpresa({
        nome: empresaForm.nome,
        local_trabalho: empresaForm.local_trabalho,
        latitude: Number(empresaForm.latitude),
        longitude: Number(empresaForm.longitude),
        raio_permitido: Number(empresaForm.raio_permitido),
      });
      setFeedbackSuccess('Configurações de empresa e geofencing atualizadas.');
      await reloadAll();
    } catch (err) {
      setFeedbackError(err.response?.data?.detail || 'Erro ao atualizar empresa.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUsarMinhaLocalizacao = () => {
    if (!navigator.geolocation) {
      setFeedbackError('Geolocalização não suportada neste navegador.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setEmpresaForm((prev) => ({
          ...prev,
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        }));
      },
      () => {
        setFeedbackError('Não foi possível obter a localização atual.');
      }
    );
  };

  const resumo = dashboard?.resumo || {};
  const empresaNome = dashboard?.empresa?.nome || user?.empresa?.nome || 'Empresa';

  return (
    <div className="gestor-dashboard-layout">
      <header className="view-sub-header">
        <div className="sub-header-titles-row">
          <div>
            <span className="section-category-tag">PORTAL DO GESTOR & RH</span>
            <h2>Olá, {user?.nome || 'Gestor'}</h2>
            <span className="competencia-tag">
              Departamento: {dashboard?.departamento || 'Recursos Humanos'} · {empresaNome}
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

      <div className="metrics-grid">
        <div className="metric-card">
          <span className="metric-label">Equipe Total</span>
          <strong className="metric-val">{resumo.total_equipe ?? 0}</strong>
          <span className="metric-sub">colaboradores sob gestão</span>
        </div>
        <div className="metric-card success">
          <span className="metric-label">Pontos Hoje</span>
          <strong className="metric-val text-success">{resumo.pontos_hoje ?? 0}</strong>
          <span className="metric-sub">presentes na jornada</span>
        </div>
        <div className="metric-card warning">
          <span className="metric-label">Justificativas Pendentes</span>
          <strong className="metric-val text-warning">{resumo.justificativas_pendentes ?? 0}</strong>
          <span className="metric-sub">aguardando homologação</span>
        </div>
        <div className="metric-card alert">
          <span className="metric-label">Ajustes Pendentes</span>
          <strong className="metric-val text-alert">{resumo.ajustes_pendentes ?? 0}</strong>
          <span className="metric-sub">alterações requeridas</span>
        </div>
      </div>

      <div className="gestor-tabs-bar">
        <button
          type="button"
          className={`gestor-tab-btn ${activeTab === 'justificativas' ? 'active' : ''}`}
          onClick={() => setActiveTab('justificativas')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <FileText size={14} />
          <span>Justificativas ({resumo.justificativas_pendentes ?? justificativas.length})</span>
        </button>
        <button
          type="button"
          className={`gestor-tab-btn ${activeTab === 'ajustes' ? 'active' : ''}`}
          onClick={() => setActiveTab('ajustes')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <Clock size={14} />
          <span>Ajustes de Ponto ({resumo.ajustes_pendentes ?? ajustes.length})</span>
        </button>
        <button
          type="button"
          className={`gestor-tab-btn ${activeTab === 'equipe' ? 'active' : ''}`}
          onClick={() => setActiveTab('equipe')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <Users size={14} />
          <span>Equipe ({funcionarios.length})</span>
        </button>
        <button
          type="button"
          className={`gestor-tab-btn ${activeTab === 'empresa' ? 'active' : ''}`}
          onClick={() => setActiveTab('empresa')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <Building2 size={14} />
          <span>Empresa & Geofencing</span>
        </button>
      </div>

      <div className="gestor-tab-content-area">
        {loading ? (
          <div className="loading-state-box">
            <p>Carregando registros da equipe...</p>
          </div>
        ) : (
          <>
            {activeTab === 'justificativas' && (
              <div>
                <div className="filter-pills-row">
                  {STATUS_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`filter-pill-btn ${statusJustFiltro === f.id ? 'active' : ''}`}
                      onClick={() => setStatusJustFiltro(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="pending-cards-grid">
                  {justificativas.length === 0 ? (
                    <div className="empty-state-box full-width" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                      <CheckCircle2 size={18} color="#059669" />
                      <p style={{ margin: 0 }}>Nenhuma justificativa encontrada neste filtro.</p>
                    </div>
                  ) : (
                    justificativas.map((j) => (
                      <div key={j.id} className="pending-review-card">
                        <div className="review-card-top">
                          <div className="colaborador-info">
                            <strong>{j.funcionario?.user?.name || 'Colaborador'}</strong>
                            <span className="justificativa-type-tag" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <MapPin size={11} />
                              <span>{j.tipo}</span>
                            </span>
                          </div>
                          <span className={`status-tag ${j.status}`}>{j.status}</span>
                        </div>
                        <p className="justificativa-quote">"{j.descricao}"</p>
                        {j.anexo && (
                          <div className="anexo-box" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Paperclip size={11} />
                            <span>Comprovante: {j.anexo}</span>
                          </div>
                        )}
                        {j.status === 'pendente' ? (
                          <>
                            <input
                              type="text"
                              className="form-input review-obs-input"
                              placeholder="Observação opcional do gestor..."
                              value={observacoes[`just_${j.id}`] || ''}
                              onChange={(e) => setObservacoes((prev) => ({ ...prev, [`just_${j.id}`]: e.target.value }))}
                            />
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
                          </>
                        ) : (
                          j.observacao_gestor && (
                            <p className="ajuste-decisao-obs">Observação: {j.observacao_gestor}</p>
                          )
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === 'ajustes' && (
              <div>
                <div className="filter-pills-row">
                  {STATUS_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`filter-pill-btn ${statusAjustFiltro === f.id ? 'active' : ''}`}
                      onClick={() => setStatusAjustFiltro(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="pending-cards-grid">
                  {ajustes.length === 0 ? (
                    <div className="empty-state-box full-width" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                      <CheckCircle2 size={18} color="#059669" />
                      <p style={{ margin: 0 }}>Nenhuma solicitação de ajuste encontrada neste filtro.</p>
                    </div>
                  ) : (
                    ajustes.map((a) => (
                      <div key={a.id} className="pending-review-card">
                        <div className="review-card-top">
                          <div className="colaborador-info">
                            <strong>{a.solicitante?.user?.name || 'Colaborador'}</strong>
                            <span className="justificativa-type-tag">Ajuste de Horário</span>
                          </div>
                          <span className={`status-tag ${a.status}`}>{a.status}</span>
                        </div>
                        <div className="time-comparison-box">
                          <span className="time-old">
                            Anterior: {new Date(a.horario_anterior).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <ArrowRight size={13} className="arrow-right" />
                          <span className="time-new">
                            Solicitado: {new Date(a.novo_horario).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="justificativa-quote">Motivo: "{a.motivo}"</p>
                        {a.status === 'pendente' ? (
                          <>
                            <input
                              type="text"
                              className="form-input review-obs-input"
                              placeholder="Observação opcional da homologação..."
                              value={observacoes[`ajuste_${a.id}`] || ''}
                              onChange={(e) => setObservacoes((prev) => ({ ...prev, [`ajuste_${a.id}`]: e.target.value }))}
                            />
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
                          </>
                        ) : (
                          a.observacao_decisao && (
                            <p className="ajuste-decisao-obs">Observação: {a.observacao_decisao}</p>
                          )
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === 'equipe' && (
              <div>
                <div className="equipe-toolbar">
                  <span className="records-card-sub">Gerencie colaboradores, carga horária e consulte espelhos individuais.</span>
                  <button
                    type="button"
                    className="btn-create-justificativa"
                    onClick={openNovoColaborador}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    <UserPlus size={15} />
                    <span>Novo Colaborador</span>
                  </button>
                </div>

                <div className="team-members-grid">
                  {funcionarios.length === 0 ? (
                    <div className="empty-state-box full-width">
                      <p>Nenhum colaborador cadastrado.</p>
                    </div>
                  ) : (
                    funcionarios.map((f) => {
                      const saldoMin = f.banco_horas?.[0]?.saldo_minutos ?? 0;
                      const saldoFmt = `${saldoMin < 0 ? '-' : '+'}${Math.floor(Math.abs(saldoMin) / 60)}h ${Math.abs(saldoMin) % 60}m`;
                      return (
                        <div key={f.id} className="team-member-card expanded">
                          <div className="team-member-top">
                            <div className="member-avatar">
                              {f.user?.name?.charAt(0) || 'F'}
                            </div>
                            <div className="member-meta">
                              <strong>{f.user?.name}</strong>
                              <span>{f.cargo}</span>
                              <span className="member-company">
                                {f.carga_horaria_diaria / 60}h/dia · {f.pontos_hoje_count ?? 0} batidas hoje · Saldo {saldoFmt}
                              </span>
                            </div>
                            <div className="member-status">
                              <span className={f.user?.ativo ? 'badge-active' : 'badge-inactive'}>
                                ● {f.user?.ativo ? 'Ativo' : 'Inativo'}
                              </span>
                            </div>
                          </div>
                          <div className="team-member-actions">
                            <button
                              type="button"
                              className="btn-toolbar-outline"
                              onClick={() => handleVerEspelho(f)}
                              disabled={espelhoLoading}
                            >
                              <Eye size={13} />
                              <span>Ver Espelho</span>
                            </button>
                            <button
                              type="button"
                              className="btn-toolbar-outline"
                              onClick={() => openEditarColaborador(f)}
                            >
                              <Edit3 size={13} />
                              <span>Editar</span>
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {activeTab === 'empresa' && (
              <section className="historico-records-card">
                <div className="records-card-header">
                  <div>
                    <h3>Parâmetros da Empresa & Geofencing</h3>
                    <p className="records-card-sub">Configure as coordenadas da sede e o raio de tolerância aceito na batida de ponto.</p>
                  </div>
                </div>
                <form onSubmit={handleSalvarEmpresa} className="empresa-config-form">
                  <div className="empresa-form-grid">
                    <div className="form-group">
                      <label>Razão Social / Nome da Empresa</label>
                      <input
                        type="text"
                        className="form-input"
                        value={empresaForm.nome}
                        onChange={(e) => setEmpresaForm((p) => ({ ...p, nome: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Local de Trabalho / Endereço</label>
                      <input
                        type="text"
                        className="form-input"
                        value={empresaForm.local_trabalho}
                        onChange={(e) => setEmpresaForm((p) => ({ ...p, local_trabalho: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Latitude da Sede</label>
                      <input
                        type="number"
                        step="0.000001"
                        className="form-input"
                        value={empresaForm.latitude}
                        onChange={(e) => setEmpresaForm((p) => ({ ...p, latitude: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Longitude da Sede</label>
                      <input
                        type="number"
                        step="0.000001"
                        className="form-input"
                        value={empresaForm.longitude}
                        onChange={(e) => setEmpresaForm((p) => ({ ...p, longitude: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Raio Permitido (metros: 20 a 5000)</label>
                      <input
                        type="number"
                        min={20}
                        max={5000}
                        className="form-input"
                        value={empresaForm.raio_permitido}
                        onChange={(e) => setEmpresaForm((p) => ({ ...p, raio_permitido: e.target.value }))}
                        required
                      />
                    </div>
                  </div>

                  <div className="empresa-form-actions">
                    <button type="button" className="btn-toolbar-outline" onClick={handleUsarMinhaLocalizacao}>
                      <Navigation size={14} />
                      <span>Usar minha localização atual</span>
                    </button>
                    <button type="submit" className="btn-primary" disabled={actionLoading}>
                      {actionLoading ? 'Salvando...' : 'Salvar Configurações'}
                    </button>
                  </div>
                </form>
              </section>
            )}
          </>
        )}
      </div>

      {showFuncModal && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <h3>{editingFunc ? 'Editar Colaborador' : 'Novo Colaborador'}</h3>
              <button type="button" className="btn-close" onClick={() => setShowFuncModal(false)}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSalvarColaborador} className="modal-body-form">
              <div className="form-group">
                <label>Nome Completo</label>
                <input
                  type="text"
                  className="form-input"
                  value={funcForm.name}
                  onChange={(e) => setFuncForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
              {!editingFunc && (
                <>
                  <div className="form-group">
                    <label>E-mail Corporativo</label>
                    <input
                      type="email"
                      className="form-input"
                      value={funcForm.email}
                      onChange={(e) => setFuncForm((p) => ({ ...p, email: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Senha Inicial (mín. 6 caracteres)</label>
                    <input
                      type="password"
                      className="form-input"
                      minLength={6}
                      value={funcForm.password}
                      onChange={(e) => setFuncForm((p) => ({ ...p, password: e.target.value }))}
                      required
                    />
                  </div>
                </>
              )}
              <div className="form-group">
                <label>Cargo</label>
                <input
                  type="text"
                  className="form-input"
                  value={funcForm.cargo}
                  onChange={(e) => setFuncForm((p) => ({ ...p, cargo: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label>Carga Horária Diária (minutos — padrão 480 = 8h)</label>
                <input
                  type="number"
                  min={60}
                  max={720}
                  className="form-input"
                  value={funcForm.carga_horaria_diaria}
                  onChange={(e) => setFuncForm((p) => ({ ...p, carga_horaria_diaria: e.target.value }))}
                  required
                />
              </div>
              {!editingFunc ? (
                <div className="form-group">
                  <label>Data de Admissão</label>
                  <input
                    type="date"
                    className="form-input"
                    value={funcForm.data_admissao}
                    onChange={(e) => setFuncForm((p) => ({ ...p, data_admissao: e.target.value }))}
                    required
                  />
                </div>
              ) : (
                <div className="form-group">
                  <label className="checkbox-inline-label">
                    <input
                      type="checkbox"
                      checked={Boolean(funcForm.ativo)}
                      onChange={(e) => setFuncForm((p) => ({ ...p, ativo: e.target.checked }))}
                    />
                    <span>Colaborador ativo no sistema</span>
                  </label>
                </div>
              )}
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowFuncModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={actionLoading}>
                  {actionLoading ? 'Salvando...' : 'Salvar Colaborador'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {espelhoModalData && (
        <div className="modal-overlay">
          <div className="modal-dialog modal-comprovante">
            <div className="modal-header">
              <h3>Espelho — {espelhoModalData.funcionario?.nome}</h3>
              <button type="button" className="btn-close" onClick={() => setEspelhoModalData(null)}>
                <X size={15} />
              </button>
            </div>
            <div className="comprovante-body">
              <div className="espelho-modal-summary">
                <div>
                  <span>Competência</span>
                  <strong>{espelhoModalData.mes_referencia}</strong>
                </div>
                <div>
                  <span>Saldo do Mês</span>
                  <strong>{espelhoModalData.banco_horas?.saldo_formatado}</strong>
                </div>
              </div>
              {espelhoModalData.espelho_ponto?.length === 0 ? (
                <p className="records-card-sub">Nenhuma batida registrada neste mês.</p>
              ) : (
                <div className="espelho-days-list">
                  {espelhoModalData.espelho_ponto.map((dia) => (
                    <div key={dia.data} className="espelho-day-row">
                      <div>
                        <strong>{new Date(`${dia.data}T12:00:00`).toLocaleDateString('pt-BR')}</strong>
                        <span className="records-card-sub" style={{ display: 'block', textTransform: 'capitalize' }}>
                          {dia.dia_semana} · {dia.horas_formatadas}
                        </span>
                      </div>
                      <div className="espelho-day-punches">
                        {dia.registros.map((r) => (
                          <span key={r.id} className="tipo-badge">
                            {r.tipo.replace('_', ' ')} ({new Date(r.data_hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })})
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={() => setEspelhoModalData(null)}>
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
