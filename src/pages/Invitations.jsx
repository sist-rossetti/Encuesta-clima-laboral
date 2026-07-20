import { useEffect, useState, useRef } from 'react'
import { api } from '../lib/api'
import { useNavigate, useParams } from 'react-router-dom'

function extractEmails(text) {
    const matches = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []
    return [...new Set(matches.map(e => e.toLowerCase()))]
}

export default function Invitations() {
    const { id } = useParams()
    const navigate = useNavigate()
    const fileInputRef = useRef(null)

    const [survey, setSurvey] = useState(null)
    const [invitations, setInvitations] = useState([])
    const [emailInput, setEmailInput] = useState('')
    const [fileEmails, setFileEmails] = useState([])
    const [fileName, setFileName] = useState('')
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [sending, setSending] = useState(false)
    const [sendResult, setSendResult] = useState(null)

    useEffect(() => { fetchAll() }, [id])

    async function fetchAll() {
        const s = await api.getSurvey(id)
        setSurvey(s)
        const inv = await api.listInvitations(id)
        setInvitations(inv || [])
        setLoading(false)
    }

    async function handleFileChange(e) {
        const file = e.target.files?.[0]
        if (!file) return
        const text = await file.text()
        const emails = extractEmails(text)
        setFileEmails(emails)
        setFileName(file.name)
    }

    async function handleGenerate() {
        const emails = [...new Set([...extractEmails(emailInput), ...fileEmails])]

        if (emails.length === 0) {
            alert('No se encontraron emails válidos')
            return
        }

        setSaving(true)
        try {
            await api.addInvitations(id, emails)
            setEmailInput('')
            setFileEmails([])
            setFileName('')
            if (fileInputRef.current) fileInputRef.current.value = ''
            await fetchAll()
        } catch (e) {
            alert('Error: ' + e.message)
        }
        setSaving(false)
    }

    async function handleDelete(invId) {
        await api.deleteInvitation(id, invId)
        setInvitations(invitations.filter(i => i.id !== invId))
    }

    async function handleSendEmails(resendAll) {
        setSending(true)
        setSendResult(null)
        try {
            const result = await api.sendInvitationEmails(id, resendAll)
            setSendResult(result)
            await fetchAll()
        } catch (e) {
            setSendResult({ error: e.message })
        }
        setSending(false)
    }

    function getLink(token) {
        return `${window.location.origin}/encuesta/${id}?token=${token}`
    }

    function exportCsv() {
        const rows = [['email', 'estado', 'email_enviado', 'link'], ...invitations.map(i => [i.email, i.responded ? 'respondida' : 'pendiente', i.email_sent ? 'si' : 'no', getLink(i.token)])]
        const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `invitaciones-${survey?.title || id}.csv`
        a.click()
        URL.revokeObjectURL(url)
    }

    const totalNuevos = [...new Set([...extractEmails(emailInput), ...fileEmails])].length

    if (loading) return (
        <div className="page" style={{ alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Cargando...</div>
        </div>
    )

    return (
        <div className="page">
            <div className="topbar">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    <button onClick={() => navigate('/dashboard')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '20px', color: 'var(--text-muted)', flexShrink: 0 }}>←</button>
                    <span style={{ fontSize: '15px', fontWeight: '500', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Invitaciones — {survey?.title}</span>
                </div>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', flexShrink: 0 }}>{invitations.length} invitaciones</span>
            </div>

            <div className="container container-md">
                <div style={{ background: '#fff', border: '0.5px solid var(--border)', borderRadius: '14px', padding: '22px 20px', marginBottom: '20px' }}>
                    <div style={{ fontSize: '14px', fontWeight: '500', marginBottom: '4px' }}>Agregar invitados</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px' }}>
                        Pegá emails (separados por coma o uno por línea) o subí un archivo (.csv o .txt) con la lista.
                    </div>

                    <textarea
                        value={emailInput}
                        onChange={e => setEmailInput(e.target.value)}
                        placeholder={'juan@empresa.com\npedro@empresa.com\nana@empresa.com'}
                        rows={4}
                        style={{ background: 'var(--bg)', border: '0.5px solid var(--border)', borderRadius: '9px', padding: '11px 14px', width: '100%', outline: 'none', resize: 'none', marginBottom: '12px' }}
                    />

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '14px' }}>
                        <button onClick={() => fileInputRef.current?.click()} style={{ background: 'var(--bg)', border: '0.5px solid var(--border)', borderRadius: '8px', padding: '8px 14px', fontSize: '12px', cursor: 'pointer' }}>
                            📎 Subir lista (.csv / .txt)
                        </button>
                        {fileName && (
                            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                {fileName} — {fileEmails.length} emails detectados
                            </span>
                        )}
                        <input ref={fileInputRef} type="file" accept=".csv,.txt" onChange={handleFileChange} style={{ display: 'none' }} />
                    </div>

                    <button
                        onClick={handleGenerate}
                        disabled={saving || totalNuevos === 0}
                        style={{ background: saving || totalNuevos === 0 ? 'var(--disabled)' : 'var(--primary)', color: '#fff', border: 'none', borderRadius: '9px', padding: '9px 20px', fontSize: '13px', fontWeight: '500', cursor: saving || totalNuevos === 0 ? 'not-allowed' : 'pointer' }}
                    >
                        {saving ? 'Generando...' : totalNuevos > 0 ? `Generar ${totalNuevos} invitación(es)` : 'Generar invitaciones'}
                    </button>
                </div>

                {invitations.length > 0 && (
                    <div style={{ background: '#fff', border: '0.5px solid var(--border)', borderRadius: '14px', padding: '20px', marginBottom: '20px' }}>
                        <div style={{ fontSize: '14px', fontWeight: '500', marginBottom: '4px' }}>Envío por email</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px' }}>
                            Envía automáticamente el link de cada invitación por correo. Requiere tener configurado un servicio de envío (ver README).
                        </div>
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                            <button
                                onClick={() => handleSendEmails(false)}
                                disabled={sending}
                                style={{ background: sending ? 'var(--disabled)' : 'var(--primary)', color: '#fff', border: 'none', borderRadius: '9px', padding: '9px 16px', fontSize: '13px', fontWeight: '500', cursor: sending ? 'not-allowed' : 'pointer' }}
                            >
                                {sending ? 'Enviando...' : '📧 Enviar a pendientes'}
                            </button>
                            <button
                                onClick={() => handleSendEmails(true)}
                                disabled={sending}
                                style={{ background: 'var(--bg)', border: '0.5px solid var(--border)', borderRadius: '9px', padding: '9px 16px', fontSize: '13px', cursor: sending ? 'not-allowed' : 'pointer' }}
                            >
                                Reenviar a todos
                            </button>
                        </div>
                        {sendResult && (
                            <div style={{ marginTop: '12px', fontSize: '13px', color: sendResult.error ? 'var(--danger)' : 'var(--text)' }}>
                                {sendResult.error
                                    ? `No se pudo enviar: ${sendResult.error}`
                                    : sendResult.message
                                        ? sendResult.message
                                        : `Enviados: ${sendResult.sent} · Fallidos: ${sendResult.failed}`}
                            </div>
                        )}
                    </div>
                )}

                {invitations.length > 0 && (
                    <div style={{ background: '#fff', border: '0.5px solid var(--border)', borderRadius: '14px', padding: '20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
                            <div style={{ fontSize: '14px', fontWeight: '500' }}>Lista de invitaciones</div>
                            <button onClick={exportCsv} style={{ background: 'var(--bg)', border: '0.5px solid var(--border)', borderRadius: '7px', padding: '6px 12px', fontSize: '12px', cursor: 'pointer' }}>
                                Exportar CSV
                            </button>
                        </div>

                        <div className="table-header" style={{ fontSize: '11px', fontWeight: '500', color: 'var(--text-muted)', paddingBottom: '10px', borderBottom: '0.5px solid var(--border-light)', marginBottom: '8px' }}>
                            <span style={{ flex: 2 }}>Email</span>
                            <span style={{ flex: 2 }}>Link</span>
                            <span style={{ flex: 1 }}>Respuesta</span>
                            <span style={{ flex: 1 }}>Envío</span>
                            <span style={{ flex: 0.5 }}></span>
                        </div>

                        {invitations.map(inv => (
                            <div key={inv.id} className="table-row">
                                <span style={{ flex: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{inv.email}</span>
                                <span style={{ flex: 2 }}>
                                    <span className="table-cell-label">Link: </span>
                                    <button
                                        onClick={() => { navigator.clipboard.writeText(getLink(inv.token)); alert('¡Link copiado!') }}
                                        style={{ background: 'var(--bg)', border: '0.5px solid var(--border)', borderRadius: '7px', padding: '5px 12px', fontSize: '12px', cursor: 'pointer' }}
                                    >
                                        Copiar link
                                    </button>
                                </span>
                                <span style={{ flex: 1 }}>
                                    <span className="table-cell-label">Respuesta: </span>
                                    <span style={{ fontSize: '11px', padding: '3px 9px', borderRadius: '99px', background: inv.responded ? 'var(--success-bg)' : '#F0EDED', color: inv.responded ? 'var(--success)' : 'var(--text-muted-2)' }}>
                                        {inv.responded ? '● Respondida' : '○ Pendiente'}
                                    </span>
                                </span>
                                <span style={{ flex: 1 }}>
                                    <span className="table-cell-label">Envío: </span>
                                    {inv.email_sent
                                        ? <span style={{ fontSize: '11px', padding: '3px 9px', borderRadius: '99px', background: 'var(--success-bg)', color: 'var(--success)' }}>✓ Enviado</span>
                                        : inv.email_error
                                            ? <span title={inv.email_error} style={{ fontSize: '11px', padding: '3px 9px', borderRadius: '99px', background: 'var(--danger-bg)', color: 'var(--danger)' }}>✕ Error</span>
                                            : <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>No enviado</span>}
                                </span>
                                <span style={{ flex: 0.5, textAlign: 'right' }}>
                                    <button onClick={() => handleDelete(inv.id)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '16px', color: 'var(--accent-2)' }}>✕</button>
                                </span>
                            </div>
                        ))}
                    </div>
                )}

                {invitations.length === 0 && (
                    <div style={{ background: '#fff', border: '1.5px dashed var(--border)', borderRadius: '14px', padding: '48px', textAlign: 'center' }}>
                        <div style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Todavía no hay invitaciones para esta encuesta.</div>
                    </div>
                )}
            </div>

            <div className="footer">© {new Date().getFullYear()} — Todos los derechos reservados</div>
        </div>
    )
}
