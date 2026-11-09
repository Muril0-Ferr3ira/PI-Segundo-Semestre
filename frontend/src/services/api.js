import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pontoazul_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !window.location.pathname.includes('/login')) {
      // Token expirado ou inválido
      // localStorage.removeItem('pontoazul_token');
    }
    return Promise.reject(error);
  }
);

// Endpoints de Autenticação
export const authService = {
  login: async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data?.token) {
      localStorage.setItem('pontoazul_token', res.data.token);
      localStorage.setItem('pontoazul_user', JSON.stringify(res.data.user));
    }
    return res.data;
  },
  me: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  },
  logout: async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      localStorage.removeItem('pontoazul_token');
      localStorage.removeItem('pontoazul_user');
    }
  },
  getCurrentUser: () => {
    const user = localStorage.getItem('pontoazul_user');
    return user ? JSON.parse(user) : null;
  },
};

// Endpoints de Ponto e Jornada
export const pontoService = {
  getHoje: async () => {
    const res = await api.get('/pontos/hoje');
    return res.data;
  },
  registrar: async (dados) => {
    const res = await api.post('/pontos/registrar', dados);
    return res.data;
  },
  getHistorico: async (params = {}) => {
    const res = await api.get('/pontos/historico', { params });
    return res.data;
  },
  getBancoHoras: async (mes = null) => {
    const res = await api.get('/banco-horas', { params: mes ? { mes } : {} });
    return res.data;
  },
};

// Endpoints de Justificativas e Ajustes
export const justificativaService = {
  enviar: async (dados) => {
    const res = await api.post('/justificativas', dados);
    return res.data;
  },
  listar: async () => {
    const res = await api.get('/justificativas');
    return res.data;
  },
};

export const ajusteService = {
  solicitar: async (dados) => {
    const res = await api.post('/ajustes', dados);
    return res.data;
  },
  listar: async () => {
    const res = await api.get('/ajustes');
    return res.data;
  },
};

// Endpoints do Gestor / RH
export const gestorService = {
  getDashboard: async () => {
    const res = await api.get('/gestor/dashboard');
    return res.data;
  },
  getJustificativas: async (status = 'pendente') => {
    const res = await api.get('/gestor/justificativas', { params: { status } });
    return res.data;
  },
  decidirJustificativa: async (id, status, observacao_gestor = '') => {
    const res = await api.patch(`/gestor/justificativas/${id}`, {
      status,
      observacao_gestor,
    });
    return res.data;
  },
  getAjustes: async (status = 'pendente') => {
    const res = await api.get('/gestor/ajustes', { params: { status } });
    return res.data;
  },
  decidirAjuste: async (id, status, observacao_decisao = '') => {
    const res = await api.patch(`/gestor/ajustes/${id}`, {
      status,
      observacao_decisao,
    });
    return res.data;
  },
  getFuncionarios: async () => {
    const res = await api.get('/gestor/funcionarios');
    return res.data;
  },
};
