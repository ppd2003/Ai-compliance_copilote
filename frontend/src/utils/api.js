import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 60000,
})

// Attach token from localStorage on each request
api.interceptors.request.use((config) => {
  try {
    const stored = JSON.parse(localStorage.getItem('compliance-copilot') || '{}')
    const token = stored?.state?.accessToken
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  } catch {}
  return config
})

// Handle 401 responses
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('compliance-copilot')
      window.location.href = '/auth'
    }
    return Promise.reject(error)
  }
)

export default api

// Auth
export const authAPI = {
  signup: (data) => api.post('/auth/signup', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
}

// Analysis
export const analysisAPI = {
  upload: (formData) => api.post('/analysis/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
  }),
  get: (id) => api.get(`/analysis/${id}`),
  history: (skip = 0, limit = 20) => api.get(`/analysis/history?skip=${skip}&limit=${limit}`),
  delete: (id) => api.delete(`/analysis/${id}`),
}

// Chat
export const chatAPI = {
  send: (analysisId, message) => api.post('/chat/', { analysis_id: analysisId, message }),
  history: (analysisId) => api.get(`/chat/${analysisId}/history`),
}

// Reports
export const reportsAPI = {
  csv: (id) => api.get(`/reports/${id}/csv`, { responseType: 'blob' }),
  summary: (id) => api.get(`/reports/${id}/summary`),
}

// Projects
export const projectsAPI = {
  list: () => api.get('/projects/'),
  create: (data) => api.post('/projects/', data),
  get: (id) => api.get(`/projects/${id}`),
  update: (id, data) => api.put(`/projects/${id}`, data),
  delete: (id) => api.delete(`/projects/${id}`),
  linkAnalysis: (projectId, analysisId) => api.post(`/projects/${projectId}/analyses/${analysisId}`),
}
