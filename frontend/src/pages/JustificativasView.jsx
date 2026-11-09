import React, { useState, useEffect } from 'react';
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

  return (
    <div className="historico-layout">
      {/* Header */}
      <header className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button className="btn-back" onClick={() => onNavigate('home')}>← Voltar</button>
        <h2>Justificativas</h2>
        <button
          className="btn-primary"
          style={{ padding: '6px 12px', fontSize: '13px' }}
          onClick={() => setShowModal(true)}
        >
          + Nova
        </button>
      </header>

      {/* Lista de Justificativas */}
      <div className="timeline-section" style={{ padding: '16px' }}>
        <h3>Minhas Solicitações</h3>

        {loading ? (
          <p className="loading-text">Carregando...</p>
        ) : justificativas.length === 0 ? (
          <div className="empty-box" style={{ textAlign: 'center', padding: '32px 16px', color: '#64748b' }}>
            <p>Nenhuma justificativa enviada até o momento.</p>
          </div>
        ) : (
          <div className="ponto-records-list">
            {justificativas.map((j) => (
              <div key={j.id} className="ponto-record-item" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                  <strong style={{ fontSize: '14px', color: '#1e293b' }}>{j.tipo}</strong>
                  <span className={`status-pill ${j.status}`}>
                    {j.status === 'aprovada' && '✓ Aprovada'}
                    {j.status === 'rejeitada' && '✕ Rejeitada'}
                    {j.status === 'pendente' && '⏳ Em Análise'}
                  </span>
                </div>
                <p style={{ fontSize: '13px', color: '#475569', margin: 0 }}>"{j.descricao}"</p>
                {j.anexo && (
                  <span style={{ fontSize: '11px', color: '#0284c7' }}>📎 {j.anexo}</span>
                )}
                <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                  Enviado em: {new Date(j.data_envio).toLocaleDateString('pt-BR')} às {new Date(j.data_envio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <JustificativaModal
          onClose={() => setShowModal(false)}
          onSubmit={handleNovaJustificativa}
          loading={loading}
        />
      )}

      {/* Barra de Navegação Inferior */}
      <nav className="bottom-nav-bar">
        <button className="nav-item" onClick={() => onNavigate('home')}>
          <span className="icon">🏠</span>
          <span className="label">Início</span>
        </button>
        <button className="nav-item" onClick={() => onNavigate('historico')}>
          <span className="icon">📅</span>
          <span className="label">Histórico</span>
        </button>
        <button className="nav-item active" onClick={() => onNavigate('justificativas')}>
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
