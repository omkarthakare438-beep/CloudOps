import axios from 'axios';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach access token from memory to each request
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  register: (data) => api.post('/v1/auth/register', data),
  login: (data) => api.post('/v1/auth/login', data),
  refresh: () => api.post('/v1/auth/refresh'),
  logout: () => api.post('/v1/auth/logout'),
  me: () => api.get('/v1/auth/me'),
};

export const resourceAPI = {
  list: () => api.get('/v1/resources'),
  create: (data) => api.post('/v1/resources', data),
  get: (id) => api.get(`/v1/resources/${id}`),
  update: (id, data) => api.patch(`/v1/resources/${id}`, data),
  deactivate: (id) => api.delete(`/v1/resources/${id}`),
  provision: (id) => api.post(`/v1/resources/${id}/provision`),
};

export const monitoringAPI = {
  ingest: (data) => api.post('/v1/monitoring', data),
  getMetrics: (id, params) => api.get(`/v1/monitoring/resources/${id}/metrics`, { params }),
  agentIngest: (data, token) =>
    api.post('/v1/monitoring/ingest', data, {
      headers: { Authorization: `Bearer ${token}` },
    }),
};

export const alertAPI = {
  listRules: () => api.get('/v1/alert-rules'),
  createRule: (data) => api.post('/v1/alert-rules', data),
  updateRule: (id, data) => api.patch(`/v1/alert-rules/${id}`, data),
  deleteRule: (id) => api.delete(`/v1/alert-rules/${id}`),
  listAlerts: () => api.get('/v1/alerts'),
  acknowledge: (id) => api.patch(`/v1/alerts/${id}/acknowledge`),
  resolve: (id) => api.patch(`/v1/alerts/${id}/resolve`),
};

export const incidentAPI = {
  list: () => api.get('/v1/incidents'),
  create: (data) => api.post('/v1/incidents', data),
  update: (id, data) => api.patch(`/v1/incidents/${id}`, data),
};

export const healthAPI = {
  check: () => api.get('/v1/health'),
};

export default api;
