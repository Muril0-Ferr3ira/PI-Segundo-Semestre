import React from 'react';
import { ArrowLeft, Building2, LogOut, FileText, ShieldCheck, Camera, MapPin, Scale } from 'lucide-react';

export default function MinhaContaView({ user, onLogout, onNavigate }) {
  const func = user?.funcionario;
  const empresa = user?.empresa || func?.empresa;
  const initial = user?.nome ? user.nome.charAt(0).toUpperCase() : 'U';

  return (
    <div className="minha-conta-layout">
      {/* Top Header interno da página */}
      <header className="view-sub-header">
        <button type="button" className="btn-back-nav" onClick={() => onNavigate('home')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <ArrowLeft size={14} />
          <span>Voltar para Início</span>
        </button>
        <div className="sub-header-titles">
          <span className="section-category-tag">CADASTRO CORPORATIVO</span>
          <h2>Meu Perfil & Conformidade Legal</h2>
        </div>
      </header>

      {/* Grid Responsivo de 2 Colunas no Desktop */}
      <div className="perfil-responsive-grid">
        {/* Coluna 1: Cartão de Perfil Principal */}
        <section className="perfil-card-hero">
          <div className="profile-avatar-large">
            {initial}
          </div>
          <h3 className="profile-name-bold">{user?.nome || 'Marina Silva'}</h3>
          <span className="profile-role-sub">{func?.cargo || 'Colaborador ACME'}</span>
          <span className="profile-email-badge">{user?.email}</span>

          <div className="profile-company-tag" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Building2 size={13} />
            <span>{empresa?.nome || 'ACME Corporation'}</span>
          </div>

          <div className="profile-status-box">
            <span className="status-indicator-dot"></span>
            <span>Contrato Ativo · CLT</span>
          </div>

          <div className="profile-logout-wrap">
            <button type="button" className="btn-logout-full" onClick={onLogout} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <LogOut size={15} />
              <span>Encerrar Sessão</span>
            </button>
          </div>
        </section>

        {/* Coluna 2: Dados Contratuais e Segurança */}
        <section className="perfil-details-column">
          {/* Card: Vínculo Empregatício */}
          <div className="info-group-card">
            <div className="group-card-header">
              <span className="group-card-icon">
                <FileText size={18} color="#0e656d" />
              </span>
              <h4>Vínculo Empregatício & Jornada</h4>
            </div>

            <div className="detail-rows-list">
              <div className="detail-item-row">
                <span className="detail-key">Empresa Empregadora</span>
                <strong className="detail-val">{empresa?.nome || 'ACME Matriz'}</strong>
              </div>
              <div className="detail-item-row">
                <span className="detail-key">Local de Trabalho / Sede</span>
                <strong className="detail-val">{empresa?.local_trabalho || 'Sede Central'}</strong>
              </div>
              <div className="detail-item-row">
                <span className="detail-key">Carga Horária Contratual</span>
                <strong className="detail-val">
                  {func?.carga_horaria_diaria ? `${func.carga_horaria_diaria / 60}h diárias (44h semanais)` : '8h diárias'}
                </strong>
              </div>
              <div className="detail-item-row">
                <span className="detail-key">Data de Admissão</span>
                <strong className="detail-val">{func?.data_admissao || '15/01/2025'}</strong>
              </div>
              <div className="detail-item-row">
                <span className="detail-key">Matrícula Funcional</span>
                <strong className="detail-val">ACME-{user?.id ? String(user.id).padStart(4, '0') : '0842'}</strong>
              </div>
            </div>
          </div>

          {/* Card: Segurança & Validação Biometria */}
          <div className="info-group-card">
            <div className="group-card-header">
              <span className="group-card-icon">
                <ShieldCheck size={18} color="#0e656d" />
              </span>
              <h4>Segurança, Privacidade & Conformidade MTE</h4>
            </div>

            <div className="security-items-grid">
              <div className="security-item-box">
                <span className="security-icon">
                  <Camera size={18} color="#0284c7" />
                </span>
                <div>
                  <strong>Biometria Facial Homologada</strong>
                  <p>Vetor facial criptografado com verificação antifraude e prova de vida ativa.</p>
                </div>
              </div>

              <div className="security-item-box">
                <span className="security-icon">
                  <MapPin size={18} color="#059669" />
                </span>
                <div>
                  <strong>Geofencing de Ponto Ativo</strong>
                  <p>Raio de tolerância: {empresa?.raio_permitido || 150}m da Matriz com cálculo esférico Haversine.</p>
                </div>
              </div>

              <div className="security-item-box">
                <span className="security-icon">
                  <Scale size={18} color="#d97706" />
                </span>
                <div>
                  <strong>Portaria MTE 671/2021</strong>
                  <p>Registro eletrônico REP-P com arquivos fiscais e comprovante digital com hash SHA-256.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
