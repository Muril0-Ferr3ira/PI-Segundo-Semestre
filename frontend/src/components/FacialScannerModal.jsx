import React, { useState, useEffect } from 'react';

export default function FacialScannerModal({ onConfirm, onCancel, loading }) {
  const [scanStep, setScanStep] = useState('scanning'); // 'scanning', 'detected'

  useEffect(() => {
    const timer = setTimeout(() => {
      setScanStep('detected');
    }, 1200);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="facial-modal-overlay">
      <div className="facial-screen-content">
        <div className="facial-top-bar">
          <button className="btn-close-modal" onClick={onCancel}>
            ✕ Cancelar
          </button>
          <span className="facial-badge-secure">🔒 Criptografia Biométrica</span>
        </div>

        <div className="facial-camera-viewport">
          {/* Fundo simulado de câmera / silhueta */}
          <div className="camera-background">
            <div className="face-silhouette-target">
              {/* Moldura Oval com Cantoneiras */}
              <div className="target-corners">
                <span className="corner top-left"></span>
                <span className="corner top-right"></span>
                <span className="corner bottom-left"></span>
                <span className="corner bottom-right"></span>
              </div>
              <div className="target-oval"></div>
              {/* Linha laser de escaneamento animada */}
              <div className="scanning-laser"></div>
            </div>
          </div>

          <div className="scanner-instruction-card">
            {scanStep === 'scanning' ? (
              <div className="status-indicator scanning">
                <span className="pulse-dot"></span>
                <span className="status-text">Centralize seu rosto na moldura...</span>
              </div>
            ) : (
              <div className="status-indicator ready">
                <span className="check-icon">✓</span>
                <span className="status-text">Rosto verificado com sucesso!</span>
              </div>
            )}
            <p className="scanner-hint">
              Mantenha os olhos abertos e evite acessórios como bonés ou óculos escuros.
            </p>
          </div>
        </div>

        <div className="facial-actions-bar">
          <button
            className={`btn-confirm-biometria ${scanStep === 'detected' ? 'active' : ''}`}
            disabled={loading}
            onClick={onConfirm}
          >
            {loading ? 'Validando no Servidor...' : 'Confirmar Identidade Facial'}
          </button>
        </div>
      </div>
    </div>
  );
}
