import { getStoreAdapter } from './_store.js'

// ---------- Helpers de almacenamiento ----------
// Guardamos todo en un solo "store".
// - "index"            -> lista resumida de encuestas (para el dashboard)
// - "survey:<id>"       -> objeto completo de la encuesta (campos, invitaciones, respuestas)
// - "session:<token>"   -> sesión de admin activa
// En Netlify esto usa Netlify Blobs. En desarrollo local usa un archivo JSON propio
// (ver netlify/functions/_store.js), sin ninguna cuenta ni vínculo externo.

async function db() {
  return getStoreAdapter('clima-laboral')
}

function json(status, body) {
  return {
    statusCode: status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body)
  }
}

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}

function newToken() {
  return Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12)
}

async function getIndex(store) {
  return (await store.get('index', { type: 'json' })) || []
}

async function saveIndex(store, index) {
  await store.setJSON('index', index)
}

async function getSurvey(store, id) {
  return await store.get(`survey:${id}`, { type: 'json' })
}

// ---------- Envío de emails (Resend) ----------
// Requiere la variable de entorno RESEND_API_KEY (propia de cada uno, no está
// incluida en el código). Sin esa variable, esta función no se usa y todo sigue
// funcionando en modo manual (copiar/pegar links).

function getBaseUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '')
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host')
  const proto = req.headers.get('x-forwarded-proto') || 'https'
  return host ? `${proto}://${host}` : ''
}

function buildEmailHtml(survey, invitation, baseUrl) {
  const link = `${baseUrl}/encuesta/${survey.id}?token=${invitation.token}`
  const logo = survey.logo_url
    ? `<img src="${survey.logo_url}" alt="Logo" style="height:32px;margin-bottom:20px;display:block" />`
    : ''
  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:480px;margin:0 auto;padding:24px;">
      ${logo}
      <h2 style="color:#1A1214;margin:0 0 12px;">${escapeHtml(survey.title)}</h2>
      <p style="color:#6B5C5F;line-height:1.5;margin:0 0 20px;">${escapeHtml(survey.description || 'Te invitamos a completar esta encuesta.')}</p>
      <a href="${link}" style="display:inline-block;background:#6B1F2A;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:500;">Responder encuesta</a>
      <p style="color:#9B8C8F;font-size:12px;margin-top:24px;">Si el botón no funciona, copiá y pegá este link en tu navegador:<br/>${link}</p>
    </div>
  `
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

async function sendInvitationEmails(survey, invitations, baseUrl) {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) throw new Error('El envío automático de emails no está configurado (falta RESEND_API_KEY).')
  const from = process.env.EMAIL_FROM || 'Encuestas <onboarding@resend.dev>'

  const results = []
  for (let i = 0; i < invitations.length; i += 100) {
    const batch = invitations.slice(i, i + 100)
    const payload = batch.map(inv => ({
      from,
      to: [inv.email],
      subject: `Invitación: ${survey.title}`,
      html: buildEmailHtml(survey, inv, baseUrl)
    }))

    let res, data
    try {
      res = await fetch('https://api.resend.com/emails/batch', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      data = await res.json().catch(() => ({}))
    } catch (err) {
      batch.forEach(inv => results.push({ id: inv.id, ok: false, error: err.message }))
      continue
    }

    if (!res.ok) {
      const errMsg = data?.message || `Error ${res.status} al enviar`
      batch.forEach(inv => results.push({ id: inv.id, ok: false, error: errMsg }))
    } else {
      batch.forEach(inv => results.push({ id: inv.id, ok: true }))
    }
  }
  return results
}

async function saveSurvey(store, survey) {
  await store.setJSON(`survey:${survey.id}`, survey)
}

// ---------- Auth ----------

async function requireAuth(store, event) {
  const auth = event.headers.authorization || event.headers.Authorization || ''
  const token = auth.replace(/^Bearer\s+/i, '').trim()
  if (!token) return null
  const session = await store.get(`session:${token}`, { type: 'json' })
  if (!session) return null
  if (session.expires < Date.now()) {
    await store.delete(`session:${token}`)
    return null
  }
  return session
}

// Devuelve solo lo que necesita el formulario público (sin exponer todas las respuestas)
function publicSurveyView(survey) {
  return {
    id: survey.id,
    title: survey.title,
    description: survey.description,
    is_active: survey.is_active,
    logo_url: survey.logo_url || null,
    completion_message: survey.completion_message || '¡Gracias! Tu respuesta fue registrada.',
    fields: (survey.fields || []).map(f => ({
      id: f.id, type: f.type, label: f.label, options: f.options || null, required: !!f.required
    }))
  }
}

// ---------- Handler principal ----------

export default async (req, context) => {
  const store = await db()
  const url = new URL(req.url)
  // El redirect deja la ruta como /.netlify/functions/api/<resto>
  const path = url.pathname.replace(/^\/\.netlify\/functions\/api\/?/, '').replace(/^\/api\/?/, '')
  const parts = path.split('/').filter(Boolean)
  const method = req.method

  const event = {
    headers: Object.fromEntries(req.headers),
    body: method === 'GET' || method === 'DELETE' ? null : await req.text()
  }

  function parseBody() {
    try { return event.body ? JSON.parse(event.body) : {} } catch { return {} }
  }

  try {
    // ---- LOGIN ----
    // POST /api/login  { password }
    if (parts[0] === 'login' && method === 'POST') {
      const { password } = parseBody()
      const adminPassword = process.env.ADMIN_PASSWORD
      if (!adminPassword) {
        return toResponse(json(500, { error: 'ADMIN_PASSWORD no está configurada en el sitio de Netlify.' }))
      }
      if (password !== adminPassword) {
        return toResponse(json(401, { error: 'Contraseña incorrecta' }))
      }
      const token = newToken()
      await store.setJSON(`session:${token}`, { expires: Date.now() + 1000 * 60 * 60 * 24 * 7 })
      return toResponse(json(200, { token }))
    }

    // ---- PÚBLICO: ver encuesta para responder ----
    // GET /api/public/surveys/:id?token=...
    if (parts[0] === 'public' && parts[1] === 'surveys' && parts[2] && method === 'GET') {
      const survey = await getSurvey(store, parts[2])
      if (!survey) return toResponse(json(404, { error: 'Encuesta no encontrada' }))

      const token = url.searchParams.get('token')
      let invitation = null
      let tokenError = false
      let alreadyResponded = false

      if (token) {
        invitation = (survey.invitations || []).find(i => i.token === token)
        if (!invitation) tokenError = true
        else if (invitation.responded) alreadyResponded = true
      }

      return toResponse(json(200, {
        survey: publicSurveyView(survey),
        tokenError,
        alreadyResponded,
        invitationId: invitation ? invitation.id : null
      }))
    }

    // ---- PÚBLICO: enviar respuesta ----
    // POST /api/public/surveys/:id/responses  { token, answers: {fieldId: value} }
    if (parts[0] === 'public' && parts[1] === 'surveys' && parts[2] && parts[3] === 'responses' && method === 'POST') {
      const survey = await getSurvey(store, parts[2])
      if (!survey) return toResponse(json(404, { error: 'Encuesta no encontrada' }))
      if (!survey.is_active) return toResponse(json(400, { error: 'La encuesta no está activa' }))

      const { token, answers } = parseBody()
      let invitation = null

      if (token) {
        invitation = (survey.invitations || []).find(i => i.token === token)
        if (!invitation) return toResponse(json(400, { error: 'Link inválido' }))
        if (invitation.responded) return toResponse(json(400, { error: 'Ya respondiste esta encuesta' }))
      }

      const response = {
        id: newId(),
        invitation_id: invitation ? invitation.id : null,
        invitation_email: invitation ? invitation.email : null,
        submitted_at: new Date().toISOString(),
        answers: Object.entries(answers || {}).map(([field_id, value]) => ({
          field_id,
          value: Array.isArray(value) ? value.join(', ') : value
        }))
      }

      survey.responses = survey.responses || []
      survey.responses.push(response)

      if (invitation) {
        invitation.responded = true
        invitation.responded_at = response.submitted_at
      }

      await saveSurvey(store, survey)
      return toResponse(json(200, { ok: true }))
    }

    // ---- A partir de acá, todo requiere sesión de admin ----
    const session = await requireAuth(store, event)
    if (!session) return toResponse(json(401, { error: 'No autenticado' }))

    // GET /api/surveys
    if (parts[0] === 'surveys' && parts.length === 1 && method === 'GET') {
      const index = await getIndex(store)
      return toResponse(json(200, index.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))))
    }

    // POST /api/surveys  { title, description }
    if (parts[0] === 'surveys' && parts.length === 1 && method === 'POST') {
      const { title, description } = parseBody()
      if (!title || !title.trim()) return toResponse(json(400, { error: 'El título es obligatorio' }))
      const id = newId()
      const survey = {
        id,
        title: title.trim(),
        description: description || '',
        is_active: false,
        logo_url: null,
        completion_message: '¡Gracias! Tu respuesta fue registrada.',
        created_at: new Date().toISOString(),
        fields: [],
        invitations: [],
        responses: []
      }
      await saveSurvey(store, survey)
      const index = await getIndex(store)
      index.push({ id, title: survey.title, description: survey.description, is_active: false, created_at: survey.created_at })
      await saveIndex(store, index)
      return toResponse(json(200, survey))
    }

    // GET /api/surveys/:id
    if (parts[0] === 'surveys' && parts[1] && parts.length === 2 && method === 'GET') {
      const survey = await getSurvey(store, parts[1])
      if (!survey) return toResponse(json(404, { error: 'No encontrada' }))
      return toResponse(json(200, survey))
    }

    // PUT /api/surveys/:id  { title, description, is_active, logo_url, completion_message }
    if (parts[0] === 'surveys' && parts[1] && parts.length === 2 && method === 'PUT') {
      const survey = await getSurvey(store, parts[1])
      if (!survey) return toResponse(json(404, { error: 'No encontrada' }))
      const body = parseBody()
      for (const field of ['title', 'description', 'is_active', 'logo_url', 'completion_message']) {
        if (body[field] !== undefined) survey[field] = body[field]
      }
      await saveSurvey(store, survey)

      const index = await getIndex(store)
      const i = index.findIndex(s => s.id === survey.id)
      if (i >= 0) index[i] = { id: survey.id, title: survey.title, description: survey.description, is_active: survey.is_active, created_at: survey.created_at }
      await saveIndex(store, index)

      return toResponse(json(200, survey))
    }

    // DELETE /api/surveys/:id
    if (parts[0] === 'surveys' && parts[1] && parts.length === 2 && method === 'DELETE') {
      await store.delete(`survey:${parts[1]}`)
      const index = await getIndex(store)
      await saveIndex(store, index.filter(s => s.id !== parts[1]))
      return toResponse(json(200, { ok: true }))
    }

    // POST /api/surveys/:id/fields  { type, label, options, required }
    if (parts[0] === 'surveys' && parts[1] && parts[2] === 'fields' && parts.length === 3 && method === 'POST') {
      const survey = await getSurvey(store, parts[1])
      if (!survey) return toResponse(json(404, { error: 'No encontrada' }))
      const { type, label, options, required } = parseBody()
      if (!label || !label.trim()) return toResponse(json(400, { error: 'La pregunta es obligatoria' }))
      const field = { id: newId(), type, label: label.trim(), options: options || null, required: !!required, order: (survey.fields || []).length }
      survey.fields = survey.fields || []
      survey.fields.push(field)
      await saveSurvey(store, survey)
      return toResponse(json(200, field))
    }

    // DELETE /api/surveys/:id/fields/:fieldId
    if (parts[0] === 'surveys' && parts[1] && parts[2] === 'fields' && parts[3] && method === 'DELETE') {
      const survey = await getSurvey(store, parts[1])
      if (!survey) return toResponse(json(404, { error: 'No encontrada' }))
      survey.fields = (survey.fields || []).filter(f => f.id !== parts[3])
      await saveSurvey(store, survey)
      return toResponse(json(200, { ok: true }))
    }

    // GET /api/surveys/:id/invitations
    if (parts[0] === 'surveys' && parts[1] && parts[2] === 'invitations' && parts.length === 3 && method === 'GET') {
      const survey = await getSurvey(store, parts[1])
      if (!survey) return toResponse(json(404, { error: 'No encontrada' }))
      return toResponse(json(200, survey.invitations || []))
    }

    // POST /api/surveys/:id/invitations  { emails: [...] }
    if (parts[0] === 'surveys' && parts[1] && parts[2] === 'invitations' && parts.length === 3 && method === 'POST') {
      const survey = await getSurvey(store, parts[1])
      if (!survey) return toResponse(json(404, { error: 'No encontrada' }))
      const { emails } = parseBody()
      const clean = [...new Set((emails || []).map(e => String(e).trim().toLowerCase()).filter(e => e && e.includes('@')))]
      if (clean.length === 0) return toResponse(json(400, { error: 'No se encontraron emails válidos' }))

      const existing = new Set((survey.invitations || []).map(i => i.email))
      const nuevas = clean.filter(e => !existing.has(e)).map(email => ({
        id: newId(), email, token: newToken(), responded: false, created_at: new Date().toISOString(),
        email_sent: false, email_sent_at: null, email_error: null
      }))

      survey.invitations = [...(survey.invitations || []), ...nuevas]
      await saveSurvey(store, survey)
      return toResponse(json(200, { added: nuevas.length, skipped: clean.length - nuevas.length, invitations: survey.invitations }))
    }

    // DELETE /api/surveys/:id/invitations/:invId
    if (parts[0] === 'surveys' && parts[1] && parts[2] === 'invitations' && parts[3] && parts[3] !== 'send' && method === 'DELETE') {
      const survey = await getSurvey(store, parts[1])
      if (!survey) return toResponse(json(404, { error: 'No encontrada' }))
      survey.invitations = (survey.invitations || []).filter(i => i.id !== parts[3])
      await saveSurvey(store, survey)
      return toResponse(json(200, { ok: true }))
    }

    // POST /api/surveys/:id/invitations/send   { resendAll?: boolean }
    if (parts[0] === 'surveys' && parts[1] && parts[2] === 'invitations' && parts[3] === 'send' && method === 'POST') {
      const survey = await getSurvey(store, parts[1])
      if (!survey) return toResponse(json(404, { error: 'No encontrada' }))

      const { resendAll } = parseBody()
      const targets = (survey.invitations || []).filter(inv => resendAll || !inv.email_sent)
      if (targets.length === 0) {
        return toResponse(json(200, { sent: 0, failed: 0, message: 'No hay invitaciones pendientes de enviar.' }))
      }

      try {
        const baseUrl = getBaseUrl(req)
        const results = await sendInvitationEmails(survey, targets, baseUrl)
        let sent = 0, failed = 0
        for (const r of results) {
          const inv = survey.invitations.find(i => i.id === r.id)
          if (inv) {
            inv.email_sent = r.ok
            inv.email_sent_at = new Date().toISOString()
            inv.email_error = r.ok ? null : r.error
          }
          if (r.ok) sent++; else failed++
        }
        await saveSurvey(store, survey)
        return toResponse(json(200, { sent, failed, invitations: survey.invitations }))
      } catch (err) {
        return toResponse(json(400, { error: err.message }))
      }
    }

    // GET /api/surveys/:id/metrics
    if (parts[0] === 'surveys' && parts[1] && parts[2] === 'metrics' && method === 'GET') {
      const survey = await getSurvey(store, parts[1])
      if (!survey) return toResponse(json(404, { error: 'No encontrada' }))
      return toResponse(json(200, {
        survey: { id: survey.id, title: survey.title, is_active: survey.is_active },
        fields: survey.fields || [],
        responses: survey.responses || [],
        invitations: survey.invitations || []
      }))
    }

    return toResponse(json(404, { error: 'Ruta no encontrada' }))
  } catch (err) {
    return toResponse(json(500, { error: err.message || 'Error interno' }))
  }
}

function toResponse(r) {
  return new Response(r.body, { status: r.statusCode, headers: r.headers })
}
