import axios from 'axios'

const api = axios.create({
  baseURL: 'https://agentemotor-api-production.up.railway.app/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

// Inyecta el token en cada request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Si el token expira, redirige al login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api

// ── Auth ──────────────────────────────────────────────────────────────────────
export const login = (username, password) => {
  const form = new URLSearchParams()
  form.append('username', username)
  form.append('password', password)
  return api.post('/auth/login', form, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const getDashboardStats   = () => api.get('/dashboard/stats')
export const getWeeklySummary    = () => api.get('/dashboard/weekly-summary')
export const getCriticalPolicies = () => api.get('/dashboard/critical')

// ── Clientes ──────────────────────────────────────────────────────────────────
export const getClients       = (skip = 0, limit = 100) => api.get(`/clients/?skip=${skip}&limit=${limit}`)
export const searchClients    = (q)       => api.get(`/clients/search?q=${q}`)
export const getClient        = (id)      => api.get(`/clients/${id}`)
export const getClientPolicies= (id)      => api.get(`/clients/${id}/policies`)
export const createClient     = (data)    => api.post('/clients/', data)
export const updateClient     = (id, data)=> api.put(`/clients/${id}`, data)
export const deactivateClient = (id)      => api.delete(`/clients/${id}`)

// ── Pólizas ───────────────────────────────────────────────────────────────────
export const getPolicies      = (status)  => api.get(`/policies/${status ? `?status=${status}` : ''}`)
export const getPolicy        = (id)      => api.get(`/policies/${id}`)
export const createPolicy     = (data)    => api.post('/policies/', data)
export const updatePolicy     = (id, data)=> api.put(`/policies/${id}`, data)

// ── Gestiones ─────────────────────────────────────────────────────────────────
export const getContacts      = (policyId)=> api.get(`/contacts/policy/${policyId}`)
export const getLastContact   = (policyId)=> api.get(`/contacts/policy/${policyId}/last`)
export const createContact    = (data)    => api.post('/contacts/', data)
export const updateContact    = (id, data)=> api.put(`/contacts/${id}`, data)
export const getPendingContacts = ()      => api.get('/contacts/pending')

// ── Renovaciones ──────────────────────────────────────────────────────────────
export const renewPolicy      = (policyId, data) => api.post(`/renewals/policy/${policyId}`, data)
export const getRenewalHistory= (policyId)        => api.get(`/renewals/policy/${policyId}`)
