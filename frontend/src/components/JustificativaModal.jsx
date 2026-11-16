import React, { useState } from 'react';
import { X, Send, Paperclip } from 'lucide-react';

export default function JustificativaModal({ pontoId, onClose, onSubmit, loading }) {
  const [tipo, setTipo] = useState('Visita externa');
  const [descricao, setDescricao] = useState('');
  const [anexoNome, setAnexoNome] = useState('');

  const tiposDisponiveis = [
    'Visita externa a cliente',
    'Trabalho em regime Home Office',
    'Problema / Instabilidade no GPS',
    'Esquecimento de registro',
    'Consulta médica / Atestado',
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!descricao.trim()) return;
    onSubmit({
      ponto_id: pontoId,
      tipo,
      descricao,
      anexo: anexoNome || null,
    });
  };

  return (
    <div className="modal-overlay">
      <div className="modal-dialog">
        <div className="modal-header">
          <h3>Justificar Ponto</h3>
          <button className="btn-close" onClick={onClose} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="justificativa-form">
          <div className="form-group">
            <label>Motivo da Justificativa</label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              className="form-select"
            >
              {tiposDisponiveis.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Descrição Detalhada</label>
            <textarea
              rows={4}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Explique o motivo do registro fora do local de trabalho..."
              className="form-textarea"
              maxLength={500}
              required
            />
            <span className="char-counter">{descricao.length} / 500 caracteres</span>
          </div>

          <div className="form-group">
            <label>Anexar Comprovante (Opcional)</label>
            <div className="file-input-wrapper">
              <input
                type="file"
                id="comprovante"
                onChange={(e) => setAnexoNome(e.target.files[0]?.name || '')}
              />
              <span className="file-name" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Paperclip size={13} />
                <span>{anexoNome || 'Nenhum arquivo selecionado (PDF ou Foto)'}</span>
              </span>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={loading || descricao.length < 5}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Send size={14} />
              <span>{loading ? 'Enviando...' : 'Enviar para o Gestor'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
