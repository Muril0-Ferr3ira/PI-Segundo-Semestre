import React from 'react';

export default function IPhoneFrame({ children, time = '15:10' }) {
  return (
    <div className="mobile-canvas">
      {/* Moldura do iPhone */}
      <div className="device-frame">
        {/* Barra de Status iOS */}
        <div className="ios-status-bar">
          <span className="ios-clock">{time}</span>
          <div className="dynamic-island">
            <span className="island-camera"></span>
          </div>
          <div className="ios-icons">
            <svg width="15" height="11" viewBox="0 0 17 11" fill="currentColor">
              <path d="M1 9.5h2v-2H1v2zm4 0h2v-4H5v4zm4 0h2v-6H9v6zm4 0h2V1h-2v8.5z"/>
            </svg>
            <svg width="14" height="11" viewBox="0 0 16 12" fill="currentColor">
              <path d="M8 2.5C4.8 2.5 2 4.2.4 6.8c-.5.8.1 1.7 1 1.7h13.2c.9 0 1.5-.9 1-1.7-1.6-2.6-4.4-4.3-7.6-4.3z"/>
            </svg>
            <svg width="22" height="11" viewBox="0 0 25 12" fill="currentColor">
              <rect x="1" y="1" width="20" height="10" rx="3" fill="none" stroke="currentColor" strokeWidth="1.2"/>
              <rect x="2.5" y="2.5" width="15" height="7" rx="1.5"/>
              <path d="M23 4.5v3a1.5 1.5 0 0 1-1.5 1.5V3A1.5 1.5 0 0 1 23 4.5z"/>
            </svg>
          </div>
        </div>

        {/* Conteúdo da Tela */}
        <div className="device-screen-content">
          {children}
        </div>

        {/* Barra Home Indicator do iOS */}
        <div className="home-indicator"></div>
      </div>
    </div>
  );
}
