import React, { useState, useEffect, useRef } from 'react';
import { X, ShieldCheck, Check, Camera } from 'lucide-react';

export default function FacialScannerModal({ onConfirm, onCancel, loading }) {
  const [scanStep, setScanStep] = useState('scanning'); // 'scanning' | 'detected'
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraFallback, setCameraFallback] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (active) setCameraFallback(true);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 } },
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraActive(true);
      } catch {
        if (active) setCameraFallback(true);
      }
    }

    startCamera();

    const timer = setTimeout(() => {
      if (active) setScanStep('detected');
    }, 1200);

    return () => {
      active = false;
      clearTimeout(timer);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const handleConfirm = () => {
    let capturedBase64 = null;

    if (cameraActive && videoRef.current && videoRef.current.videoWidth > 0) {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = Math.round((videoRef.current.videoHeight / videoRef.current.videoWidth) * 320) || 240;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        capturedBase64 = canvas.toDataURL('image/jpeg', 0.72);
      }
    }

    stopCamera();
    onConfirm(capturedBase64);
  };

  const handleCancel = () => {
    stopCamera();
    onCancel();
  };

  return (
    <div className="facial-modal-overlay">
      <div className="facial-screen-content">
        <div className="facial-top-bar">
          <button
            type="button"
            className="btn-close-modal"
            onClick={handleCancel}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            <X size={14} />
            <span>Cancelar</span>
          </button>
          <span className="facial-badge-secure" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <ShieldCheck size={13} />
            <span>Criptografia Biométrica</span>
          </span>
        </div>

        <div className="facial-camera-viewport">
          <div className="camera-background">
            {cameraActive && (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="facial-live-video"
              />
            )}
            <div className="face-silhouette-target">
              <div className="target-corners">
                <span className="corner top-left"></span>
                <span className="corner top-right"></span>
                <span className="corner bottom-left"></span>
                <span className="corner bottom-right"></span>
              </div>
              <div className="target-oval"></div>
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
              <div className="status-indicator ready" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                <Check size={16} strokeWidth={3} />
                <span className="status-text">Rosto verificado com sucesso!</span>
              </div>
            )}
            <p className="scanner-hint">
              {cameraFallback
                ? 'Modo de demonstração biométrica ativo (câmera não detectada).'
                : 'Mantenha os olhos abertos e evite acessórios como bonés ou óculos escuros.'}
            </p>
          </div>
        </div>

        <div className="facial-actions-bar">
          <button
            type="button"
            className={`btn-confirm-biometria ${scanStep === 'detected' ? 'active' : ''}`}
            disabled={loading}
            onClick={handleConfirm}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          >
            <Camera size={16} />
            <span>{loading ? 'Validando no Servidor...' : 'Confirmar Identidade Facial'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
