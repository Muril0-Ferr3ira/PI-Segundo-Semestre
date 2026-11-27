import React, { useState, useEffect } from 'react';
import { X, Printer, Copy, Check, ShieldCheck } from 'lucide-react';
import { pontoService } from '../services/api';

function formatCnpj(cnpj) {
  if (!cnpj) return '';
  const digits = String(cnpj).replace(/\D/g, '');
  if (digits.length !== 14) return cnpj;
  return digits.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
}

export default function ComprovanteModal({ pontoId, onClose }) {
  const [comprovante, setComprovante] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchComprovante() {
      if (!pontoId) return;
      try {
        const res = await pontoService.getComprovante(pontoId);
        if (!cancelled) {
          setComprovante(res.comprovante);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.detail || 'Não foi possível carregar o comprovante.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchComprovante();
    return () => {
      cancelled = true;
    };
  }, [pontoId]);

  const handleCopyHash = async () => {
    if (!comprovante?.hash_comprovante) return;
    try {
      await navigator.clipboard.writeText(comprovante.hash_comprovante);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard indisponível em contexto não seguro
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-dialog modal-comprovante">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} color="#0e656d" />
            <h3>Comprovante REP-P (Portaria 671)</h3>
          </div>
          <button type="button" className="btn-close" onClick={onClose} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>

        <div className="comprovante-body">
          {loading ? (
            <div className="loading-state-box">
              <p>Gerando comprovante digital autenticado...</p>
            </div>
          ) : error ? (
            <div className="alert-error-box">
              <span>{error}</span>
            </div>
          ) : comprovante ? (
            <div className="comprovante-ticket">
              <div className="comprovante-ticket-top">
                <span className="comprovante-portaria-badge">{comprovante.portaria}</span>
                <strong>{comprovante.titulo}</strong>
                <span className="comprovante-nsr">NSR: {comprovante.nsr_formatado}</span>
              </div>

              <div className="comprovante-rows">
                <div className="comprovante-row">
                  <span>Empregador</span>
                  <strong>{comprovante.empresa?.nome}</strong>
                </div>
                <div className="comprovante-row">
                  <span>CNPJ</span>
                  <strong>{formatCnpj(comprovante.empresa?.cnpj)}</strong>
                </div>
                <div className="comprovante-row">
                  <span>Colaborador</span>
                  <strong>{comprovante.funcionario?.nome}</strong>
                </div>
                <div className="comprovante-row">
                  <span>Matrícula / Cargo</span>
                  <strong>
                    {comprovante.funcionario?.matricula} · {comprovante.funcionario?.cargo}
                  </strong>
                </div>
                <div className="comprovante-row">
                  <span>Tipo de Marcação</span>
                  <strong>{comprovante.tipo?.replace('_', ' ')?.toUpperCase()}</strong>
                </div>
                <div className="comprovante-row">
                  <span>Data e Hora Oficial</span>
                  <strong>
                    {new Date(comprovante.data_hora).toLocaleString('pt-BR', {
                      dateStyle: 'short',
                      timeStyle: 'medium',
                    })}
                  </strong>
                </div>
                <div className="comprovante-row">
                  <span>Geolocalização / Distância</span>
                  <strong>
                    {comprovante.distancia_calculada != null
                      ? `${comprovante.distancia_calculada}m da sede`
                      : 'Validado'}
                  </strong>
                </div>
                <div className="comprovante-row">
                  <span>Biometria / Status</span>
                  <strong>
                    {comprovante.biometria_validada ? 'Facial Aprovada' : 'Divergente'} ·{' '}
                    {comprovante.status?.toUpperCase()}
                  </strong>
                </div>
              </div>

              <div className="comprovante-hash-box">
                <div className="comprovante-hash-header">
                  <span>ASSINATURA CRIPTOGRÁFICA (HMAC-SHA256)</span>
                  <button
                    type="button"
                    className="btn-copy-hash"
                    onClick={handleCopyHash}
                  >
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copied ? 'Copiado' : 'Copiar Hash'}</span>
                  </button>
                </div>
                <code>{comprovante.hash_comprovante}</code>
              </div>
            </div>
          ) : null}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Fechar
          </button>
          {comprovante && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => window.print()}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Printer size={14} />
              <span>Imprimir Comprovante</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
