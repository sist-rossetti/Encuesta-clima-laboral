const BASE = '/api'

function getToken() {
  return localStorage.getItem('admin_token') || ''
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) {
    const token = getToken()
    if (token) headers['Authorization'] = `Bearer ${token}`
  }

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  })

  let data = null
  try { data = await res.json() } catch { /* respuesta vacía */ }

  if (!res.ok) {
    throw new Error((data && data.error) || `Error ${res.status}`)
  }
  return data
}

export const api = {
  login: (password) => request('/login', { method: 'POST', body: { password }, auth: false }),
  logout: () => localStorage.removeItem('admin_token'),
  isLoggedIn: () => !!getToken(),

  listSurveys: () => request('/surveys'),
  createSurvey: (data) => request('/surveys', { method: 'POST', body: data }),
  getSurvey: (id) => request(`/surveys/${id}`),
  updateSurvey: (id, data) => request(`/surveys/${id}`, { method: 'PUT', body: data }),
  deleteSurvey: (id) => request(`/surveys/${id}`, { method: 'DELETE' }),

  addField: (surveyId, field) => request(`/surveys/${surveyId}/fields`, { method: 'POST', body: field }),
  deleteField: (surveyId, fieldId) => request(`/surveys/${surveyId}/fields/${fieldId}`, { method: 'DELETE' }),

  listInvitations: (surveyId) => request(`/surveys/${surveyId}/invitations`),
  addInvitations: (surveyId, emails) => request(`/surveys/${surveyId}/invitations`, { method: 'POST', body: { emails } }),
  deleteInvitation: (surveyId, invId) => request(`/surveys/${surveyId}/invitations/${invId}`, { method: 'DELETE' }),
  sendInvitationEmails: (surveyId, resendAll = false) => request(`/surveys/${surveyId}/invitations/send`, { method: 'POST', body: { resendAll } }),

  getMetrics: (surveyId) => request(`/surveys/${surveyId}/metrics`),

  // Públicos (no requieren sesión de admin)
  getPublicSurvey: (id, token) => request(`/public/surveys/${id}${token ? `?token=${encodeURIComponent(token)}` : ''}`, { auth: false }),
  submitResponse: (id, token, answers) => request(`/public/surveys/${id}/responses`, { method: 'POST', auth: false, body: { token, answers } })
}
