import React from 'react';
import { ArrowLeft, Building2, LogOut, FileText, ShieldCheck, Camera, MapPin, Scale } from 'lucide-react';

export default function MinhaContaView({ user, onLogout, onNavigate }) {
  const func = user?.funcionario;
  const gestor = user?.gestor;
  const empresa = user?.empresa || func?.empresa || gestor?.empresa;
  const isGestorOrAdmin = user?.role === 'gestor' || user?.role === 'admin';
  const initial = user?.nome ? user.nome.charAt(0).toUpperCase() : 'U';

  const roleLabel = user?.role === 'admin'
    ? 'Administrador do Sistema'
    : isGestorOrAdmin
      ? `Gestor · ${gestor?.departamento || 'RH'}`
      : (func?.cargo || 'Colaborador');

  const homeScreen = isGestorOrAdmin ? 'gestor' : 'home';

  return (
    <div className="minha-conta-layout">
      <header className="view-sub-header">
        <button type="button" className="btn-back-nav" onClick={() => onNavigate(homeScreen)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <ArrowLeft size={14} />
          <span>Voltar para Início</span>
        </button>
        <div className="sub-header-titles">
          <span className="section-category-tag">CADASTRO CORPORATIVO</span>
          <h2>Meu Perfil & Conformidade Legal</h2>
        </div>
      </header>

      <div className="perfil-responsive-grid">
        <section className="perfil-card-hero">
          <div className="profile-avatar-large">
            {initial}
          </div>
          <h3 className="profile-name-bold">{user?.nome}</h3>
          <span className="profile-role-sub">{roleLabel}</span>
          <span className="profile-email-badge">{user?.email}</span>

          {empresa?.nome && (
            <div className="profile-company-tag" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Building2 size={13} />
              <span>{empresa.nome}</span>
            </div>
          )}

          <div className="profile-status-box">
            <span className="status-indicator-dot"></span>
            <span>
              {isGestorOrAdmin
                ? `Acesso Autorizado · ${user?.role?.toUpperCase()}`
                : 'Contrato Ativo · CLT'}
            </span>
          </div>

          <div className="profile-logout-wrap">
            <button type="button" className="btn-logout-full" onClick={onLogout} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <LogOut size={15} />
              <span>Encerrar Sessão</span>
            </button>
          </div>
        </section>

        <section className="perfil-details-column">
          <div className="info-group-card">
            <div className="group-card-header">
              <span className="group-card-icon">
                <FileText size={18} color="#0e656d" />
              </span>
              <h4>{isGestorOrAdmin ? 'Dados Administrativos & Organização' : 'Vínculo Empregatício & Jornada'}</h4>
            </div>

            <div className="detail-rows-list">
              <div className="detail-item-row">
                <span className="detail-key">Empresa</span>
                <strong className="detail-val">{empresa?.nome || 'Administração Global'}</strong>
              </div>
              <div className="detail-item-row">
                <span className="detail-key">Local de Trabalho / Sede</span>
                <strong className="detail-val">{empresa?.local_trabalho || 'Sede Principal'}</strong>
              </div>
              {isGestorOrAdmin ? (
                <>
                  <div className="detail-item-row">
                    <span className="detail-key">Perfil de Acesso</span>
                    <strong className="detail-val">{user?.role === 'admin' ? 'Administrador' : 'Gestor / RH'}</strong>
                  </div>
                  <div className="detail-item-row">
                    <span className="detail-key">Departamento</span>
                    <strong className="detail-val">{gestor?.departamento || 'Gestão Geral'}</strong>
                  </div>
                </>
              ) : (
                <>
                  <div className="detail-item-row">
                    <span className="detail-key">Carga Horária Contratual</span>
                    <strong className="detail-val">
                      {func?.carga_horaria_diaria
                        ? `${(func.carga_horaria_diaria / 60).toFixed(0)}h diárias`
                        : '8h diárias'}
                    </strong>
                  </div>
                  <div className="detail-item-row">
                    <span className="detail-key">Data de Admissão</span>
                    <strong className="detail-val">
                      {func?.data_admissao
                        ? new Date(func.data_admissao).toLocaleDateString('pt-BR')
                        : 'Não informada'}
                    </strong>
                  </div>
                </>
              )}
              <div className="detail-item-row">
                <span className="detail-key">Identificador</span>
                <strong className="detail-val">ACME-{user?.id ? String(user.id).padStart(4, '0') : '0000'}</strong>
              </div>
            </div>
          </div>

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
                  <p>Vetor facial criptografado com verificação antifraude e captura ao vivo.</p>
                </div>
              </div>

              <div className="security-item-box">
                <span className="security-icon">
                  <MapPin size={18} color="#059669" />
                </span>
                <div>
                  <strong>Geofencing de Ponto Ativo</strong>
                  <p>Raio de tolerância: {empresa?.raio_permitido || 150}m da sede com cálculo esférico Haversine.</p>
                </div>
              </div>

              <div className="security-item-box">
                <span className="security-icon">
                  <Scale size={18} color="#d97706" />
                </span>
                <div>
                  <strong>Portaria MTE 671/2021</strong>
                  <p>Registro eletrônico REP-P com NSR sequencial e comprovante digital HMAC-SHA256.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
