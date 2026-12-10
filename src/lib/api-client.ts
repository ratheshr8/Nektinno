const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

class ApiClient {
  private token: string | null = null;

  constructor() {
    this.token = localStorage.getItem('authToken');
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('authToken', token);
    } else {
      localStorage.removeItem('authToken');
    }
  }

  getToken() {
    return this.token;
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  async get(endpoint: string) {
    return this.request(endpoint, { method: 'GET' });
  }

  async post(endpoint: string, data: any) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async put(endpoint: string, data: any) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async delete(endpoint: string) {
    return this.request(endpoint, { method: 'DELETE' });
  }

  auth = {
    signUp: async (data: { email?: string; phone_number?: string; password: string; full_name: string }) => {
      const response = await this.post('/auth/signup', data);
      this.setToken(response.token);
      return { user: response.user, token: response.token };
    },

    signIn: async (data: { email?: string; phone_number?: string; password: string }) => {
      const response = await this.post('/auth/signin', data);
      this.setToken(response.token);
      return { user: response.user, token: response.token };
    },

    signOut: async () => {
      await this.post('/auth/signout', {});
      this.setToken(null);
    },

    getUser: async () => {
      return this.get('/auth/me');
    },
  };

  ponds = {
    list: () => this.get('/ponds'),
    get: (id: string) => this.get(`/ponds/${id}`),
    create: (data: any) => this.post('/ponds', data),
    update: (id: string, data: any) => this.put(`/ponds/${id}`, data),
    delete: (id: string) => this.delete(`/ponds/${id}`),
  };

  roles = {
    list: () => this.get('/roles'),
    create: (data: any) => this.post('/roles', data),
    update: (id: string, data: any) => this.put(`/roles/${id}`, data),
    delete: (id: string) => this.delete(`/roles/${id}`),
  };

  users = {
    list: () => this.get('/users'),
    get: (id: string) => this.get(`/users/${id}`),
    create: (data: any) => this.post('/users', data),
    update: (id: string, data: any) => this.put(`/users/${id}`, data),
    delete: (id: string) => this.delete(`/users/${id}`),
  };

  employees = {
    list: () => this.get('/employees'),
    create: (data: any) => this.post('/employees', data),
    update: (id: string, data: any) => this.put(`/employees/${id}`, data),
    delete: (id: string) => this.delete(`/employees/${id}`),
  };

  investors = {
    list: () => this.get('/investors'),
    create: (data: any) => this.post('/investors', data),
    update: (id: string, data: any) => this.put(`/investors/${id}`, data),
    delete: (id: string) => this.delete(`/investors/${id}`),
  };

  investments = {
    list: (investorId: string) => this.get(`/investments/investor/${investorId}`),
    create: (data: any) => this.post('/investments', data),
    update: (id: string, data: any) => this.put(`/investments/${id}`, data),
    delete: (id: string) => this.delete(`/investments/${id}`),
    mapping: {
      list: () => this.get('/investments/pond-mappings'),
      create: (data: any) => this.post('/investments/pond-mappings', data),
      update: (id: string, data: any) => this.put(`/investments/pond-mappings/${id}`, data),
      delete: (id: string) => this.delete(`/investments/pond-mappings/${id}`),
    },
  };

  waterQuality = {
    listByPond: (pondId: string) => this.get(`/water-quality/pond/${pondId}`),
    create: (data: any) => this.post('/water-quality', data),
    update: (id: string, data: any) => this.put(`/water-quality/${id}`, data),
    delete: (id: string) => this.delete(`/water-quality/${id}`),
  };

  sampling = {
    listByPond: (pondId: string) => this.get(`/sampling/pond/${pondId}`),
    create: (data: any) => this.post('/sampling', data),
    update: (id: string, data: any) => this.put(`/sampling/${id}`, data),
    delete: (id: string) => this.delete(`/sampling/${id}`),
  };

  feedManagement = {
    listByPond: (pondId: string) => this.get(`/feed-management/pond/${pondId}`),
    create: (data: any) => this.post('/feed-management', data),
    update: (id: string, data: any) => this.put(`/feed-management/${id}`, data),
    delete: (id: string) => this.delete(`/feed-management/${id}`),
  };

  recommendations = {
    listByPond: (pondId: string) => this.get(`/recommendations/pond/${pondId}`),
    create: (data: any) => this.post('/recommendations', data),
    update: (id: string, data: any) => this.put(`/recommendations/${id}`, data),
    delete: (id: string) => this.delete(`/recommendations/${id}`),
  };

  alerts = {
    list: () => this.get('/alerts'),
    count: async () => {
      const data = await this.get('/alerts/count');
      return typeof data === 'number' ? data : (data?.count ?? 0);
    },
    updateStatus: (id: string, status: string) => this.put(`/alerts/${id}/status`, { status }),
    delete: (id: string) => this.delete(`/alerts/${id}`),
  };

  reports = {
    dashboard: () => this.get('/reports/dashboard'),
    pondSummary: (pondId: string) => this.get(`/reports/pond/${pondId}/summary`),
  };

  auditLog = {
    list: (page: number = 1, limit: number = 50) => this.get(`/audit-log?page=${page}&limit=${limit}`),
    byTable: (tableName: string) => this.get(`/audit-log/table/${tableName}`),
  };

  financial = {
    income: {
      list: () => this.get('/financial/income'),
      create: (data: any) => this.post('/financial/income', data),
      update: (id: string, data: any) => this.put(`/financial/income/${id}`, data),
      delete: (id: string) => this.delete(`/financial/income/${id}`),
    },
    expenses: {
      list: () => this.get('/financial/expenses'),
      create: (data: any) => this.post('/financial/expenses', data),
      update: (id: string, data: any) => this.put(`/financial/expenses/${id}`, data),
      delete: (id: string) => this.delete(`/financial/expenses/${id}`),
    },
    summary: () => this.get('/financial/summary'),
  };

  pondPrep = {
    listByPond: (pondId: string) => this.get(`/pond-prep/pond/${pondId}`),
    create: (data: any) => this.post('/pond-prep', data),
    update: (id: string, data: any) => this.put(`/pond-prep/${id}`, data),
    delete: (id: string) => this.delete(`/pond-prep/${id}`),
  };

  waterPrep = {
    listByPond: (pondId: string) => this.get(`/water-prep/pond/${pondId}`),
    create: (data: any) => this.post('/water-prep', data),
    update: (id: string, data: any) => this.put(`/water-prep/${id}`, data),
    delete: (id: string) => this.delete(`/water-prep/${id}`),
  };

  seedSelections = {
    listByPond: (pondId: string) => this.get(`/seed-selections/pond/${pondId}`),
    create: (data: any) => this.post('/seed-selections', data),
    update: (id: string, data: any) => this.put(`/seed-selections/${id}`, data),
    delete: (id: string) => this.delete(`/seed-selections/${id}`),
  };

  plSurvival = {
    listByPond: (pondId: string) => this.get(`/pl-survival/pond/${pondId}`),
    create: (data: any) => this.post('/pl-survival', data),
    update: (id: string, data: any) => this.put(`/pl-survival/${id}`, data),
    delete: (id: string) => this.delete(`/pl-survival/${id}`),
  };

  opex = {
    listByPond: (pondId: string) => this.get(`/opex/pond/${pondId}`),
    create: (data: any) => this.post('/opex', data),
    update: (id: string, data: any) => this.put(`/opex/${id}`, data),
    delete: (id: string) => this.delete(`/opex/${id}`),
  };

  preStockingChecklists = {
    getByPond: (pondId: string) => this.get(`/pre-stocking-checklists/pond/${pondId}`),
    create: (data: any) => this.post('/pre-stocking-checklists', data),
    update: (id: string, data: any) => this.put(`/pre-stocking-checklists/${id}`, data),
    delete: (id: string) => this.delete(`/pre-stocking-checklists/${id}`),
  };
}

export const apiClient = new ApiClient();
