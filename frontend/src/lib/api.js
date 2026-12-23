const API_BASE = import.meta.env.VITE_API_BASE || ''

export function getSessionId() {
  const key = 'smartfaq_session_id'
  let id = localStorage.getItem(key)
  if (!id) {
    id = 'sess_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36)
    localStorage.setItem(key, id)
  }
  return id
}

export function getAdminToken() {
  return localStorage.getItem('smartfaq_admin_token') || ''
}

export function setAdminToken(token) {
  if (token) localStorage.setItem('smartfaq_admin_token', token)
  else localStorage.removeItem('smartfaq_admin_token')
}

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) }
  if (options.auth) {
    const token = getAdminToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })
  let data = null
  const text = await res.text()
  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    data = { detail: text || 'Unexpected response' }
  }
  if (!res.ok) {
    const err = new Error(data.detail || `Request failed (${res.status})`)
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}

export const api = {
  health: () => request('/api/health'),
  config: () => request('/api/config'),
  stats: () => request('/api/stats'),
  categories: () => request('/api/categories'),
  faqs: ({ category = '', search = '', lang = 'en' } = {}) => {
    const params = new URLSearchParams()
    if (category && category !== 'all') params.set('category', category)
    if (search) params.set('search', search)
    if (lang) params.set('lang', lang)
    return request(`/api/faqs?${params.toString()}`)
  },
  suggest: (query, language = 'en', limit = 5) =>
    request('/api/suggest', {
      method: 'POST',
      body: JSON.stringify({ query, language, limit }),
    }),
  chat: ({ question, session_id, conversation_id = null, language = 'en' }) =>
    request('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ question, session_id, conversation_id, language }),
    }),
  conversations: (sessionId) => request(`/api/conversations/${encodeURIComponent(sessionId)}`),
  conversationDetail: (sessionId, convId) =>
    request(`/api/conversations/${encodeURIComponent(sessionId)}/${convId}`),
  deleteConversation: (sessionId, convId) =>
    request(`/api/conversations/${encodeURIComponent(sessionId)}/${convId}`, {
      method: 'DELETE',
    }),
  feedback: (message_id, rating) =>
    request('/api/feedback', {
      method: 'POST',
      body: JSON.stringify({ message_id, rating }),
    }),
  contact: (payload) =>
    request('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin
  adminLogin: (username, password) =>
    request('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  adminMe: () => request('/api/admin/me', { auth: true }),
  adminAnalytics: () => request('/api/admin/analytics', { auth: true }),
  adminFaqs: () => request('/api/admin/faqs', { auth: true }),
  adminCreateFaq: (payload) =>
    request('/api/admin/faqs', { method: 'POST', auth: true, body: JSON.stringify(payload) }),
  adminUpdateFaq: (id, payload) =>
    request(`/api/admin/faqs/${id}`, { method: 'PUT', auth: true, body: JSON.stringify(payload) }),
  adminDeleteFaq: (id) =>
    request(`/api/admin/faqs/${id}`, { method: 'DELETE', auth: true }),
  adminCreateCategory: (payload) =>
    request('/api/admin/categories', { method: 'POST', auth: true, body: JSON.stringify(payload) }),
  adminUpdateCategory: (id, payload) =>
    request(`/api/admin/categories/${id}`, { method: 'PUT', auth: true, body: JSON.stringify(payload) }),
  adminDeleteCategory: (id) =>
    request(`/api/admin/categories/${id}`, { method: 'DELETE', auth: true }),
  adminGetConversation: (id) => request(`/api/admin/conversations/${id}`, { auth: true }),
  adminDeleteConversation: (id) =>
    request(`/api/admin/conversations/${id}`, { method: 'DELETE', auth: true }),
  adminSettings: () => request('/api/admin/settings', { auth: true }),
  adminUpdateSettings: (payload) =>
    request('/api/admin/settings', { method: 'PUT', auth: true, body: JSON.stringify(payload) }),
  adminReindex: () => request('/api/admin/reindex', { method: 'POST', auth: true }),
  adminNlpTest: (query, language = 'en') =>
    request('/api/admin/nlp-test', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ query, language }),
    }),
}
