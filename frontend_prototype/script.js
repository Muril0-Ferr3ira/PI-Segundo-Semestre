document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('galleryContainer');
  const navButtons = document.querySelectorAll('.nav-btn');
  const wrappers = document.querySelectorAll('.screen-wrapper');

  function setMode(target) {
    navButtons.forEach(btn => {
      if (btn.dataset.target === target) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    if (target === 'all') {
      container.classList.remove('mode-single');
      wrappers.forEach(w => w.classList.remove('active'));
    } else {
      container.classList.add('mode-single');
      wrappers.forEach(w => {
        if (w.id === 'wrap-' + target) {
          w.classList.add('active');
        } else {
          w.classList.remove('active');
        }
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      setMode(btn.dataset.target);
    });
  });

  // Atalhos de teclado
  document.addEventListener('keydown', (e) => {
    if (document.activeElement.tagName === 'TEXTAREA' || document.activeElement.tagName === 'INPUT') return;
    
    if (e.key.toLowerCase() === 'a' || e.key === '0') {
      setMode('all');
      return;
    }

    const map = [
      'screen-login-funcionario',
      'screen-login-gestor',
      'screen-home-in-range',
      'screen-home-out-range',
      'screen-facial-auth',
      'screen-ponto-concluido',
      'screen-home-completed',
      'screen-justificativa',
      'screen-justificativa-ok',
      'screen-historico',
      'screen-ajustes',
      'screen-minha-conta',
      'screen-painel-gestor'
    ];

    const key = parseInt(e.key, 10);
    if (key >= 1 && key <= 9) {
      setMode(map[key - 1]);
    }
  });

  // Vinculação dos cliques nas abas inferiores de navegação
  document.querySelectorAll('.bottom-nav-bar').forEach(bar => {
    const items = bar.querySelectorAll('.nav-item');
    items.forEach(item => {
      const text = item.textContent.trim().toLowerCase();
      item.addEventListener('click', (e) => {
        e.preventDefault();
        if (text.includes('início')) setMode('screen-home-in-range');
        else if (text.includes('histórico')) setMode('screen-historico');
        else if (text.includes('ajustes')) setMode('screen-ajustes');
        else if (text.includes('conta')) setMode('screen-minha-conta');
      });
    });
  });
});
