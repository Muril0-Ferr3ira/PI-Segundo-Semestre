import React, { useState, useEffect } from 'react';
import { ArrowLeft, Plus, FileText, Check, X, Hourglass, Paperclip } from 'lucide-react';
import { justificativaService } from '../services/api';
import JustificativaModal from '../components/JustificativaModal';

export default function JustificativasView({ onNavigate }) {
  const [justificativas, setJustificativas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const carregar = async () => {
    try {
      setLoading(true);
      const res = await justificativaService.listar();
      setJustificativas(res.data || []);
    } catch (err) {
      console.error('Erro ao buscar justificativas:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const handleNovaJustificativa = async (dados) => {
    try {
      await justificativaService.enviar(dados);
      setShowModal(false);
      await carregar();
    } catch (err) {
      alert('Erro ao enviar justificativa: ' + (err.response?.data?.detail || err.message));
    }
  };

  const aprovadasCount = justificativas.filter((j) => j.status === 'aprovada').length;
  const pendentesCount = justificativas.filter((j) => j.status === 'pendente').length;
  const rejeitadasCount = justificativas.filter((j) => j.status === 'rejeitada').length;

  return (
    <div className="justificativas-layout">
      {/* Top Header interno da página */}
      <header className="view-sub-header">
        <button type="button" className="btn-back-nav" onClick={() => onNavigate('home')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <ArrowLeft size={14} />
          <span>Voltar para Início</span>
        </button>
        <div className="sub-header-titles-row">
          <div>
            <span className="section-category-tag">SOLICITAÇÕES DE JORNADA</span>
            <h2>Minhas Justificativas Externas & Ocorrências</h2>
          </div>
          <button
            type="button"
            className="btn-create-justificativa"
            onClick={() => setShowModal(true)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Plus size={15} />
            <span>Nova Justificativa</span>
          </button>
        </div>
      </header>

      {/* Contadores / Métricas Rápidas */}
      <div className="justificativas-stats-bar">
        <div className="stat-badge-summary">
          <span className="badge-dot total" />
          <span className="badge-text">Total: <strong>{justificativas.length}</strong></span>
        </div>
        <div className="stat-badge-summary">
          <span className="badge-dot success" />
          <span className="badge-text">Aprovadas: <strong>{aprovadasCount}</strong></span>
        </div>
        <div className="stat-badge-summary">
          <span className="badge-dot pending" />
          <span className="badge-text">Em Análise: <strong>{pendentesCount}</strong></span>
        </div>
        {rejeitadasCount > 0 && (
          <div className="stat-badge-summary">
            <span className="badge-dot alert" />
            <span className="badge-text">Rejeitadas: <strong>{rejeitadasCount}</strong></span>
          </div>
        )}
      </div>

      {/* Lista / Grid de Justificativas */}
      <section className="justificativas-list-container">
        {loading ? (
          <div className="loading-state-box">
            <p>Carregando solicitações de justificativa...</p>
          </div>
        ) : justificativas.length === 0 ? (
          <div className="empty-state-box">
            <p>Nenhuma justificativa enviada até o momento.</p>
            <button
              type="button"
              className="btn-primary"
              style={{ marginTop: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={() => setShowModal(true)}
            >
              <Plus size={14} />
              <span>Criar Primeira Justificativa</span>
            </button>
          </div>
        ) : (
          <div className="justificativas-grid">
            {justificativas.map((j) => (
              <div key={j.id} className="justificativa-card-item">
                <div className="justificativa-card-header">
                  <div className="justificativa-type-wrap" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="justificativa-type-icon">
                      <FileText size={16} color="#0e656d" />
                    </span>
                    <strong className="justificativa-type-title">{j.tipo}</strong>
                  </div>
                  <span className={`status-tag ${j.status}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    {j.status === 'aprovada' && <><Check size={11} strokeWidth={3} /> Aprovada</>}
                    {j.status === 'rejeitada' && <><X size={11} /> Rejeitada</>}
                    {j.status === 'pendente' && <><Hourglass size={11} /> Em Análise</>}
                  </span>
                </div>

                <p className="justificativa-desc-text">"{j.descricao}"</p>

                {j.anexo && (
                  <div className="justificativa-anexo-box" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Paperclip size={12} />
                    <span>Comprovante Anexo: {j.anexo}</span>
                  </div>
                )}

                <div className="justificativa-footer-info">
                  <span className="date-sent">
                    Enviado em: {new Date(j.data_envio).toLocaleDateString('pt-BR')} às{' '}
                    {new Date(j.data_envio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modal de Nova Justificativa */}
      {showModal && (
        <JustificativaModal
          onClose={() => setShowModal(false)}
          onSubmit={handleNovaJustificativa}
          loading={loading}
        />
      )}
    </div>
  );
}
